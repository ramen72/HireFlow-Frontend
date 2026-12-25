"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { formatDate } from "@/lib/candidate-portal";
import { getErrorMessage } from "@/lib/http";
import {
  APPLICATION_STATUSES,
  APPLICATION_STATUS_LABEL,
  initials,
  listApplications,
  type ApplicationStatus,
  type RecruiterApplication,
} from "@/lib/recruiter";
import { StageControls } from "./stage-controls";
import { RecruiterResumeButton } from "./recruiter-resume-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, ErrorState, Loading, Pill, selectCls } from "@/components/dashboard/ui";

const PAGE_SIZE = 5;

export function ApplicationsPanel({
  canManageStages,
  onChanged,
  jobId,
  emptyText,
}: {
  canManageStages: boolean;
  onChanged?: () => void;
  jobId?: string;
  emptyText?: string;
}) {
  const [applications, setApplications] = useState<RecruiterApplication[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: PAGE_SIZE, total: 0, totalPages: 0 });
  const [status, setStatus] = useState<ApplicationStatus | "">("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listApplications({
        page,
        limit: PAGE_SIZE,
        status: status || undefined,
        jobId,
      });
      setApplications(data.items);
      setPagination(data.pagination);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, status, jobId, reloadKey]);

  useEffect(() => {
    void load();
  }, [load]);

  function handleChanged(updated: RecruiterApplication) {
    if (status && updated.status !== status) {
      setReloadKey((key) => key + 1);
    } else {
      setApplications((prev) =>
        prev.map((app) => (app.id === updated.id ? { ...app, ...updated } : app))
      );
    }
    onChanged?.();
  }

  const from = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const to = Math.min(pagination.page * pagination.limit, pagination.total);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Stage</span>
          <select
            className={selectCls}
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as ApplicationStatus | "");
              setPage(1);
            }}
          >
            <option value="">All stages</option>
            {APPLICATION_STATUSES.map((value) => (
              <option key={value} value={value}>
                {APPLICATION_STATUS_LABEL[value]}
              </option>
            ))}
          </select>
        </label>
        {status && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              setStatus("");
              setPage(1);
            }}
          >
            Clear filter
          </Button>
        )}
      </div>

      {loading ? (
        <Loading text="Loading applicants..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : applications.length === 0 ? (
        <Empty
          text={
            emptyText ??
            (status
              ? `No applicants in the ${APPLICATION_STATUS_LABEL[status]} stage.`
              : "No applications have been received yet.")
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {applications.map((app) => (
              <Card key={app.id}>
                <CardContent className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                        {initials(app.candidate.fullName)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/recruiter/applications/${app.id}`}
                            className="font-semibold hover:underline"
                          >
                            {app.candidate.fullName}
                          </Link>
                          <Pill text={APPLICATION_STATUS_LABEL[app.status]} />
                        </div>
                        <p className="mt-0.5 text-sm text-muted-foreground">
                          {app.candidate.headline || app.candidate.email}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Applied to{" "}
                          <Link
                            href={`/recruiter/jobs/${app.job.id}`}
                            className="font-medium text-foreground hover:underline"
                          >
                            {app.job.title}
                          </Link>{" "}
                          · {formatDate(app.createdAt)}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/recruiter/applications/${app.id}`}>View applicant</Link>
                      </Button>
                      {app.resume && (
                        <RecruiterResumeButton candidateId={app.candidate.id} resume={app.resume} />
                      )}
                    </div>
                  </div>
                  {canManageStages && (
                    <div className="mt-4 border-t pt-4">
                      <StageControls
                        applicationId={app.id}
                        currentStatus={app.status}
                        onChanged={handleChanged}
                      />
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
            <span>
              Showing {from}–{to} of {pagination.total}{" "}
              {pagination.total === 1 ? "applicant" : "applicants"}
            </span>
            {pagination.totalPages > 1 && (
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
            )}
          </div>
        </>
      )}
    </div>
  );
}
