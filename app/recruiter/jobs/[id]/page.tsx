"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ExternalLink, Loader2, Pencil, RefreshCw, Sparkles, Users } from "lucide-react";
import { toast } from "sonner";
import { RequireRole } from "@/components/require-role";
import { useUser } from "@/lib/auth";
import { useActiveOrganization } from "@/lib/organizations";
import { getErrorMessage } from "@/lib/http";
import { formatDate, formatDateTime } from "@/lib/candidate-portal";
import {
  APPLICATION_STATUS_LABEL,
  EMPLOYMENT_LABEL,
  EXPERIENCE_LABEL,
  JOB_STATUS_LABEL,
  WORKPLACE_LABEL,
  formatJobSalary,
  getJob,
  getJobHistory,
  jobLocation,
  type JobHistoryRow,
  type RecruiterJob,
} from "@/lib/recruiter";
import { Empty, ErrorState, Loading, PageHeader, Pill, selectCls } from "@/components/dashboard/ui";
import { JobForm } from "@/components/recruiter/job-form";
import { JobStatusActions } from "@/components/recruiter/job-status-actions";
import { ApplicationsPanel } from "@/components/recruiter/applications-panel";
import { bulkShortlist, getAiShortlist, type RankedApplicant } from "@/lib/ai-shortlist";
import { AiShortlistBoard } from "@/components/recruiter/ai-shortlist-board";
import { AiPipelineInsightsPanel } from "@/components/recruiter/ai-pipeline-insights-panel";
import { AiCompare, MAX_COMPARE_CANDIDATES, type AiCompareCandidate } from "@/components/recruiter/ai-compare";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}

function DescriptionBlock({ title, text }: { title: string; text?: string | null }) {
  if (!text?.trim()) return null;
  return (
    <section>
      <h2 className="mb-2 text-lg font-semibold">{title}</h2>
      <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{text}</p>
    </section>
  );
}

