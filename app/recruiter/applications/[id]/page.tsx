"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Briefcase, CalendarPlus, ExternalLink, FileText, GraduationCap, Mail, MapPin, Phone, Star } from "lucide-react";
import { RequireRole } from "@/components/require-role";
import { useUser } from "@/lib/auth";
import { useActiveOrganization } from "@/lib/organizations";
import { getErrorMessage } from "@/lib/http";
import { formatBytes } from "@/lib/files";
import { formatDate, formatDateTime, formatMonthRange } from "@/lib/candidate-portal";
import {
  APPLICATION_STATUS_LABEL,
  applicationStatusLabel,
  getApplication,
  initials,
  type ApplicationStatus,
  type RecruiterApplicationDetail,
  type RecruiterApplication,
} from "@/lib/recruiter";
import {
  CANDIDATE_RESPONSE_LABEL,
  INTERVIEW_STATUS_LABEL,
  canManageInterviews,
} from "@/lib/interviews";
import { Empty, ErrorState, Loading, PageHeader, Pill } from "@/components/dashboard/ui";
import { getApplicationAiScore, type AiScore } from "@/lib/ai-shortlist";
import { AiScoreBadge } from "@/components/recruiter/ai-score-badge";
import { AiScoreCard } from "@/components/recruiter/ai-score-card";
import { AiCandidateSummaryCard } from "@/components/recruiter/ai-candidate-summary-card";
import { StageControls } from "@/components/recruiter/stage-controls";
import { InterviewForm } from "@/components/recruiter/interview-form";
import { RecruiterResumeButton } from "@/components/recruiter/recruiter-resume-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const INTERVIEW_MODE_LABEL: Record<string, string> = {
  ONSITE: "On-site",
  VIDEO: "Video call",
  PHONE: "Phone call",
};

const VERDICT_LABEL: Record<string, string> = {
  ADVANCE: "Advance",
  HOLD: "Hold",
  REJECT: "Reject",
};

