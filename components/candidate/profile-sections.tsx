"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { AlertCircle, Briefcase, GraduationCap, Loader2, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { getErrorMessage, getFieldErrors } from "@/lib/http";
import {
  createEducation,
  createExperience,
  deleteEducation,
  deleteExperience,
  formatMonthRange,
  updateEducation,
  updateExperience,
  type PortalEducation,
  type PortalEducationInput,
  type PortalExperience,
  type PortalExperienceInput,
} from "@/lib/candidate-portal";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

function FormField({
  label,
  htmlFor,
  error,
  hint,
  required,
  className,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`space-y-1.5 ${className ?? ""}`}>
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
        {required ? <span className="text-destructive"> *</span> : null}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-destructive">{error}</p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

function sortExperiences(items: PortalExperience[]): PortalExperience[] {
  return [...items].sort((a, b) => {
    if (a.isCurrent !== b.isCurrent) return a.isCurrent ? -1 : 1;
    const aStart = a.startDate ?? "";
    const bStart = b.startDate ?? "";
    if (aStart !== bStart) return bStart.localeCompare(aStart);
    return b.createdAt.localeCompare(a.createdAt);
  });
}

function sortEducation(items: PortalEducation[]): PortalEducation[] {
  return [...items].sort((a, b) => {
    const aStart = a.startDate ?? "";
    const bStart = b.startDate ?? "";
    if (aStart !== bStart) return bStart.localeCompare(aStart);
    return a.createdAt.localeCompare(b.createdAt);
  });
}

// ---------------------------------------------------------------------------
// Work experience
// ---------------------------------------------------------------------------

type ExperienceForm = {
  company: string;
  title: string;
  location: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  description: string;
};

const EMPTY_EXPERIENCE_FORM: ExperienceForm = {
  company: "",
  title: "",
  location: "",
  startDate: "",
  endDate: "",
  isCurrent: false,
  description: "",
};

function experienceFormFrom(item: PortalExperience): ExperienceForm {
  return {
    company: item.company,
    title: item.title,
    location: item.location ?? "",
    startDate: item.startDate ?? "",
    endDate: item.endDate ?? "",
    isCurrent: item.isCurrent,
    description: item.description ?? "",
  };
}

function validateExperienceForm(form: ExperienceForm): { errors: Record<string, string>; payload?: PortalExperienceInput } {
  const errors: Record<string, string> = {};
  const company = form.company.trim();
  if (!company) errors.company = "Company is required.";
  else if (company.length > 200) errors.company = "Company must be 200 characters or fewer.";

  const title = form.title.trim();
  if (!title) errors.title = "Job title is required.";
  else if (title.length > 200) errors.title = "Job title must be 200 characters or fewer.";

  const location = form.location.trim();
  if (location.length > 200) errors.location = "Location must be 200 characters or fewer.";

  const startDate = form.startDate.trim() || null;
  const endDate = form.isCurrent ? null : form.endDate.trim() || null;
  if (startDate && endDate && endDate < startDate) {
    errors.endDate = "End date must be on or after the start date.";
  }

  const description = form.description.trim();
  if (description.length > 5000) errors.description = "Description must be 5000 characters or fewer.";

  if (Object.keys(errors).length > 0) return { errors };
  return {
    errors,
    payload: {
      company,
      title,
      location: location || null,
      startDate,
      endDate,
      isCurrent: form.isCurrent,
      description: description || null,
    },
  };
}

export function ExperienceSection({
  profileId,
  items,
  onChange,
}: {
  profileId: string;
  items: PortalExperience[];
  onChange: (items: PortalExperience[]) => void;
}) {
  const [mode, setMode] = useState<"idle" | "create" | "edit">("idle");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ExperienceForm>(EMPTY_EXPERIENCE_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [busyDeleteId, setBusyDeleteId] = useState<string | null>(null);

  function openCreate() {
    setMode("create");
    setEditingId(null);
    setForm(EMPTY_EXPERIENCE_FORM);
    setErrors({});
    setFormError(null);
    setDeletingId(null);
  }

  function openEdit(item: PortalExperience) {
    setMode("edit");
    setEditingId(item.id);
    setForm(experienceFormFrom(item));
    setErrors({});
    setFormError(null);
    setDeletingId(null);
  }

  function closeForm() {
    setMode("idle");
    setEditingId(null);
    setForm(EMPTY_EXPERIENCE_FORM);
    setErrors({});
    setFormError(null);
  }

  function setField<K extends keyof ExperienceForm>(key: K, value: ExperienceForm[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key as string];
      return next;
    });
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const result = validateExperienceForm(form);
    setErrors(result.errors);
    if (Object.keys(result.errors).length > 0 || !result.payload) {
      setFormError("Please fix the highlighted fields.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      if (mode === "edit" && editingId) {
        const updated = await updateExperience(profileId, editingId, result.payload);
        onChange(sortExperiences(items.map((item) => (item.id === updated.id ? updated : item))));
        toast.success("Work experience updated");
      } else {
        const created = await createExperience(profileId, result.payload);
        onChange(sortExperiences([...items, created]));
        toast.success("Work experience added");
      }
      closeForm();
    } catch (error) {
      const message = getErrorMessage(error);
      setFormError(message);
      setErrors(getFieldErrors(error));
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete(id: string) {
    if (busyDeleteId) return;
    setBusyDeleteId(id);
    try {
      await deleteExperience(profileId, id);
      onChange(items.filter((item) => item.id !== id));
      if (editingId === id) closeForm();
      setDeletingId(null);
      toast.success("Work experience removed");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyDeleteId(null);
    }
  }

  const inputCls = (key: string) => (errors[key] ? "border-destructive focus-visible:ring-destructive" : "");
  const formTitle = mode === "edit" ? "Edit work experience" : "Add work experience";

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Briefcase className="h-4 w-4 text-muted-foreground" /> Work experience
          </CardTitle>
          <CardDescription>
            Roles that appear on your profile and alongside applications you submit.
          </CardDescription>
        </div>
        {mode === "idle" ? (
          <Button type="button" variant="outline" size="sm" onClick={openCreate}>
            <Plus className="h-3.5 w-3.5" /> Add experience
          </Button>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-4">
        {mode !== "idle" ? (
          <form onSubmit={save} className="space-y-4 rounded-lg border bg-muted/20 p-4" noValidate>
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium">{formTitle}</p>
              <Button type="button" size="sm" variant="ghost" onClick={closeForm} disabled={saving}>
                <X className="h-3.5 w-3.5" /> Cancel
              </Button>
            </div>
            {formError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/25 bg-destructive/5 p-3 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            ) : null}
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Job title" htmlFor="experience-title" error={errors.title} required>
                <Input
                  id="experience-title"
                  value={form.title}
                  onChange={(e) => setField("title", e.target.value)}
                  maxLength={200}
                  placeholder="e.g. Senior Backend Engineer"
                  className={inputCls("title")}
                  aria-invalid={Boolean(errors.title)}
                />
              </FormField>
              <FormField label="Company" htmlFor="experience-company" error={errors.company} required>
                <Input
                  id="experience-company"
                  value={form.company}
                  onChange={(e) => setField("company", e.target.value)}
                  maxLength={200}
                  placeholder="e.g. Acme Corp"
                  className={inputCls("company")}
                  aria-invalid={Boolean(errors.company)}
                />
              </FormField>
              <FormField label="Location" htmlFor="experience-location" error={errors.location}>
                <Input
                  id="experience-location"
                  value={form.location}
                  onChange={(e) => setField("location", e.target.value)}
                  maxLength={200}
                  placeholder="e.g. Remote or Berlin, Germany"
                  className={inputCls("location")}
                  aria-invalid={Boolean(errors.location)}
                />
              </FormField>
              <div className="flex items-end pb-2">
                <label className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-input accent-primary"
                    checked={form.isCurrent}
                    onChange={(e) => setField("isCurrent", e.target.checked)}
                  />
                  I currently work here
                </label>
              </div>
              <FormField label="Start date" htmlFor="experience-start" hint="Month and year">
                <Input
                  id="experience-start"
                  type="month"
                  value={form.startDate}
                  onChange={(e) => setField("startDate", e.target.value)}
                  className={inputCls("startDate")}
                />
              </FormField>
              <FormField label="End date" htmlFor="experience-end" error={errors.endDate} hint={form.isCurrent ? "Disabled while this is your current role." : "Month and year"}>
                <Input
                  id="experience-end"
                  type="month"
                  value={form.isCurrent ? "" : form.endDate}
                  onChange={(e) => setField("endDate", e.target.value)}
                  disabled={form.isCurrent}
                  className={inputCls("endDate")}
                  aria-invalid={Boolean(errors.endDate)}
                />
              </FormField>
              <FormField
                label="Description"
                htmlFor="experience-description"
                error={errors.description}
                className="sm:col-span-2"
              >
                <Textarea
                  id="experience-description"
                  value={form.description}
                  onChange={(e) => setField("description", e.target.value)}
                  maxLength={5000}
                  rows={3}
                  placeholder="Highlights, responsibilities, and impact."
                  className={inputCls("description")}
                  aria-invalid={Boolean(errors.description)}
                />
              </FormField>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit" size="sm" disabled={saving}>
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                {saving ? "Saving..." : mode === "edit" ? "Save changes" : "Add experience"}
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={closeForm} disabled={saving}>
                Cancel
              </Button>
            </div>
          </form>
        ) : null}

        {items.length === 0 ? (
          <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            No work experience added yet. Add your roles so recruiters can see your background.
          </p>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => {
              const range = formatMonthRange(item.startDate, item.endDate, item.isCurrent);
              const confirming = deletingId === item.id;
              return (
                <li key={item.id} className="rounded-lg border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium">{item.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {[item.company, item.location].filter(Boolean).join(" · ")}
                      </p>
                      {range ? <p className="mt-1 text-xs text-muted-foreground">{range}</p> : null}
                    </div>
                    {!confirming ? (
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => openEdit(item)}
                          disabled={saving || busyDeleteId !== null}
                          aria-label={`Edit ${item.title} at ${item.company}`}
                        >
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setDeletingId(item.id)}
                          disabled={saving || busyDeleteId !== null}
                          aria-label={`Remove ${item.title} at ${item.company}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Remove
                        </Button>
                      </div>
                    ) : (
                      <div className="flex shrink-0 flex-wrap items-center gap-1.5 rounded-md border border-destructive/25 bg-destructive/5 p-1.5">
                        <span className="px-1 text-xs text-destructive">Remove this role?</span>
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() => void confirmDelete(item.id)}
                          disabled={busyDeleteId === item.id}
                        >
                          {busyDeleteId === item.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                          Confirm
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setDeletingId(null)}
                          disabled={busyDeleteId === item.id}
                        >
                          Cancel
                        </Button>
                      </div>
                    )}
                  </div>
                  {item.description ? (
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Education
// ---------------------------------------------------------------------------

type EducationForm = {
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startDate: string;
  endDate: string;
  description: string;
};

const EMPTY_EDUCATION_FORM: EducationForm = {
  institution: "",
  degree: "",
  fieldOfStudy: "",
  startDate: "",
  endDate: "",
  description: "",
};

function educationFormFrom(item: PortalEducation): EducationForm {
  return {
    institution: item.institution,
    degree: item.degree ?? "",
    fieldOfStudy: item.fieldOfStudy ?? "",
    startDate: item.startDate ?? "",
    endDate: item.endDate ?? "",
    description: item.description ?? "",
  };
}

function validateEducationForm(form: EducationForm): { errors: Record<string, string>; payload?: PortalEducationInput } {
  const errors: Record<string, string> = {};
  const institution = form.institution.trim();
  if (!institution) errors.institution = "School or institution is required.";
  else if (institution.length > 200) errors.institution = "School must be 200 characters or fewer.";

  const degree = form.degree.trim();
  if (degree.length > 200) errors.degree = "Degree must be 200 characters or fewer.";

  const fieldOfStudy = form.fieldOfStudy.trim();
  if (fieldOfStudy.length > 200) errors.fieldOfStudy = "Field of study must be 200 characters or fewer.";

  const startDate = form.startDate.trim() || null;
  const endDate = form.endDate.trim() || null;
  if (startDate && endDate && endDate < startDate) {
    errors.endDate = "End date must be on or after the start date.";
  }

  const description = form.description.trim();
  if (description.length > 5000) errors.description = "Description must be 5000 characters or fewer.";

  if (Object.keys(errors).length > 0) return { errors };
  return {
    errors,
    payload: {
      institution,
      degree: degree || null,
      fieldOfStudy: fieldOfStudy || null,
      startDate,
      endDate,
      description: description || null,
    },
  };
}

export function EducationSection({
  profileId,
  items,
  onChange,
}: {
  profileId: string;
  items: PortalEducation[];
  onChange: (items: PortalEducation[]) => void;
}) {
  const [mode, setMode] = useState<"idle" | "create" | "edit">("idle");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<EducationForm>(EMPTY_EDUCATION_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [busyDeleteId, setBusyDeleteId] = useState<string | null>(null);

  function openCreate() {
    setMode("create");
    setEditingId(null);
    setForm(EMPTY_EDUCATION_FORM);
    setErrors({});
    setFormError(null);
    setDeletingId(null);
  }

  function openEdit(item: PortalEducation) {
    setMode("edit");
    setEditingId(item.id);
    setForm(educationFormFrom(item));
    setErrors({});
    setFormError(null);
    setDeletingId(null);
  }

  function closeForm() {
    setMode("idle");
    setEditingId(null);
    setForm(EMPTY_EDUCATION_FORM);
    setErrors({});
    setFormError(null);
  }

  function setField<K extends keyof EducationForm>(key: K, value: EducationForm[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key as string];
      return next;
    });
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const result = validateEducationForm(form);
    setErrors(result.errors);
    if (Object.keys(result.errors).length > 0 || !result.payload) {
      setFormError("Please fix the highlighted fields.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      if (mode === "edit" && editingId) {
        const updated = await updateEducation(profileId, editingId, result.payload);
        onChange(sortEducation(items.map((item) => (item.id === updated.id ? updated : item))));
        toast.success("Education updated");
      } else {
        const created = await createEducation(profileId, result.payload);
        onChange(sortEducation([...items, created]));
        toast.success("Education added");
      }
      closeForm();
    } catch (error) {
      const message = getErrorMessage(error);
      setFormError(message);
      setErrors(getFieldErrors(error));
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete(id: string) {
    if (busyDeleteId) return;
    setBusyDeleteId(id);
    try {
      await deleteEducation(profileId, id);
      onChange(items.filter((item) => item.id !== id));
      if (editingId === id) closeForm();
      setDeletingId(null);
      toast.success("Education removed");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyDeleteId(null);
    }
  }

  const inputCls = (key: string) => (errors[key] ? "border-destructive focus-visible:ring-destructive" : "");
  const formTitle = mode === "edit" ? "Edit education" : "Add education";

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-lg">
            <GraduationCap className="h-4 w-4 text-muted-foreground" /> Education
          </CardTitle>
          <CardDescription>Degrees, programs, and schools shown to recruiters.</CardDescription>
        </div>
        {mode === "idle" ? (
          <Button type="button" variant="outline" size="sm" onClick={openCreate}>
            <Plus className="h-3.5 w-3.5" /> Add education
          </Button>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-4">
        {mode !== "idle" ? (
          <form onSubmit={save} className="space-y-4 rounded-lg border bg-muted/20 p-4" noValidate>
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium">{formTitle}</p>
              <Button type="button" size="sm" variant="ghost" onClick={closeForm} disabled={saving}>
                <X className="h-3.5 w-3.5" /> Cancel
              </Button>
            </div>
            {formError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/25 bg-destructive/5 p-3 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            ) : null}
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="School / institution"
                htmlFor="education-institution"
                error={errors.institution}
                required
                className="sm:col-span-2"
              >
                <Input
                  id="education-institution"
                  value={form.institution}
                  onChange={(e) => setField("institution", e.target.value)}
                  maxLength={200}
                  placeholder="e.g. State University"
                  className={inputCls("institution")}
                  aria-invalid={Boolean(errors.institution)}
                />
              </FormField>
              <FormField label="Degree" htmlFor="education-degree" error={errors.degree}>
                <Input
                  id="education-degree"
                  value={form.degree}
                  onChange={(e) => setField("degree", e.target.value)}
                  maxLength={200}
                  placeholder="e.g. Bachelor of Science"
                  className={inputCls("degree")}
                  aria-invalid={Boolean(errors.degree)}
                />
              </FormField>
              <FormField label="Field of study" htmlFor="education-field" error={errors.fieldOfStudy}>
                <Input
                  id="education-field"
                  value={form.fieldOfStudy}
                  onChange={(e) => setField("fieldOfStudy", e.target.value)}
                  maxLength={200}
                  placeholder="e.g. Computer Science"
                  className={inputCls("fieldOfStudy")}
                  aria-invalid={Boolean(errors.fieldOfStudy)}
                />
              </FormField>
              <FormField label="Start date" htmlFor="education-start" hint="Month and year">
                <Input
                  id="education-start"
                  type="month"
                  value={form.startDate}
                  onChange={(e) => setField("startDate", e.target.value)}
                  className={inputCls("startDate")}
                />
              </FormField>
              <FormField label="End date" htmlFor="education-end" error={errors.endDate} hint="Month and year">
                <Input
                  id="education-end"
                  type="month"
                  value={form.endDate}
                  onChange={(e) => setField("endDate", e.target.value)}
                  className={inputCls("endDate")}
                  aria-invalid={Boolean(errors.endDate)}
                />
              </FormField>
              <FormField
                label="Description"
                htmlFor="education-description"
                error={errors.description}
                className="sm:col-span-2"
              >
                <Textarea
                  id="education-description"
                  value={form.description}
                  onChange={(e) => setField("description", e.target.value)}
                  maxLength={5000}
                  rows={3}
                  placeholder="Honors, coursework, or activities (optional)."
                  className={inputCls("description")}
                  aria-invalid={Boolean(errors.description)}
                />
              </FormField>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit" size="sm" disabled={saving}>
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                {saving ? "Saving..." : mode === "edit" ? "Save changes" : "Add education"}
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={closeForm} disabled={saving}>
                Cancel
              </Button>
            </div>
          </form>
        ) : null}

        {items.length === 0 ? (
          <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            No education added yet. Add a degree or program to round out your profile.
          </p>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => {
              const range = formatMonthRange(item.startDate, item.endDate, false);
              const confirming = deletingId === item.id;
              const subtitle = [item.degree, item.fieldOfStudy].filter(Boolean).join(", ");
              return (
                <li key={item.id} className="rounded-lg border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium">{item.institution}</p>
                      {subtitle ? <p className="text-sm text-muted-foreground">{subtitle}</p> : null}
                      {range ? <p className="mt-1 text-xs text-muted-foreground">{range}</p> : null}
                    </div>
                    {!confirming ? (
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => openEdit(item)}
                          disabled={saving || busyDeleteId !== null}
                          aria-label={`Edit ${item.institution}`}
                        >
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setDeletingId(item.id)}
                          disabled={saving || busyDeleteId !== null}
                          aria-label={`Remove ${item.institution}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Remove
                        </Button>
                      </div>
                    ) : (
                      <div className="flex shrink-0 flex-wrap items-center gap-1.5 rounded-md border border-destructive/25 bg-destructive/5 p-1.5">
                        <span className="px-1 text-xs text-destructive">Remove this entry?</span>
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() => void confirmDelete(item.id)}
                          disabled={busyDeleteId === item.id}
                        >
                          {busyDeleteId === item.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                          Confirm
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setDeletingId(null)}
                          disabled={busyDeleteId === item.id}
                        >
                          Cancel
                        </Button>
                      </div>
                    )}
                  </div>
                  {item.description ? (
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
