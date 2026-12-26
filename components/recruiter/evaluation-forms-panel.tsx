"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { getErrorMessage, getFieldErrors } from "@/lib/http";
import { listJobs, type RecruiterJob } from "@/lib/recruiter";
import {
  createEvaluationForm,
  listEvaluationForms,
  updateEvaluationForm,
  type EvaluationForm,
  type EvaluationFormInput,
  type EvaluationFormStatus,
} from "@/lib/interviews";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, ErrorState, Loading, Pill, selectCls } from "@/components/dashboard/ui";
import { formatDate } from "@/lib/candidate-portal";

const PAGE_SIZE = 6;

type CriterionDraft = {
  key: string;
  name: string;
  description: string;
  maxScore: string;
  weight: string;
};

let draftCounter = 0;
function nextKey() {
  draftCounter += 1;
  return `criterion-${draftCounter}`;
}

function emptyCriterion(): CriterionDraft {
  return { key: nextKey(), name: "", description: "", maxScore: "5", weight: "1" };
}

function draftsFromForm(form?: EvaluationForm): CriterionDraft[] {
  if (!form || form.criteria.length === 0) return [emptyCriterion()];
  return form.criteria.map((criterion) => ({
    key: criterion.id || nextKey(),
    name: criterion.name,
    description: criterion.description ?? "",
    maxScore: String(criterion.maxScore),
    weight: String(criterion.weight),
  }));
}

function criteriaSignature(criteria: CriterionDraft[]): string {
  return JSON.stringify(
    criteria.map((criterion) => [
      criterion.name.trim().toLowerCase(),
      criterion.description.trim(),
      criterion.maxScore.trim(),
      criterion.weight.trim(),
    ])
  );
}