function titleCase(value: string): string {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

/** Formats enum-like storage values (e.g. CANDIDATE_PORTAL) while leaving free-text sources untouched. */
function prettySource(value: string | null | undefined): string {
  const source = value?.trim();
  if (!source) return "Direct";
  return /^[A-Z0-9_]+$/.test(source) ? titleCase(source) : source;
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}

function ApplicationDetail() {
  const params = useParams<{ id: string }>();
  const id = typeof params?.id === "string" ? params.id : "";
  const { user } = useUser();
  const org = useActiveOrganization();

  const [app, setApp] = useState<RecruiterApplicationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showSchedule, setShowSchedule] = useState(false);
  // AI score loads independently so a slow/failed AI request never blocks
  // the applicant profile; `null` score (404) means "not scored yet".
  const [aiScore, setAiScore] = useState<AiScore | null>(null);
  const [aiScoreState, setAiScoreState] = useState<"loading" | "ready" | "error">("loading");
  const [aiScoreError, setAiScoreError] = useState<string | null>(null);
  const aiScoreRequest = useRef(0);

  const activeOrgId = org.active?.id ?? null;

  const load = useCallback(async () => {
    if (!id || !activeOrgId) return;
    setLoading(true);
    setError(null);
    try {
      setApp(await getApplication(id));
    } catch (err) {
      setApp(null);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id, activeOrgId]);

  useEffect(() => {
    void load();
  }, [load]);

  const loadAiScore = useCallback(async () => {
    if (!id || !activeOrgId) return;
    const request = ++aiScoreRequest.current;
    setAiScoreState("loading");
    setAiScoreError(null);
    try {
      const score = await getApplicationAiScore(id);
      if (aiScoreRequest.current !== request) return;
      setAiScore(score);
      setAiScoreState("ready");
    } catch (err) {
      if (aiScoreRequest.current !== request) return;
      setAiScore(null);
      setAiScoreError(getErrorMessage(err));
      setAiScoreState("error");
    }
  }, [id, activeOrgId]);

  useEffect(() => {
    void loadAiScore();
  }, [loadAiScore]);

  const backendRole = user?.backendRole ?? "CANDIDATE";
  const canManageStages = ["ORGANIZATION_ADMIN", "SUPER_ADMIN", "RECRUITER", "HR", "HIRING_MANAGER"].includes(
    backendRole
  );
  const canScheduleInterview = canManageInterviews(backendRole);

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
        <Loading text="Loading applicant..." />
      </>
    );
  }
  if (error || !app) {
    return (
      <>
        {backLink}
        <ErrorState message={error ?? "Application not found."} onRetry={() => void load()} />
      </>
    );
  }

  const candidate = app.candidate;
  const experiences = candidate.experiences ?? [];
  const education = candidate.education ?? [];
  const pendingInterview = app.interviews.find((interview) =>
    interview.rescheduleRequests.some((request) => request.status === "PENDING")
  );
  const pendingReschedule = pendingInterview?.rescheduleRequests.find(
    (request) => request.status === "PENDING"
  );
  const terminalStage = ["HIRED", "REJECTED", "WITHDRAWN"].includes(app.status);
  const canScheduleForApplication = canScheduleInterview && !terminalStage;

  return (
    <>
      {backLink}
      <PageHeader
        title={candidate.fullName}
        desc={[candidate.headline, candidate.location].filter(Boolean).join(" · ") || candidate.email}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Pill text={applicationStatusLabel(app.status)} />
          {aiScoreState === "ready" && <AiScoreBadge score={aiScore} />}
          {app.resume && <RecruiterResumeButton candidateId={candidate.id} resume={app.resume} label="Download resume" />}
        </div>
      </PageHeader>

      {canManageStages ? (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-base">Move this application</CardTitle>
            <CardDescription>
              Every stage change is recorded in the timeline below and notifies the candidate.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <StageControls
              applicationId={app.id}
              currentStatus={app.status}
              onChanged={(_updated: RecruiterApplication) => {
                void load();
              }}
            />
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {aiScoreState === "loading" ? (
            <Loading text="Loading AI match score..." />
          ) : aiScoreState === "error" ? (
            <ErrorState
              message={`AI match score unavailable: ${aiScoreError ?? "unknown error"}`}
              onRetry={() => void loadAiScore()}
            />
          ) : (
            <AiScoreCard score={aiScore} applicationId={app.id} />
          )}

          {canManageStages ? <AiCandidateSummaryCard applicationId={app.id} /> : null}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Application timeline</CardTitle>
              <CardDescription>
                Applied {formatDateTime(app.createdAt)} for{" "}
                <Link href={`/recruiter/jobs/${app.job.id}`} className="font-medium text-foreground hover:underline">
                  {app.job.title}
                </Link>
              </CardDescription>
            </CardHeader>
            <CardContent>
              {app.statusHistory.length === 0 ? (
                <p className="text-sm text-muted-foreground">No status updates recorded yet.</p>
              ) : (
                <ol className="relative space-y-5 border-l pl-5">
                  {app.statusHistory.map((entry, index) => {
                    const latest = index === app.statusHistory.length - 1;
                    return (
                      <li key={entry.id} className="relative">
                        <span
                          className={`absolute -left-[26px] top-1 h-3 w-3 rounded-full border-2 border-background ${
                            latest ? "bg-primary" : "bg-muted-foreground/40"
                          }`}
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <Pill text={applicationStatusLabel(entry.toStatus)} />
                          <span className="text-xs text-muted-foreground">{formatDateTime(entry.createdAt)}</span>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {entry.fromStatus
                            ? `${APPLICATION_STATUS_LABEL[entry.fromStatus as ApplicationStatus] ?? entry.fromStatus} → ${
                                APPLICATION_STATUS_LABEL[entry.toStatus as ApplicationStatus] ?? entry.toStatus
                              }`
                            : "Application submitted"}
                        </p>
                        {entry.note?.trim() ? <p className="mt-1.5 text-sm">{entry.note}</p> : null}
                      </li>
                    );
                  })}
                </ol>
              )}
            </CardContent>
          </Card>

          {app.coverLetter?.trim() ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Cover letter</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{app.coverLetter}</p>
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Briefcase className="h-4 w-4 text-muted-foreground" /> Work experience
              </CardTitle>
              <CardDescription>Roles listed on the candidate&apos;s profile.</CardDescription>
            </CardHeader>
            <CardContent>
              {experiences.length === 0 ? (
                <p className="text-sm text-muted-foreground">No work experience listed.</p>
              ) : (
                <ul className="space-y-4">
                  {experiences.map((item) => {
                    const range = formatMonthRange(item.startDate, item.endDate, item.isCurrent);
                    return (
                      <li key={item.id} className="border-l-2 border-muted pl-4">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                          <p className="text-sm font-medium">{item.title}</p>
                          {range ? <p className="text-xs text-muted-foreground">{range}</p> : null}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {[item.company, item.location].filter(Boolean).join(" · ")}
                        </p>
                        {item.description ? (
                          <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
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

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <GraduationCap className="h-4 w-4 text-muted-foreground" /> Education
              </CardTitle>
              <CardDescription>Degrees and programs listed on the candidate&apos;s profile.</CardDescription>
            </CardHeader>
            <CardContent>
              {education.length === 0 ? (
                <p className="text-sm text-muted-foreground">No education listed.</p>
              ) : (
                <ul className="space-y-4">
                  {education.map((item) => {
                    const range = formatMonthRange(item.startDate, item.endDate, false);
                    const subtitle = [item.degree, item.fieldOfStudy].filter(Boolean).join(", ");
                    return (
                      <li key={item.id} className="border-l-2 border-muted pl-4">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                          <p className="text-sm font-medium">{item.institution}</p>
                          {range ? <p className="text-xs text-muted-foreground">{range}</p> : null}
                        </div>
                        {subtitle ? <p className="text-sm text-muted-foreground">{subtitle}</p> : null}
                        {item.description ? (
                          <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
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

          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-base">Interviews</CardTitle>
                  <CardDescription>
                    Schedule interviews with the panel and manage reschedules and scorecards.
                  </CardDescription>
                </div>
                {canScheduleForApplication && !showSchedule ? (
                  <Button type="button" size="sm" onClick={() => setShowSchedule(true)}>
                    <CalendarPlus className="h-3.5 w-3.5" /> Schedule interview
                  </Button>
                ) : null}
              </div>
            </CardHeader>
            <CardContent>
              {showSchedule ? (
                <div className="mb-4 rounded-lg border bg-muted/20 p-4">
                  <p className="mb-3 text-sm font-medium">Schedule a new interview</p>
                  <InterviewForm
                    applicationId={app.id}
                    onSaved={() => {
                      setShowSchedule(false);
                      void load();
                    }}
                    onCancel={() => setShowSchedule(false)}
                  />
                </div>
              ) : null}
              {pendingReschedule && pendingInterview ? (
                <div className="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-medium">Candidate requested a reschedule</p>
                      <p className="mt-0.5 text-muted-foreground">
                        Proposed {formatDateTime(pendingReschedule.proposedAt)}
                        {pendingReschedule.reason ? ` — ${pendingReschedule.reason}` : ""}
                      </p>
                    </div>
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/recruiter/interviews/${pendingInterview.id}`}>Review reschedule</Link>
                    </Button>
                  </div>
                </div>
              ) : null}
              {app.interviews.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No interviews scheduled yet.
                  {canScheduleForApplication ? " Use “Schedule interview” to book a time." : ""}
                </p>
              ) : (
                <ul className="space-y-3">
                  {app.interviews.map((interview) => (
                    <li key={interview.id} className="rounded-lg border p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Link
                          href={`/recruiter/interviews/${interview.id}`}
                          className="font-medium hover:underline"
                        >
                          {interview.title}
                        </Link>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Pill text={INTERVIEW_STATUS_LABEL[interview.status] ?? titleCase(interview.status)} />
                          {interview.status === "SCHEDULED" ? (
                            <Pill
                              text={
                                CANDIDATE_RESPONSE_LABEL[interview.candidateResponse] ??
                                titleCase(interview.candidateResponse)
                              }
                            />
                          ) : null}
                        </div>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {formatDateTime(interview.scheduledAt)} · {interview.durationMinutes} min ·{" "}
                        {INTERVIEW_MODE_LABEL[interview.mode] ?? interview.mode}
                      </p>
                      {interview.panelists.length > 0 ? (
                        <p className="mt-1 text-xs text-muted-foreground">
                          Panel: {interview.panelists.map((panelist) => panelist.user.name).join(", ")}
                        </p>
                      ) : null}
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        <Button asChild size="sm" variant="outline">
                          <Link href={`/recruiter/interviews/${interview.id}`}>Open interview</Link>
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Screening reviews</CardTitle>
              <CardDescription>Feedback from the screening team.</CardDescription>
            </CardHeader>
            <CardContent>
              {app.screeningReviews.length === 0 ? (
                <p className="text-sm text-muted-foreground">No screening reviews have been submitted.</p>
              ) : (
                <ul className="space-y-3">
                  {app.screeningReviews.map((review) => (
                    <li key={review.id} className="rounded-lg border p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-medium">{review.reviewer.name}</span>
                        <div className="flex flex-wrap items-center gap-2">
                          {review.rating != null ? (
                            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                              <Star className="h-3.5 w-3.5" /> {review.rating}/5
                            </span>
                          ) : null}
                          <Pill text={VERDICT_LABEL[review.verdict] ?? review.verdict} />
                        </div>
                      </div>
                      {review.notes?.trim() ? <p className="mt-2 text-sm">{review.notes}</p> : null}
                      <p className="mt-1 text-xs text-muted-foreground">{formatDateTime(review.createdAt)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Candidate</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-base font-semibold text-primary">
                  {initials(candidate.fullName)}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{candidate.fullName}</p>
                  <p className="truncate text-xs text-muted-foreground">{candidate.status}</p>
                </div>
              </div>
              <div className="space-y-2 text-sm">
                <a href={`mailto:${candidate.email}`} className="flex items-center gap-2 hover:underline">
                  <Mail className="h-4 w-4 text-muted-foreground" /> {candidate.email}
                </a>
                {candidate.phone ? (
                  <a href={`tel:${candidate.phone}`} className="flex items-center gap-2 hover:underline">
                    <Phone className="h-4 w-4 text-muted-foreground" /> {candidate.phone}
                  </a>
                ) : null}
                {candidate.location ? (
                  <p className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-muted-foreground" /> {candidate.location}
                  </p>
                ) : null}
                {candidate.linkedinUrl ? (
                  <a
                    href={candidate.linkedinUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 text-primary hover:underline"
                  >
                    LinkedIn <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : null}
                {candidate.portfolioUrl ? (
                  <a
                    href={candidate.portfolioUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 text-primary hover:underline"
                  >
                    Portfolio <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : null}
              </div>
              {candidate.skills.length > 0 ? (
                <div>
                  <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">Skills</p>
                  <div className="flex flex-wrap gap-1.5">
                    {candidate.skills.map((skill) => (
                      <span key={skill} className="rounded-full bg-muted px-2.5 py-0.5 text-xs">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
              {candidate.summary?.trim() ? (
                <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{candidate.summary}</p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Resume</CardTitle>
            </CardHeader>
            <CardContent>
              {app.resume ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{app.resume.originalName}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatBytes(app.resume.sizeBytes)} · Uploaded {formatDate(app.resume.createdAt)}
                      </p>
                    </div>
                  </div>
                  <RecruiterResumeButton candidateId={candidate.id} resume={app.resume} />
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No resume attached to this application.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Application details</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="divide-y">
                <DetailRow label="Stage" value={APPLICATION_STATUS_LABEL[app.status]} />
                <DetailRow label="Applied" value={formatDateTime(app.createdAt)} />
                <DetailRow label="Source" value={prettySource(app.source)} />
                <DetailRow label="Job" value={app.job.title} />
                {app.job.jobCode ? <DetailRow label="Job code" value={app.job.jobCode} /> : null}
                {app.job.department ? <DetailRow label="Department" value={app.job.department.name} /> : null}
                {app.screeningVerdict ? (
                  <DetailRow
                    label="Screening verdict"
                    value={`${VERDICT_LABEL[app.screeningVerdict] ?? app.screeningVerdict}${
                      app.screeningRating != null ? ` · ${app.screeningRating}/5` : ""
                    }`}
                  />
                ) : null}
                {app.rejectionReason ? (
                  <DetailRow label="Rejection reason" value={titleCase(app.rejectionReason)} />
                ) : null}
                {app.rejectionNote ? <DetailRow label="Rejection note" value={app.rejectionNote} /> : null}
                {app.hiredAt ? <DetailRow label="Hired" value={formatDateTime(app.hiredAt)} /> : null}
                {app.rejectedAt ? <DetailRow label="Rejected" value={formatDateTime(app.rejectedAt)} /> : null}
                {app.withdrawnAt ? <DetailRow label="Withdrawn" value={formatDateTime(app.withdrawnAt)} /> : null}
                <DetailRow label="Last updated" value={formatDateTime(app.updatedAt)} />
              </dl>
              {app.tags.length > 0 ? (
                <div className="mt-3 border-t pt-3">
                  <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">Tags</p>
                  <div className="flex flex-wrap gap-1.5">
                    {app.tags.map((tag) => (
                      <span key={tag} className="rounded-full bg-muted px-2.5 py-0.5 text-xs">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>

          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Briefcase className="h-3.5 w-3.5" />
            <Link href={`/recruiter/jobs/${app.job.id}`} className="hover:text-foreground hover:underline">
              Open job posting
            </Link>
          </p>
        </div>
      </div>
    </>
  );
}

export default function RecruiterApplicationDetailPage() {
  return (
    <RequireRole roles={["recruiter", "admin", "superadmin"]}>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <ApplicationDetail />
      </main>
    </RequireRole>
  );
}
