"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CalendarClock, Pencil } from "lucide-react";
import { RequireRole } from "@/components/require-role";
import { useUser } from "@/lib/auth";
import { useActiveOrganization } from "@/lib/organizations";
import { getErrorMessage } from "@/lib/http";
import { formatDateTime } from "@/lib/candidate-portal";
import {
  CANDIDATE_RESPONSE_LABEL,
  EVALUATION_RECOMMENDATION_LABEL,
  INTERVIEW_MODE_LABEL,
  INTERVIEW_STATUS_LABEL,
  canActOnInterview,
  canManageEvaluationForms,
  canManageInterviews,
  formatInterviewDateTime,
  getInterview,
  getInterviewEvaluationSummary,
  timezoneLabel,
  type EvaluationSummary,
  type InterviewEvaluation,
  type RecruiterInterview,
} from "@/lib/interviews";
import { Empty, ErrorState, Loading, PageHeader, Pill } from "@/components/dashboard/ui";
import { InterviewForm } from "@/components/recruiter/interview-form";
import { InterviewStatusActions } from "@/components/recruiter/interview-status-actions";
import { RescheduleRequests } from "@/components/recruiter/reschedule-requests";
import { ScorecardForm } from "@/components/recruiter/scorecard-form";
import { InterviewEvaluationSummary } from "@/components/recruiter/interview-evaluation-summary";
import { AiInterviewKitCard } from "@/components/recruiter/ai-interview-kit-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

function DetailItem({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm">{children}</dd>
    </div>
  );
}