function EvaluationFormEditor({
  form,
  jobs,
  onSaved,
  onCancel,
}: {
  form?: EvaluationForm;
  jobs: RecruiterJob[];
  onSaved: (saved: EvaluationForm) => void;
  onCancel: () => void;
}) {
  const editing = Boolean(form);
  const [title, setTitle] = useState(form?.title ?? "");
  const [description, setDescription] = useState(form?.description ?? "");
  const [jobId, setJobId] = useState(form?.jobId ?? "");
  const [criteria, setCriteria] = useState<CriterionDraft[]>(() => draftsFromForm(form));
  const initialSignature = useMemo(() => criteriaSignature(draftsFromForm(form)), [form]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const jobOptions = useMemo(() => {
    const options = jobs.map((job) => ({ id: job.id, title: job.title }));
    if (form?.jobId && !options.some((option) => option.id === form.jobId)) {
      options.unshift({ id: form.jobId, title: "Current job" });
    }
    return options;
  }, [jobs, form]);

  function updateCriterion(key: string, patch: Partial<CriterionDraft>) {
    setCriteria((prev) => prev.map((criterion) => (criterion.key === key ? { ...criterion, ...patch } : criterion)));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;

    const nextErrors: Record<string, string> = {};
    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 2) nextErrors.title = "Title must be at least 2 characters";

    const seen = new Set<string>();
    const parsedCriteria: EvaluationFormInput["criteria"] = [];
    criteria.forEach((criterion, index) => {
      const name = criterion.name.trim();
      const maxScore = Number(criterion.maxScore);
      const weight = Number(criterion.weight);
      if (!name) {
        nextErrors[`criterion-${index}-name`] = "Name is required";
      } else if (seen.has(name.toLowerCase())) {
        nextErrors[`criterion-${index}-name`] = "Criterion names must be unique";
      } else {
        seen.add(name.toLowerCase());
      }
      if (!Number.isInteger(maxScore) || maxScore < 1 || maxScore > 10) {
        nextErrors[`criterion-${index}-maxScore`] = "Max score must be 1–10";
      }
      if (!Number.isInteger(weight) || weight < 1 || weight > 10) {
        nextErrors[`criterion-${index}-weight`] = "Weight must be 1–10";
      }
      const note = criterion.description.trim();
      if (note.length > 500) nextErrors[`criterion-${index}-description`] = "Keep this under 500 characters";
      parsedCriteria.push({
        name,
        maxScore: Number.isInteger(maxScore) ? maxScore : 5,
        weight: Number.isInteger(weight) ? weight : 1,
        ...(note ? { description: note } : {}),
      });
    });

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast.error("Please fix the highlighted fields");
      return;
    }

    const trimmedDescription = description.trim();
    const criteriaChanged = !editing || criteriaSignature(criteria) !== initialSignature;

    setBusy(true);
    setErrors({});
    try {
      let saved: EvaluationForm;
      if (editing && form) {
        const payload: Partial<EvaluationFormInput> = {
          title: trimmedTitle,
          description: trimmedDescription || null,
          jobId: jobId || null,
        };
        if (criteriaChanged) payload.criteria = parsedCriteria;
        saved = await updateEvaluationForm(form.id, payload);
        toast.success("Scorecard form updated");
      } else {
        const payload: EvaluationFormInput = {
          title: trimmedTitle,
          criteria: parsedCriteria,
          ...(trimmedDescription ? { description: trimmedDescription } : {}),
          ...(jobId ? { jobId } : {}),
        };
        saved = await createEvaluationForm(payload);
        toast.success("Scorecard form created");
      }
      onSaved(saved);
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
        toast.error("Please fix the highlighted fields");
      } else {
        toast.error(getErrorMessage(error));
      }
    } finally {
      setBusy(false);
    }
  }

  const cellError = (index: number, field: string) => errors[`criterion-${index}-${field}`];

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border bg-card p-5" noValidate>
      <div>
        <h2 className="font-semibold">{editing ? "Edit scorecard form" : "New scorecard form"}</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Panelists score each criterion and give an overall recommendation after an interview is completed.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="form-title" className="mb-1 block text-sm font-medium">
            Title
          </label>
          <Input
            id="form-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g. Technical Interview Scorecard"
            maxLength={160}
            disabled={busy}
          />
          {errors.title ? <p className="mt-1 text-xs text-destructive">{errors.title}</p> : null}
        </div>
        <div>
          <label htmlFor="form-job" className="mb-1 block text-sm font-medium">
            Job (optional)
          </label>
          <select
            id="form-job"
            className={selectCls + " h-10 w-full"}
            value={jobId}
            onChange={(event) => setJobId(event.target.value)}
            disabled={busy}
          >
            <option value="">All jobs</option>
            {jobOptions.map((job) => (
              <option key={job.id} value={job.id}>
                {job.title}
              </option>
            ))}
          </select>
          {errors.jobId ? <p className="mt-1 text-xs text-destructive">{errors.jobId}</p> : null}
          <p className="mt-1 text-xs text-muted-foreground">
            Forms linked to a job only appear for interviews for that job.
          </p>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="form-description" className="mb-1 block text-sm font-medium">
            Description (optional)
          </label>
          <Textarea
            id="form-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Guidance shown to panelists before they score..."
            maxLength={2000}
            disabled={busy}
          />
          {errors.description ? <p className="mt-1 text-xs text-destructive">{errors.description}</p> : null}
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="text-sm font-medium">Criteria</p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setCriteria((prev) => [...prev, emptyCriterion()])}
            disabled={busy || criteria.length >= 20}
          >
            <Plus className="h-3.5 w-3.5" /> Add criterion
          </Button>
        </div>
        {errors.criteria ? <p className="mb-2 text-xs text-destructive">{errors.criteria}</p> : null}
        <div className="space-y-3">
          {criteria.map((criterion, index) => (
            <div key={criterion.key} className="rounded-lg border bg-muted/20 p-3">
              <div className="grid gap-3 sm:grid-cols-[1fr_110px_110px_auto] sm:items-end">
                <div>
                  <label htmlFor={`criterion-name-${criterion.key}`} className="mb-1 block text-xs font-medium">
                    Criterion name
                  </label>
                  <Input
                    id={`criterion-name-${criterion.key}`}
                    value={criterion.name}
                    onChange={(event) => updateCriterion(criterion.key, { name: event.target.value })}
                    placeholder="e.g. Problem solving"
                    maxLength={120}
                    disabled={busy}
                  />
                  {cellError(index, "name") ? (
                    <p className="mt-1 text-xs text-destructive">{cellError(index, "name")}</p>
                  ) : null}
                </div>
                <div>
                  <label htmlFor={`criterion-max-${criterion.key}`} className="mb-1 block text-xs font-medium">
                    Max score
                  </label>
                  <Input
                    id={`criterion-max-${criterion.key}`}
                    type="number"
                    min={1}
                    max={10}
                    value={criterion.maxScore}
                    onChange={(event) => updateCriterion(criterion.key, { maxScore: event.target.value })}
                    disabled={busy}
                  />
                  {cellError(index, "maxScore") ? (
                    <p className="mt-1 text-xs text-destructive">{cellError(index, "maxScore")}</p>
                  ) : null}
                </div>
                <div>
                  <label htmlFor={`criterion-weight-${criterion.key}`} className="mb-1 block text-xs font-medium">
                    Weight
                  </label>
                  <Input
                    id={`criterion-weight-${criterion.key}`}
                    type="number"
                    min={1}
                    max={10}
                    value={criterion.weight}
                    onChange={(event) => updateCriterion(criterion.key, { weight: event.target.value })}
                    disabled={busy}
                  />
                  {cellError(index, "weight") ? (
                    <p className="mt-1 text-xs text-destructive">{cellError(index, "weight")}</p>
                  ) : null}
                </div>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Remove criterion ${index + 1}`}
                  onClick={() => setCriteria((prev) => prev.filter((item) => item.key !== criterion.key))}
                  disabled={busy || criteria.length <= 1}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <div className="mt-3">
                <label htmlFor={`criterion-desc-${criterion.key}`} className="mb-1 block text-xs font-medium">
                  Guidance (optional)
                </label>
                <Input
                  id={`criterion-desc-${criterion.key}`}
                  value={criterion.description}
                  onChange={(event) => updateCriterion(criterion.key, { description: event.target.value })}
                  placeholder="What should panelists look for?"
                  maxLength={500}
                  disabled={busy}
                />
                {cellError(index, "description") ? (
                  <p className="mt-1 text-xs text-destructive">{cellError(index, "description")}</p>
                ) : null}
              </div>
            </div>
          ))}
        </div>
        {editing ? (
          <p className="mt-2 text-xs text-muted-foreground">
            Criteria can only be changed while no scorecards have been submitted with this form.
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={busy}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          {editing ? "Save changes" : "Create form"}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export function EvaluationFormsPanel({ canManage }: { canManage: boolean }) {
  const [forms, setForms] = useState<EvaluationForm[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: PAGE_SIZE, total: 0, totalPages: 0 });
  const [statusFilter, setStatusFilter] = useState<EvaluationFormStatus | "">("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [jobs, setJobs] = useState<RecruiterJob[]>([]);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingForm, setEditingForm] = useState<EvaluationForm | undefined>(undefined);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listEvaluationForms({
        page,
        limit: PAGE_SIZE,
        ...(statusFilter ? { status: statusFilter } : {}),
      });
      setForms(data.items);
      setPagination(data.pagination);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, reloadKey]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!canManage) return;
    let cancelled = false;
    listJobs({ page: 1, limit: 100 })
      .then((data) => {
        if (!cancelled) setJobs(data.items);
      })
      .catch(() => {
        // The job selector is a convenience; forms still work without it.
      });
    return () => {
      cancelled = true;
    };
  }, [canManage]);

  const jobsById = useMemo(() => new Map(jobs.map((job) => [job.id, job.title])), [jobs]);

  function openCreate() {
    setEditingForm(undefined);
    setEditorOpen(true);
  }

  function openEdit(form: EvaluationForm) {
    setEditingForm(form);
    setEditorOpen(true);
  }

  function handleSaved() {
    setEditorOpen(false);
    setEditingForm(undefined);
    setReloadKey((key) => key + 1);
  }

  async function toggleStatus(form: EvaluationForm) {
    if (busyId) return;
    const nextStatus: EvaluationFormStatus = form.status === "ACTIVE" ? "ARCHIVED" : "ACTIVE";
    setBusyId(form.id);
    try {
      const updated = await updateEvaluationForm(form.id, { status: nextStatus });
      toast.success(nextStatus === "ACTIVE" ? "Scorecard form reactivated" : "Scorecard form archived");
      setForms((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      if (statusFilter && updated.status !== statusFilter) {
        setReloadKey((key) => key + 1);
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  const from = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const to = Math.min(pagination.page * pagination.limit, pagination.total);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Status</span>
          <select
            className={selectCls}
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value as EvaluationFormStatus | "");
              setPage(1);
            }}
          >
            <option value="">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </label>
        {canManage && !editorOpen ? (
          <Button type="button" size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" /> New scorecard form
          </Button>
        ) : null}
      </div>

      {editorOpen ? (
        <EvaluationFormEditor
          key={editingForm?.id ?? "new"}
          form={editingForm}
          jobs={jobs}
          onSaved={handleSaved}
          onCancel={() => {
            setEditorOpen(false);
            setEditingForm(undefined);
          }}
        />
      ) : null}

      {loading ? (
        <Loading text="Loading scorecard forms..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : forms.length === 0 ? (
        <Empty
          text={
            statusFilter
              ? `No ${statusFilter.toLowerCase()} scorecard forms yet.`
              : "No scorecard forms yet. Create one to start collecting structured interview feedback."
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {forms.map((form) => (
              <Card key={form.id}>
                <CardContent className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold">{form.title}</h3>
                        <Pill text={form.status === "ACTIVE" ? "Active" : "Archived"} />
                      </div>
                      {form.description ? (
                        <p className="mt-1 text-sm text-muted-foreground">{form.description}</p>
                      ) : null}
                      <p className="mt-1 text-xs text-muted-foreground">
                        {form.jobId ? `For ${jobsById.get(form.jobId) ?? "a specific job"}` : "Available for all jobs"}
                        {" · "}Created {formatDate(form.createdAt)}
                      </p>
                    </div>
                    {canManage ? (
                      <div className="flex flex-wrap gap-2">
                        <Button type="button" size="sm" variant="outline" onClick={() => openEdit(form)} disabled={busyId === form.id}>
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => void toggleStatus(form)}
                          disabled={busyId === form.id}
                        >
                          {busyId === form.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          {form.status === "ACTIVE" ? "Archive" : "Reactivate"}
                        </Button>
                      </div>
                    ) : null}
                  </div>

                  <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                    {form.criteria.map((criterion) => (
                      <li key={criterion.id} className="rounded-md border bg-muted/20 px-3 py-2 text-sm">
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-medium">{criterion.name}</span>
                          <span className="shrink-0 text-xs text-muted-foreground">
                            max {criterion.maxScore} · ×{criterion.weight}
                          </span>
                        </div>
                        {criterion.description ? (
                          <p className="mt-1 text-xs text-muted-foreground">{criterion.description}</p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
            <span>
              Showing {from}–{to} of {pagination.total} {pagination.total === 1 ? "form" : "forms"}
            </span>
            {pagination.totalPages > 1 ? (
              <div className="flex items-center gap-2">
                <Button type="button" size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                  Previous
                </Button>
                <span>
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}
