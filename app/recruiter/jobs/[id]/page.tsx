"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ExternalLink, Pencil } from "lucide-react";
import { toast } from "sonner";
import { RequireRole } from "@/components/require-role";
import { useUser } from "@/lib/auth";
import { useActiveOrganization } from "@/lib/organizations";
import { getErrorMessage } from "@/lib/http";
import { formatDate, formatDateTime } from "@/lib/candidate-portal";
import {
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
import { Empty, ErrorState, Loading, PageHeader, Pill } from "@/components/dashboard/ui";
import { JobForm } from "@/components/recruiter/job-form";
import { JobStatusActions } from "@/components/recruiter/job-status-actions";
import { ApplicationsPanel } from "@/components/recruiter/applications-panel";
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
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No description has been added yet. Use “Edit job” to add the role details.
                  </p>
                )}
              </CardContent>
            </Card>

            <section>
              <div className="mb-3">
                <h2 className="text-lg font-semibold">Applicants for this role</h2>
                <p className="text-sm text-muted-foreground">
                  Move candidates between stages or open a profile for the full timeline.
                </p>
              </div>
              <ApplicationsPanel
                key={job.id}
                jobId={job.id}
                canManageStages={canManageStages}
                emptyText="No applications for this job yet."
              />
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
