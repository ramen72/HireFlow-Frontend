"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { RequireRole } from "@/components/require-role";
import { useUser } from "@/lib/auth";
import {
  listMyApplications,
  type PortalApplicationListItem,
  type PortalApplicationStatus,
  type PortalPagination,
} from "@/lib/candidate-portal";
import { getErrorMessage } from "@/lib/http";
import { Empty, ErrorState, Loading, PageHeader } from "@/components/dashboard/ui";
import { ApplicationCard } from "@/components/candidate/application-card";
import { Button } from "@/components/ui/button";

const PAGE_SIZE = 10;

const FILTERS: { value: "" | PortalApplicationStatus; label: string }[] = [
  { value: "", label: "All" },
  { value: "APPLIED", label: "Applied" },
  { value: "SCREENING", label: "Screening" },
  { value: "SHORTLISTED", label: "Shortlisted" },
  { value: "INTERVIEW", label: "Interview" },
  { value: "OFFER", label: "Offer" },
  { value: "HIRED", label: "Hired" },
  { value: "REJECTED", label: "Rejected" },
  { value: "WITHDRAWN", label: "Withdrawn" },
];

const EMPTY_PAGINATION: PortalPagination = { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 0 };

function CandidateApplications() {
  const [items, setItems] = useState<PortalApplicationListItem[]>([]);
  const [pagination, setPagination] = useState<PortalPagination>(EMPTY_PAGINATION);
  const [status, setStatus] = useState<"" | PortalApplicationStatus>("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async (targetPage: number, targetStatus: string) => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await listMyApplications({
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

  function pickStatus(next: "" | PortalApplicationStatus) {
    if (next === status) return;
    setStatus(next);
    setPage(1);
  }

  return (
    <>
      <PageHeader
        title="My applications"
        desc="Track every role you've applied to and see what happens next."
      >
        <Button asChild>
          <Link href="/jobs">
            <Plus className="h-4 w-4" /> Find more jobs
          </Link>
        </Button>
      </PageHeader>

      <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Filter applications by status">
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
        <Loading text="Loading applications..." />
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={() => void load(page, status)} />
      ) : items.length === 0 ? (
        status ? (
          <Empty text="No applications with this status." />
        ) : (
          <div className="rounded-xl border border-dashed p-10 text-center">
            <h2 className="text-lg font-semibold">You haven&apos;t applied anywhere yet</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              Browse open roles, submit your application with a resume, and track every step here.
            </p>
            <Button asChild className="mt-5">
              <Link href="/jobs">Browse open jobs</Link>
            </Button>
          </div>
        )
      ) : (
        <>
          <div className="space-y-4">
            {items.map((application) => (
              <ApplicationCard key={application.id} application={application} />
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

function AdminApplicationsNotice() {
  return (
    <>
      <PageHeader
        title="All applications"
        desc="Organization applications are reviewed in the recruiter workspace."
      />
      <Empty text="Organization-wide application review is managed by recruiters and hiring teams. Candidate applications are tracked in each candidate's own portal." />
    </>
  );
}

function Applications() {
  const { user } = useUser();
  if (!user) return null;
  return user.role === "candidate" ? <CandidateApplications /> : <AdminApplicationsNotice />;
}

export default function Page() {
  return (
    <RequireRole roles={["candidate", "admin", "superadmin"]}>
      <Applications />
    </RequireRole>
  );
}