function SkillChips({ label, skills, tone }: { label: string; skills: string[]; tone: string }) {
  if (skills.length === 0) return null;
  return (
    <div>
      <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {skills.map((skill) => (
          <span key={skill} className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${tone}`}>
            {skill}
          </span>
        ))}
      </div>
    </div>
  );
}

function JobDetail() {
  const params = useParams<{ id: string }>();
  const id = typeof params?.id === "string" ? params.id : "";
  const router = useRouter();
  const { user } = useUser();
  const org = useActiveOrganization();

  const [job, setJob] = useState<RecruiterJob | null>(null);
  const [history, setHistory] = useState<JobHistoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  // AI Shortlist tab: board is lazy-mounted on first open (no eager AI run),
  // then kept mounted so ranking/compare selection survive tab switches.
  const [applicantsTab, setApplicantsTab] = useState<"applicants" | "ai">("applicants");
  const [aiMounted, setAiMounted] = useState(false);
  // The board (slice 7) takes only { jobId, canRun } and owns its paging, so
  // compare selection + bulk top-N read the same ranking via lib/ai-shortlist.
  const [rankedApplicants, setRankedApplicants] = useState<RankedApplicant[]>([]);
  const [rankedLoading, setRankedLoading] = useState(false);
  const [rankedError, setRankedError] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [bulkTopN, setBulkTopN] = useState(5);
  const [bulkConfirmOpen, setBulkConfirmOpen] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [boardRefreshKey, setBoardRefreshKey] = useState(0);

  useEffect(() => {
    setApplicantsTab("applicants");
    setAiMounted(false);
    setRankedApplicants([]);
    setRankedError(null);
    setCompareIds([]);
    setBulkConfirmOpen(false);
  }, [id]);

  const loadRanked = useCallback(async () => {
    if (!id) return;
    setRankedLoading(true);
    setRankedError(null);
    try {
      const page = await getAiShortlist(id, 1, 50);
      setRankedApplicants([...page.items].sort((a, b) => a.rank - b.rank));
    } catch (err) {
      setRankedError(getErrorMessage(err));
    } finally {
      setRankedLoading(false);
    }
  }, [id]);

  // Sync compare/bulk with the board's ranking whenever the AI tab is opened
  // (e.g. after running the shortlist on the board and switching back).
  useEffect(() => {
    if (applicantsTab === "ai") void loadRanked();
  }, [applicantsTab, loadRanked]);

  const activeOrgId = org.active?.id ?? null;

  const fetchAll = useCallback(
    async (showLoader: boolean) => {
      if (!id || !activeOrgId) return;
      if (showLoader) setLoading(true);
      setError(null);
      try {
        const [jobData, historyData] = await Promise.all([getJob(id), getJobHistory(id)]);
        setJob(jobData);
        setHistory(historyData);
      } catch (err) {
        if (showLoader) {
          setJob(null);
          setError(getErrorMessage(err));
        } else {
          toast.error(getErrorMessage(err));
        }
      } finally {
        if (showLoader) setLoading(false);
      }
    },
    [id, activeOrgId]
  );

  useEffect(() => {
    void fetchAll(true);
  }, [fetchAll]);

  const backendRole = user?.backendRole ?? "CANDIDATE";
  const canManageJobs = ["ORGANIZATION_ADMIN", "SUPER_ADMIN", "RECRUITER", "HR"].includes(backendRole);
  const canAdministerJobs = ["ORGANIZATION_ADMIN", "SUPER_ADMIN"].includes(backendRole);
  const canManageStages = ["ORGANIZATION_ADMIN", "SUPER_ADMIN", "RECRUITER", "HR", "HIRING_MANAGER"].includes(
    backendRole
  );

  const backLink = (
    <Link
      href="/recruiter"
      className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition hover:text-foreground"
    >
      <ArrowLeft className="h-4 w-4" /> Back to workspace
    </Link>
  );

  if (org.loading) {
    return (
      <>
        {backLink}
        <Loading text="Loading organization..." />
      </>
    );
  }
  if (org.error) {
    return (
      <>
        {backLink}
        <ErrorState message={org.error} onRetry={org.reload} />
      </>
    );
  }
  if (!org.active) {
    return (
      <>
        {backLink}
        <Empty text="No active organization is available for your account." />
      </>
    );
  }
  if (loading) {
    return (
      <>
        {backLink}
        <Loading text="Loading job..." />
      </>
    );
  }
  if (error || !job) {
    return (
      <>
        {backLink}
        <ErrorState message={error ?? "Job not found."} onRetry={() => void fetchAll(true)} />
      </>
    );
  }

  const editable = job.status !== "CLOSED" && job.status !== "ARCHIVED";
  const hasDescription = Boolean(
    job.description?.trim() || job.responsibilities?.trim() || job.requirements?.trim() || job.qualifications?.trim()
  );
  const requiredSkills = job.requiredSkills ?? [];
  const preferredSkills = job.preferredSkills ?? [];
  const hasSkills = requiredSkills.length > 0 || preferredSkills.length > 0;

  // Bulk top-N shortlist: only candidates ranked in the top N whose current
  // stage can legally move to SHORTLISTED (APPLIED/SCREENING) are moved,
  // after explicit confirmation, via the existing stage API
  // (lib/ai-shortlist bulkShortlist -> POST /applications/:id/stage).
  // Everyone else — inside or outside the top N — is left exactly as they
  // are; nobody is auto-rejected.
  const bulkTop = rankedApplicants.slice(0, bulkTopN);
  const bulkEligible = bulkTop.filter((row) => row.status === "APPLIED" || row.status === "SCREENING");
  const bulkSkipped = bulkTop.filter((row) => row.status !== "APPLIED" && row.status !== "SCREENING");
  const bulkName = (row: RankedApplicant) => row.candidate.fullName;

  const compareCandidates: AiCompareCandidate[] = compareIds
    .map((applicationId) => rankedApplicants.find((row) => row.applicationId === applicationId))
    .filter((row): row is RankedApplicant => Boolean(row))
    .map((row) => ({
      applicationId: row.applicationId,
      candidateName: row.candidate.fullName,
      headline: row.candidate.headline,
      status: row.status,
      rank: row.rank,
      aiScore: row.aiScore?.overallScore ?? null,
      summary: row.aiScore?.summary ?? null,
      strengths: row.aiScore?.strengths ?? [],
      gaps: row.aiScore?.gaps ?? [],
      matchedSkills: row.aiScore?.matchedSkills ?? [],
      missingSkills: row.aiScore?.missingSkills ?? [],
      skills: row.candidate.skills,
      experienceYears: row.candidate.experienceYears,
      location: row.candidate.location,
      appliedAt: row.createdAt,
    }));

  function toggleCompare(applicationId: string) {
    setCompareIds((prev) =>
      prev.includes(applicationId)
        ? prev.filter((id) => id !== applicationId)
        : prev.length >= MAX_COMPARE_CANDIDATES
          ? prev
          : [...prev, applicationId]
    );
  }

  async function runBulkShortlist() {
    if (bulkBusy || bulkEligible.length === 0) return;
    setBulkBusy(true);
    try {
      const result = await bulkShortlist(
        bulkEligible.map((row) => row.applicationId),
        `Shortlisted from AI Shortlist top ${bulkTopN} (recruiter confirmed)`
      );
      if (result.succeeded.length > 0) {
        const movedSet = new Set(result.succeeded.map((app) => app.id));
        setRankedApplicants((prev) =>
          prev.map((row) =>
            movedSet.has(row.applicationId) ? { ...row, status: "SHORTLISTED" as const } : row
          )
        );
        // Remount board + applicants list so their stage pills match.
        setBoardRefreshKey((key) => key + 1);
        toast.success(
          `Shortlisted ${result.succeeded.length} candidate${result.succeeded.length === 1 ? "" : "s"} from the AI top ${bulkTopN}.`
        );
      }
      if (result.failed.length > 0) {
        const nameFor = (applicationId: string) =>
          rankedApplicants.find((row) => row.applicationId === applicationId)?.candidate.fullName ??
          applicationId.slice(0, 8);
        toast.error(
          `Could not shortlist ${result.failed.length}: ${result.failed
            .map((failure) => `${nameFor(failure.applicationId)}: ${failure.error}`)
            .join("; ")}`
        );
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBulkBusy(false);
      setBulkConfirmOpen(false);
    }
  }

  const applicantsTabClass = (value: "applicants" | "ai") =>
    `inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1.5 text-sm font-medium transition sm:flex-none sm:px-3.5 ${
      applicantsTab === value
        ? "bg-primary text-primary-foreground shadow-sm"
        : "text-muted-foreground hover:text-foreground"
    }`;

  return (
    <>
      {backLink}
      <PageHeader
        title={job.title}
        desc={`${job.jobCode} · ${EMPLOYMENT_LABEL[job.employmentType] ?? job.employmentType} · ${
          WORKPLACE_LABEL[job.workplaceType] ?? job.workplaceType
        } · ${jobLocation(job)}`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Pill text={JOB_STATUS_LABEL[job.status]} />
          {job.status === "PUBLISHED" && (
            <Button asChild size="sm" variant="outline">
              <Link href={`/jobs/${job.slug}`} target="_blank">
                View public page <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </Button>
          )}
          {canManageJobs && editable && !editing && (
            <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
              <Pencil className="h-3.5 w-3.5" /> Edit job
            </Button>
          )}
        </div>
      </PageHeader>

      {editing ? (
        <div className="max-w-4xl">
          <JobForm
            mode="edit"
            job={job}
            onSaved={(updated) => {
              setJob((prev) => (prev ? { ...prev, ...updated } : updated));
              setEditing(false);
              void fetchAll(false);
            }}
            onCancel={() => setEditing(false)}
          />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Job description</CardTitle>
                <CardDescription>What candidates see on the public job page.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {hasDescription ? (
                  <>
                    <DescriptionBlock title="About the role" text={job.description} />
                    <DescriptionBlock title="Responsibilities" text={job.responsibilities} />
                    <DescriptionBlock title="Requirements" text={job.requirements} />
                    <DescriptionBlock title="Qualifications" text={job.qualifications} />
                  </>
                ) : hasSkills ? null : (
                  <p className="text-sm text-muted-foreground">
                    No description has been added yet. Use “Edit job” to add the role details.
                  </p>
                )}
                {hasSkills && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <SkillChips
                      label="Required skills"
                      skills={requiredSkills}
                      tone="bg-primary/10 text-primary"
                    />
                    <SkillChips
                      label="Preferred skills"
                      skills={preferredSkills}
                      tone="bg-muted text-muted-foreground"
                    />
                  </div>
                )}
              </CardContent>
            </Card>

            <section>
              <div className="mb-3">
                <h2 className="text-lg font-semibold">Applicants for this role</h2>
                <p className="text-sm text-muted-foreground">
                  {applicantsTab === "ai"
                    ? "AI-ranked shortlist for this role. Compare 2–3 candidates, then confirm any stage move yourself."
                    : "Move candidates between stages or open a profile for the full timeline."}
                </p>
              </div>
              <div
                className="mb-4 flex w-full rounded-lg border bg-card p-1 sm:inline-flex sm:w-auto"
                role="tablist"
                aria-label="Applicants views"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={applicantsTab === "applicants"}
                  className={applicantsTabClass("applicants")}
                  onClick={() => setApplicantsTab("applicants")}
                >
                  <Users className="h-3.5 w-3.5" /> Applicants
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={applicantsTab === "ai"}
                  className={applicantsTabClass("ai")}
                  onClick={() => {
                    setAiMounted(true);
                    setApplicantsTab("ai");
                  }}
                >
                  <Sparkles className="h-3.5 w-3.5" /> AI Shortlist
                </button>
              </div>

              <div className={applicantsTab === "applicants" ? undefined : "hidden"}>
                <ApplicationsPanel
                  key={`${job.id}-${boardRefreshKey}`}
                  jobId={job.id}
                  canManageStages={canManageStages}
                  emptyText="No applications for this job yet."
                />
              </div>

              {aiMounted && (
                <div className={applicantsTab === "ai" ? "space-y-6" : "hidden"}>
                  <AiPipelineInsightsPanel
                    key={`insights-${job.id}-${boardRefreshKey}`}
                    jobId={job.id}
                  />

                  <AiShortlistBoard
                    key={`${job.id}-${boardRefreshKey}`}
                    jobId={job.id}
                    canRun={canManageStages}
                  />

                  {/* Compare picker + bulk read the same ranking via lib/ai-shortlist;
                      refresh after running/re-running the board above. */}
                  <div className="rounded-xl border bg-card p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold">
                          Pick 2–{MAX_COMPARE_CANDIDATES} to compare ({compareIds.length}/
                          {MAX_COMPARE_CANDIDATES} selected)
                        </p>
                        <p className="mt-0.5 text-sm text-muted-foreground">
                          {rankedApplicants.length === 0
                            ? "Run the AI shortlist above, then refresh the ranking here."
                            : "Ranked by AI score. Selection only affects the comparison below."}
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="w-full sm:w-auto"
                        disabled={rankedLoading}
                        onClick={() => void loadRanked()}
                      >
                        {rankedLoading ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <RefreshCw className="h-3.5 w-3.5" />
                        )}
                        Refresh ranking
                      </Button>
                    </div>
                    {rankedError ? (
                      <div className="mt-3">
                        <ErrorState message={rankedError} onRetry={() => void loadRanked()} />
                      </div>
                    ) : rankedLoading && rankedApplicants.length === 0 ? (
                      <div className="mt-3">
                        <Loading text="Loading AI ranking..." />
                      </div>
                    ) : rankedApplicants.length > 0 ? (
                      <ul className="mt-3 max-h-64 space-y-1 overflow-y-auto pr-1">
                        {rankedApplicants.map((row) => {
                          const checked = compareIds.includes(row.applicationId);
                          const disabled = !checked && compareIds.length >= MAX_COMPARE_CANDIDATES;
                          return (
                            <li key={row.applicationId}>
                              <label
                                className={`flex cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-3 py-2 text-sm transition ${
                                  checked ? "border-primary/50 bg-primary/5" : "hover:bg-muted/40"
                                } ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
                              >
                                <input
                                  type="checkbox"
                                  className="h-4 w-4 shrink-0 accent-primary"
                                  checked={checked}
                                  disabled={disabled}
                                  onChange={() => toggleCompare(row.applicationId)}
                                />
                                <span className="w-8 shrink-0 font-semibold text-muted-foreground">
                                  #{row.rank}
                                </span>
                                <span className="min-w-0 flex-1 basis-32 break-words font-medium">
                                  {row.candidate.fullName}
                                </span>
                                <Pill text={APPLICATION_STATUS_LABEL[row.status]} />
                                <span className="ml-auto shrink-0 font-semibold tabular-nums">
                                  {row.aiScore ? `${Math.round(row.aiScore.overallScore)}/100` : "—"}
                                </span>
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    ) : null}
                  </div>

                  {canManageStages && (
                    <div className="rounded-xl border bg-card p-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold">Bulk shortlist top candidates</p>
                          <p className="mt-0.5 text-sm text-muted-foreground">
                            {rankedApplicants.length === 0
                              ? "Available once the AI ranking has loaded — run the shortlist above, then refresh."
                              : `Move the AI top ${bulkTopN} to Shortlisted. You confirm first, and nobody is rejected.`}
                          </p>
                        </div>
                        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                          <label className="inline-flex items-center gap-2 text-sm">
                            <span className="text-muted-foreground">Top</span>
                            <select
                              className={selectCls}
                              value={bulkTopN}
                              disabled={bulkBusy || rankedApplicants.length === 0}
                              onChange={(event) => {
                                setBulkTopN(Number(event.target.value));
                                setBulkConfirmOpen(false);
                              }}
                            >
                              {[3, 5, 10].map((value) => (
                                <option key={value} value={value}>
                                  {value}
                                </option>
                              ))}
                            </select>
                          </label>
                          <Button
                            type="button"
                            size="sm"
                            className="h-auto min-h-9 flex-1 whitespace-normal py-2 sm:flex-none"
                            disabled={bulkBusy || bulkEligible.length === 0}
                            onClick={() => setBulkConfirmOpen(true)}
                          >
                            Shortlist top {bulkTopN}
                            {rankedApplicants.length > 0 ? ` (${bulkEligible.length} to move)` : ""}
                          </Button>
                        </div>
                      </div>

                      {bulkConfirmOpen && (
                        <div
                          role="alertdialog"
                          aria-label={`Confirm shortlisting the AI top ${bulkTopN}`}
                          className="mt-4 rounded-lg border bg-muted/30 p-4"
                        >
                          <p className="text-sm font-medium">
                            Move {bulkEligible.length} candidate{bulkEligible.length === 1 ? "" : "s"} to
                            Shortlisted?
                          </p>
                          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                            {bulkEligible.map((row) => (
                              <li key={row.applicationId}>
                                #{row.rank} {bulkName(row)} — currently{" "}
                                {APPLICATION_STATUS_LABEL[row.status]}
                              </li>
                            ))}
                          </ul>
                          {bulkSkipped.length > 0 && (
                            <p className="mt-2 text-sm text-muted-foreground">
                              Skipped (already shortlisted or further along):{" "}
                              {bulkSkipped.map((row) => bulkName(row)).join(", ")}.
                            </p>
                          )}
                          <p className="mt-2 text-sm text-muted-foreground">
                            Candidates outside the top {bulkTopN} stay exactly as they are. This never
                            rejects anyone, and each move is recorded in the candidate&apos;s timeline.
                          </p>
                          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                            <Button type="button" size="sm" className="w-full sm:w-auto" disabled={bulkBusy} onClick={() => void runBulkShortlist()}>
                              {bulkBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                              Confirm shortlist
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              className="w-full sm:w-auto"
                              disabled={bulkBusy}
                              onClick={() => setBulkConfirmOpen(false)}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <AiCompare
                    candidates={compareCandidates}
                    onRemove={(applicationId) => toggleCompare(applicationId)}
                    onClear={() => setCompareIds([])}
                  />
                </div>
              )}
            </section>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Job details</CardTitle>
              </CardHeader>
              <CardContent>
                <dl className="divide-y">
                  <DetailRow label="Employment type" value={EMPLOYMENT_LABEL[job.employmentType] ?? job.employmentType} />
                  <DetailRow label="Workplace" value={WORKPLACE_LABEL[job.workplaceType] ?? job.workplaceType} />
                  <DetailRow label="Experience" value={`${EXPERIENCE_LABEL[job.experienceLevel] ?? job.experienceLevel} · ${job.experienceMin}${job.experienceMax != null ? `–${job.experienceMax}` : "+"} yrs`} />
                  <DetailRow label="Vacancies" value={String(job.vacancies)} />
                  <DetailRow label="Salary" value={formatJobSalary(job)} />
                  <DetailRow label="Location" value={jobLocation(job)} />
                  {job.address && <DetailRow label="Address" value={job.address} />}
                  {job.educationLevel && <DetailRow label="Education" value={job.educationLevel} />}
                  <DetailRow label="Created by" value={job.createdBy?.name ?? "—"} />
                  <DetailRow label="Created" value={formatDate(job.createdAt)} />
                  {job.publishedAt && <DetailRow label="Published" value={formatDateTime(job.publishedAt)} />}
                  {job.expiresAt && <DetailRow label="Expires" value={formatDateTime(job.expiresAt)} />}
                  {job.applicationDeadline && (
                    <DetailRow label="Apply by" value={formatDateTime(job.applicationDeadline)} />
                  )}
                  {job.closedAt && <DetailRow label="Closed" value={formatDateTime(job.closedAt)} />}
                  <DetailRow label="Last updated" value={formatDateTime(job.updatedAt)} />
                </dl>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Lifecycle</CardTitle>
                <CardDescription>Status changes are recorded in the history below.</CardDescription>
              </CardHeader>
              <CardContent>
                {canManageJobs ? (
                  <JobStatusActions
                    job={job}
                    canManage={canManageJobs}
                    canAdminister={canAdministerJobs}
                    onUpdated={(updated) => {
                      setJob((prev) => (prev ? { ...prev, ...updated } : updated));
                      void fetchAll(false);
                    }}
                    onDeleted={() => router.push("/recruiter")}
                  />
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Your role has read-only access to job postings.
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Status history</CardTitle>
              </CardHeader>
              <CardContent>
                {history.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No status changes recorded yet.</p>
                ) : (
                  <ol className="space-y-4">
                    {history.map((row) => (
                      <li key={row.id} className="relative border-l-2 border-border pl-4">
                        <span className="absolute -left-[5px] top-1.5 h-2 w-2 rounded-full bg-primary" />
                        <div className="flex flex-wrap items-center gap-2">
                          <Pill text={JOB_STATUS_LABEL[row.newStatus]} />
                          <span className="text-xs text-muted-foreground">
                            from {JOB_STATUS_LABEL[row.previousStatus]}
                          </span>
                        </div>
                        {row.reason && <p className="mt-1 text-sm">{row.reason}</p>}
                        <p className="mt-1 text-xs text-muted-foreground">
                          {row.changedBy?.name ?? "System"} · {formatDateTime(row.createdAt)}
                        </p>
                      </li>
                    ))}
                  </ol>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}

export default function RecruiterJobDetailPage() {
  return (
    <RequireRole roles={["recruiter", "admin", "superadmin"]}>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <JobDetail />
      </main>
    </RequireRole>
  );
}
