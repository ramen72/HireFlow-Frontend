"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CalendarClock, ClipboardCheck } from "lucide-react";
import { RequireRole } from "@/components/require-role";
import { useActiveOrganization } from "@/lib/organizations";
import { getErrorMessage } from "@/lib/http";
import { listApplications, type RecruiterApplication } from "@/lib/recruiter";
import {
  INTERVIEW_STATUSES,
  INTERVIEW_STATUS_LABEL,
  INTERVIEW_MODE_LABEL,
  CANDIDATE_RESPONSE_LABEL,
  formatInterviewDateTime,
  listInterviews,
  listRescheduleRequests,
  timezoneLabel,
  type InterviewStatus,
  type RecruiterInterview,
} from "@/lib/interviews";
import { Empty, ErrorState, Loading, PageHeader, Pill, selectCls } from "@/components/dashboard/ui";
import { OrganizationSwitcher } from "@/components/recruiter/organization-switcher";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const PAGE_SIZE = 8;
type Scope = "all" | "upcoming" | "past";

function InterviewsWorkspace() {
  const org = useActiveOrganization();
  const activeOrgId = org.active?.id ?? null;

  const [interviews, setInterviews] = useState<RecruiterInterview[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: PAGE_SIZE, total: 0, totalPages: 0 });
  const [status, setStatus] = useState<InterviewStatus | "">("");
  const [scope, setScope] = useState<Scope>("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [appsById, setAppsById] = useState<Map<string, RecruiterApplication>>(new Map());
  const [pendingRescheduleIds, setPendingRescheduleIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!activeOrgId) return;
    let cancelled = false;
    listApplications({ page: 1, limit: 100 })
      .then((data) => {
        if (!cancelled) setAppsById(new Map(data.items.map((app) => [app.id, app])));
      })
      .catch(() => {
        // Candidate/job labels are a convenience; the interview list still works without them.
      });
    return () => {
      cancelled = true;
    };
  }, [activeOrgId]);

  const load = useCallback(async () => {
    if (!activeOrgId) return;
    setLoading(true);
    setError(null);
    try {
      const now = new Date().toISOString();
      const data = await listInterviews({
        page,
        limit: PAGE_SIZE,
        status: status || undefined,
        ...(scope === "upcoming" ? { from: now } : {}),
        ...(scope === "past" ? { to: now } : {}),
      });
      setInterviews(data.items);
      setPagination(data.pagination);

      // The list endpoint only returns panelists, so pending reschedule flags are
      // resolved per scheduled interview via the reschedule-requests endpoint.
      const scheduled = data.items.filter((item) => item.status === "SCHEDULED");
      const flags = await Promise.allSettled(
        scheduled.map(async (item) => {
          const requests = await listRescheduleRequests(item.id);
          return { id: item.id, pending: requests.some((request) => request.status === "PENDING") };
        })
      );
      setPendingRescheduleIds(
        new Set(
          flags.flatMap((flag) =>
            flag.status === "fulfilled" && flag.value.pending ? [flag.value.id] : []
          )
        )
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [activeOrgId, page, status, scope, reloadKey]);

  useEffect(() => {
    void load();
  }, [load]);

  if (org.loading) return <Loading text="Loading organization..." />;
  if (org.error) return <ErrorState message={org.error} onRetry={org.reload} />;
  if (!org.active) return <Empty text="No active organization is available for your account." />;

  const hasFilters = status !== "" || scope !== "all";
  const from = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const to = Math.min(pagination.page * pagination.limit, pagination.total);

  return (
    <>
      <PageHeader
        title="Interviews"
        desc="Schedule interviews, answer reschedule requests and collect panel scorecards."
      >
        <div className="flex flex-wrap items-center gap-2">
          <OrganizationSwitcher
            organizations={org.organizations}
            active={org.active}
            onSelect={org.selectOrganization}
          />
          <Button asChild variant="outline">
            <Link href="/recruiter/scorecards">
              <ClipboardCheck className="h-4 w-4" /> Scorecards
            </Link>
          </Button>
        </div>
      </PageHeader>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">Status</span>
            <select
              className={selectCls}
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as InterviewStatus | "");
                setPage(1);
              }}
            >
              <option value="">All statuses</option>
              {INTERVIEW_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {INTERVIEW_STATUS_LABEL[value]}
                </option>
              ))}
            </select>
          </label>
          <label className="inline-flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">When</span>
            <select
              className={selectCls}
              value={scope}
              onChange={(event) => {
                setScope(event.target.value as Scope);
                setPage(1);
              }}
            >
              <option value="all">All times</option>
              <option value="upcoming">Upcoming</option>
              <option value="past">Past</option>
            </select>
          </label>
        </div>
        {hasFilters ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              setStatus("");
              setScope("all");
              setPage(1);
            }}
          >
            Clear filters
          </Button>
        ) : null}
      </div>

      {loading ? (
        <Loading text="Loading interviews..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : interviews.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <CalendarClock className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-semibold">
            {hasFilters ? "No interviews match these filters." : "No interviews scheduled yet"}
          </h2>
          {!hasFilters ? (
            <>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                Open an applicant and use “Schedule interview” to book a time with your panel.
              </p>
              <Button asChild variant="outline" className="mt-5">
                <Link href="/recruiter">Open recruiting workspace</Link>
              </Button>
            </>
          ) : null}
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {interviews.map((interview) => {
              const app = appsById.get(interview.applicationId);
              const pendingReschedule = pendingRescheduleIds.has(interview.id);
              const panelNames = interview.panelists.map((panelist) => panelist.user.name);
              return (
                <Card key={interview.id}>
                  <CardContent className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/recruiter/interviews/${interview.id}`}
                            className="font-semibold hover:underline"
                          >
                            {interview.title}
                          </Link>
                          <Pill text={INTERVIEW_STATUS_LABEL[interview.status]} />
                          {interview.status === "SCHEDULED" ? (
                            <Pill text={CANDIDATE_RESPONSE_LABEL[interview.candidateResponse]} />
                          ) : null}
                          {pendingReschedule ? (
                            <span className="inline-block rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-600">
                              Reschedule requested
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1.5 text-sm">
                          <span className="font-medium">
                            {formatInterviewDateTime(interview.scheduledAt, interview.timezone)}
                          </span>{" "}
                          <span className="text-muted-foreground">
                            ({timezoneLabel(interview.timezone)}) · {interview.durationMinutes} min ·{" "}
                            {INTERVIEW_MODE_LABEL[interview.mode] ?? interview.mode}
                          </span>
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {app ? (
                            <>
                              <Link
                                href={`/recruiter/applications/${app.id}`}
                                className="font-medium text-foreground hover:underline"
                              >
                                {app.candidate.fullName}
                              </Link>{" "}
                              ·{" "}
                              <Link
                                href={`/recruiter/jobs/${app.job.id}`}
                                className="hover:underline"
                              >
                                {app.job.title}
                              </Link>
                            </>
                          ) : (
                            <Link
                              href={`/recruiter/applications/${interview.applicationId}`}
                              className="hover:underline"
                            >
                              View application
                            </Link>
                          )}
                          {panelNames.length > 0 ? ` · Panel: ${panelNames.join(", ")}` : ""}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button asChild size="sm" variant="outline">
                          <Link href={`/recruiter/applications/${interview.applicationId}`}>
                            View applicant
                          </Link>
                        </Button>
                        <Button asChild size="sm">
                          <Link href={`/recruiter/interviews/${interview.id}`}>Open interview</Link>
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
            <span>
              Showing {from}–{to} of {pagination.total}{" "}
              {pagination.total === 1 ? "interview" : "interviews"}
            </span>
            {pagination.totalPages > 1 ? (
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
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
                  onClick={() => setPage((current) => current + 1)}
                >
                  Next
                </Button>
              </div>
            ) : null}
          </div>
        </>
      )}
    </>
  );
}

export default function RecruiterInterviewsPage() {
  return (
    <RequireRole roles={["recruiter", "admin", "superadmin"]}>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <InterviewsWorkspace />
      </main>
    </RequireRole>
  );
}