function InterviewDetail() {
  const params = useParams<{ id: string }>();
  const id = typeof params?.id === "string" ? params.id : "";
  const { user } = useUser();
  const org = useActiveOrganization();
  const activeOrgId = org.active?.id ?? null;
  const backendRole = user?.backendRole ?? "CANDIDATE";

  const [interview, setInterview] = useState<RecruiterInterview | null>(null);
  const [summary, setSummary] = useState<EvaluationSummary | null>(null);
  const [evaluations, setEvaluations] = useState<InterviewEvaluation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);

  const load = useCallback(async () => {
    if (!id || !activeOrgId) return;
    setError(null);
    try {
      const [loadedInterview, loadedSummary] = await Promise.all([
        getInterview(id),
        getInterviewEvaluationSummary(id),
      ]);
      setInterview(loadedInterview);
      setSummary(loadedSummary);
      setEvaluations(loadedInterview.evaluations ?? []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id, activeOrgId]);

  useEffect(() => {
    setLoading(true);
    void load();
  }, [load]);

  const backLink = (
    <Link
      href="/recruiter/interviews"
      className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition hover:text-foreground"
    >
      <ArrowLeft className="h-4 w-4" /> Back to interviews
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
        <Loading text="Loading interview..." />
      </>
    );
  }
  if (error || !interview || !summary) {
    return (
      <>
        {backLink}
        <ErrorState message={error ?? "Interview not found."} onRetry={() => void load()} />
      </>
    );
  }

  const canManage = canManageInterviews(backendRole);
  const canAct = canActOnInterview(backendRole, user?.id, interview);
  const canManageForms = canManageEvaluationForms(backendRole);
  const isScheduled = interview.status === "SCHEDULED";
  const pendingReschedule = (interview.rescheduleRequests ?? []).filter(
    (request) => request.status === "PENDING"
  );
  const ownEvaluation = evaluations.find((evaluation) => evaluation.evaluatorId === user?.id);
  const hasSubmitted = Boolean(ownEvaluation);
  const isAssigned =
    interview.interviewerId === user?.id ||
    interview.panelists.some((panelist) => panelist.userId === user?.id);
  const canViewFeedback = canManage || (isAssigned && hasSubmitted);

  const candidate = summary.interview.application.candidate;
  const job = summary.interview.application.job;
  const interviewerName =
    interview.interviewer?.name ??
    interview.panelists.find((panelist) => panelist.userId === interview.interviewerId)?.user.name ??
    "—";
  const panelNames = interview.panelists.map((panelist) => panelist.user.name);
  const canEvaluate = canAct;

  return (
    <>
      {backLink}
      <PageHeader
        title={interview.title}
        desc={`${candidate.fullName} · ${job.title}`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Pill text={INTERVIEW_STATUS_LABEL[interview.status]} />
          {isScheduled ? <Pill text={CANDIDATE_RESPONSE_LABEL[interview.candidateResponse]} /> : null}
          <Button asChild variant="outline" size="sm">
            <Link href={`/recruiter/applications/${interview.applicationId}`}>View applicant</Link>
          </Button>
        </div>
      </PageHeader>

      {pendingReschedule.length > 0 && isScheduled ? (
        <div className="mb-6 rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
          <p className="font-medium">
            {pendingReschedule.length === 1
              ? "The candidate requested a new time"
              : `The candidate requested ${pendingReschedule.length} new times`}
          </p>
          <p className="mt-0.5 text-muted-foreground">
            Review the request{ pendingReschedule.length === 1 ? "" : "s"} below to approve or decline.
          </p>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {isScheduled && canAct ? (
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">Interview actions</CardTitle>
                    <CardDescription>
                      Update the schedule, mark the interview completed, cancel it, or record a no-show.
                    </CardDescription>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setEditing((current) => !current)}
                    aria-expanded={editing}
                  >
                    <Pencil className="h-3.5 w-3.5" /> {editing ? "Close editor" : "Edit interview"}
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {editing ? (
                  <div className="rounded-lg border bg-muted/20 p-4">
                    <InterviewForm
                      key={interview.id}
                      interview={interview}
                      onSaved={() => {
                        setEditing(false);
                        void load();
                      }}
                      onCancel={() => setEditing(false)}
                    />
                  </div>
                ) : null}
                <InterviewStatusActions
                  interviewId={interview.id}
                  onChanged={() => {
                    setEditing(false);
                    void load();
                  }}
                />
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Interview details</CardTitle>
              <CardDescription>Scheduled time and logistics shared with the candidate and panel.</CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-4 sm:grid-cols-2">
                <DetailItem label="When">
                  {formatInterviewDateTime(interview.scheduledAt, interview.timezone)}{" "}
                  <span className="text-muted-foreground">({timezoneLabel(interview.timezone)})</span>
                </DetailItem>
                <DetailItem label="Duration">{interview.durationMinutes} minutes</DetailItem>
                <DetailItem label="Format">{INTERVIEW_MODE_LABEL[interview.mode] ?? interview.mode}</DetailItem>
                <DetailItem label="Interviewer">{interviewerName}</DetailItem>
                <DetailItem label="Panel">
                  {panelNames.length > 0 ? panelNames.join(", ") : "No panel members"}
                </DetailItem>
                <DetailItem label="Location or meeting link">
                  {interview.location ? (
                    /^https?:\/\//i.test(interview.location) ? (
                      <a
                        href={interview.location}
                        target="_blank"
                        rel="noreferrer"
                        className="text-primary hover:underline"
                      >
                        {interview.location}
                      </a>
                    ) : (
                      interview.location
                    )
                  ) : (
                    <span className="text-muted-foreground">Not set</span>
                  )}
                </DetailItem>
                <div className="sm:col-span-2">
                  <DetailItem label="Notes for the panel">
                    {interview.notes?.trim() ? (
                      <span className="whitespace-pre-line">{interview.notes}</span>
                    ) : (
                      <span className="text-muted-foreground">No notes</span>
                    )}
                  </DetailItem>
                </div>
                <DetailItem label="Created">
                  {formatDateTime(interview.createdAt)}
                  {interview.createdBy?.name ? ` by ${interview.createdBy.name}` : ""}
                </DetailItem>
                <DetailItem label="Application">
                  <Link href={`/recruiter/applications/${interview.applicationId}`} className="text-primary hover:underline">
                    Open application
                  </Link>
                </DetailItem>
              </dl>
            </CardContent>
          </Card>

          {canManage ? <AiInterviewKitCard interviewId={interview.id} /> : null}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Evaluation summary</CardTitle>
              <CardDescription>Panel progress, criteria averages and written feedback.</CardDescription>
            </CardHeader>
            <CardContent>
              <InterviewEvaluationSummary
                summary={summary}
                evaluations={evaluations}
                canViewFeedback={canViewFeedback}
                lockedNote={
                  canEvaluate
                    ? "Submit your own scorecard to unlock panel feedback, average ratings and consensus scores."
                    : "Panel feedback is only visible to hiring team managers and assigned panelists."
                }
              />
            </CardContent>
          </Card>

          {interview.statusHistory && interview.statusHistory.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Status history</CardTitle>
              </CardHeader>
              <CardContent>
                <ol className="relative space-y-4 border-l pl-5">
                  {interview.statusHistory.map((entry, index) => (
                    <li key={entry.id} className="relative">
                      <span
                        className={`absolute -left-[26px] top-1 h-3 w-3 rounded-full border-2 border-background ${
                          index === (interview.statusHistory?.length ?? 0) - 1 ? "bg-primary" : "bg-muted-foreground/40"
                        }`}
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <Pill text={INTERVIEW_STATUS_LABEL[entry.toStatus] ?? entry.toStatus} />
                        <span className="text-xs text-muted-foreground">{formatDateTime(entry.createdAt)}</span>
                      </div>
                      {entry.note?.trim() ? <p className="mt-1 text-sm">{entry.note}</p> : null}
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          ) : null}
        </div>

        <div className="space-y-6">
          {interview.status === "COMPLETED" ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Your scorecard</CardTitle>
                <CardDescription>
                  {hasSubmitted && ownEvaluation
                    ? `Submitted ${formatDateTime(ownEvaluation.submittedAt)}.`
                    : "Score the candidate against the criteria and give your recommendation."}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {hasSubmitted && ownEvaluation ? (
                  <div className="space-y-2 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">Your recommendation</span>
                      <Pill
                        text={
                          EVALUATION_RECOMMENDATION_LABEL[ownEvaluation.recommendation] ??
                          ownEvaluation.recommendation
                        }
                      />
                    </div>
                    <p className="text-muted-foreground">
                      Overall rating: {ownEvaluation.overallRating}/5 · {ownEvaluation.form?.title ?? "Scorecard"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Each panelist can submit one scorecard per interview.
                    </p>
                  </div>
                ) : canEvaluate ? (
                  <ScorecardForm
                    interviewId={interview.id}
                    jobId={job.id}
                    canManageForms={canManageForms}
                    onSubmitted={() => void load()}
                  />
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Only managers and assigned panelists can submit a scorecard for this interview.
                  </p>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Scorecard</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  {interview.status === "SCHEDULED"
                    ? "Scorecards unlock once the interview is marked completed."
                    : `Scorecards are unavailable for a ${INTERVIEW_STATUS_LABEL[interview.status].toLowerCase()} interview.`}
                </p>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Reschedule requests</CardTitle>
              <CardDescription>Candidate requests to move this interview to a new time.</CardDescription>
            </CardHeader>
            <CardContent>
              <RescheduleRequests
                interviewId={interview.id}
                requests={interview.rescheduleRequests ?? []}
                timezone={interview.timezone}
                canManage={canAct && isScheduled}
                onChanged={() => load()}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Candidate & job</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Candidate</p>
                <p className="mt-0.5 font-medium">{candidate.fullName}</p>
                <a href={`mailto:${candidate.email}`} className="text-xs text-muted-foreground hover:underline">
                  {candidate.email}
                </a>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Job</p>
                <Link
                  href={`/recruiter/jobs/${job.id}`}
                  className="mt-0.5 block font-medium hover:underline"
                >
                  {job.title}
                </Link>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <CalendarClock className="h-3.5 w-3.5" />
                <Link href={`/recruiter/applications/${interview.applicationId}`} className="hover:text-foreground hover:underline">
                  Open full application
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

export default function RecruiterInterviewDetailPage() {
  return (
    <RequireRole roles={["recruiter", "admin", "superadmin"]}>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <InterviewDetail />
      </main>
    </RequireRole>
  );
}
