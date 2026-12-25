"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { RequireRole } from "@/components/require-role";
import {
  listMyInterviews,
  type PortalInterview,
  type PortalPagination,
} from "@/lib/candidate-portal";
import { getErrorMessage } from "@/lib/http";
import { Empty, ErrorState, Loading, PageHeader } from "@/components/dashboard/ui";
import { InterviewCard } from "@/components/candidate/interview-card";
import { Button } from "@/components/ui/button";

const PAGE_SIZE = 10;

type StatusFilter = "" | "SCHEDULED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "", label: "All" },
  { value: "SCHEDULED", label: "Scheduled" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "NO_SHOW", label: "No show" },
];

const EMPTY_PAGINATION: PortalPagination = { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 0 };

function Interviews() {
  const [items, setItems] = useState<PortalInterview[]>([]);
  const [pagination, setPagination] = useState<PortalPagination>(EMPTY_PAGINATION);
  const [status, setStatus] = useState<StatusFilter>("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async (targetPage: number, targetStatus: string) => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await listMyInterviews({
        page: targetPage,
        limit: PAGE_SIZE,
        ...(targetStatus ? { status: targetStatus } : {}),
      });
      setItems(data.items);
      setPagination(data.pagination);
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(page, status);
  }, [load, page, status]);

  function pickStatus(next: StatusFilter) {
    if (next === status) return;
    setStatus(next);
    setPage(1);
  }

  function handleUpdated(updated: PortalInterview) {
    setItems((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
  }

  const activeFilterLabel = FILTERS.find((filter) => filter.value === status)?.label ?? "All";

  return (
    <>
      <PageHeader
        title="Interviews"
        desc="Confirm your interview slots, request a new time, or review past interviews."
      />

      <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Filter interviews by status">
        {FILTERS.map((filter) => (
          <Button
            key={filter.value || "all"}
            type="button"
            size="sm"
            variant={status === filter.value ? "default" : "outline"}
            aria-pressed={status === filter.value}
            onClick={() => pickStatus(filter.value)}
            disabled={loading}
          >
            {filter.label}
          </Button>
        ))}
      </div>

      {loading ? (
        <Loading text="Loading interviews..." />
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={() => void load(page, status)} />
      ) : items.length === 0 ? (
        status ? (
          <Empty text={`No ${activeFilterLabel.toLowerCase()} interviews.`} />
        ) : (
          <div className="rounded-xl border border-dashed p-10 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <CalendarDays className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-semibold">No interviews scheduled yet</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              When a hiring team invites you to an interview, it will show up here so you can confirm
              or request another time.
            </p>
            <Button asChild variant="outline" className="mt-5">
              <Link href="/dashboard/applications">View my applications</Link>
            </Button>
          </div>
        )
      ) : (
        <>
          <div className="space-y-4">
            {items.map((interview) => (
              <InterviewCard key={interview.id} interview={interview} onChange={handleUpdated} />
            ))}
          </div>

          {pagination.total > 0 ? (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
              <span>
                Showing {items.length === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1}–
                {(pagination.page - 1) * pagination.limit + items.length} of {pagination.total}
              </span>
              {pagination.totalPages > 1 ? (
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={loading || pagination.page <= 1}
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
                    onClick={() => setPage((p) => p + 1)}
                    disabled={loading || pagination.page >= pagination.totalPages}
                  >
                    Next
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}
        </>
      )}
    </>
  );
}

export default function Page() {
  return (
    <RequireRole role="candidate">
      <Interviews />
    </RequireRole>
  );
}
