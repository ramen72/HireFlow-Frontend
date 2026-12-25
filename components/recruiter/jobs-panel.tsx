"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { MapPin, Plus, Search } from "lucide-react";
import { formatDate } from "@/lib/candidate-portal";
import { getErrorMessage } from "@/lib/http";
import {
  EMPLOYMENT_LABEL,
  EXPERIENCE_LABEL,
  JOB_STATUSES,
  JOB_STATUS_LABEL,
  WORKPLACE_LABEL,
  formatJobSalary,
  jobLocation,
  listJobs,
  type JobStatus,
  type RecruiterJob,
} from "@/lib/recruiter";
import { JobStatusActions } from "./job-status-actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Empty, ErrorState, Loading, Pill, selectCls } from "@/components/dashboard/ui";

const PAGE_SIZE = 6;

export function JobsPanel({
  canManage,
  canAdminister,
  onChanged,
  showCreate = true,
}: {
  canManage: boolean;
  canAdminister: boolean;
  onChanged?: () => void;
  showCreate?: boolean;
}) {
  const [jobs, setJobs] = useState<RecruiterJob[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: PAGE_SIZE, total: 0, totalPages: 0 });
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<JobStatus | "">("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listJobs({ page, limit: PAGE_SIZE, search: search || undefined, status: status || undefined });
      setJobs(data.items);
      setPagination(data.pagination);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, search, status, reloadKey]);

  useEffect(() => {
    void load();
  }, [load]);

  function applySearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
    setReloadKey((key) => key + 1);
  }

  function clearFilters() {
    setSearchInput("");
    setSearch("");
    setStatus("");
    setPage(1);
  }

  function handleUpdated() {
    setReloadKey((key) => key + 1);
    onChanged?.();
  }

  function handleDeleted() {
    setReloadKey((key) => key + 1);
    onChanged?.();
  }

  const filtersActive = Boolean(search || status);
  const from = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const to = Math.min(pagination.page * pagination.limit, pagination.total);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <form onSubmit={applySearch} className="flex min-w-[220px] flex-1 items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search jobs by title"
              className="pl-9"
              aria-label="Search jobs by title"
            />
          </div>
          <Button type="submit" variant="outline">
            Search
          </Button>
        </form>
        <label className="inline-flex items-center gap-2 text-sm">
          <span className="sr-only">Filter by status</span>
          <select
            className={selectCls}
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as JobStatus | "");
              setPage(1);
            }}
          >
            <option value="">All statuses</option>
            {JOB_STATUSES.map((value) => (
              <option key={value} value={value}>
                {JOB_STATUS_LABEL[value]}
              </option>
            ))}
          </select>
        </label>
        {filtersActive && (
          <Button type="button" variant="ghost" onClick={clearFilters}>
            Clear
          </Button>
        )}
        {showCreate && canManage && (
          <Button asChild>
            <Link href="/recruiter/new">
              <Plus className="h-4 w-4" /> Post a job
            </Link>
          </Button>
        )}
      </div>

      {loading ? (
        <Loading text="Loading jobs..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : jobs.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center">
          <p className="text-sm text-muted-foreground">
            {filtersActive ? "No jobs match these filters." : "No jobs have been posted for this organization yet."}
          </p>
          {filtersActive ? (
            <Button type="button" variant="outline" size="sm" className="mt-4" onClick={clearFilters}>
              Clear filters
            </Button>
          ) : showCreate && canManage ? (
            <Button asChild size="sm" className="mt-4">
              <Link href="/recruiter/new">
                <Plus className="h-4 w-4" /> Post your first job
              </Link>
            </Button>
          ) : null}
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {jobs.map((job) => (
              <Card key={job.id}>
                <CardContent className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link href={`/recruiter/jobs/${job.id}`} className="text-base font-semibold hover:underline">
                          {job.title}
                        </Link>
                        <Pill text={JOB_STATUS_LABEL[job.status]} />
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {job.jobCode} · {EMPLOYMENT_LABEL[job.employmentType] ?? job.employmentType} ·{" "}
                        {WORKPLACE_LABEL[job.workplaceType] ?? job.workplaceType} ·{" "}
                        {EXPERIENCE_LABEL[job.experienceLevel] ?? job.experienceLevel}
                      </p>
                      <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {jobLocation(job)}
                        </span>
                        <span>{formatJobSalary(job)}</span>
                        <span>
                          {job.vacancies} {job.vacancies === 1 ? "opening" : "openings"}
                        </span>
                      </p>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {job.status === "PUBLISHED" && job.publishedAt
                          ? `Published ${formatDate(job.publishedAt)}${job.expiresAt ? ` · Closes ${formatDate(job.expiresAt)}` : ""}`
                          : `Created ${formatDate(job.createdAt)}`}
                        {job.applicationDeadline ? ` · Apply by ${formatDate(job.applicationDeadline)}` : ""}
                      </p>
                    </div>
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/recruiter/jobs/${job.id}`}>Manage job</Link>
                    </Button>
                  </div>
                  {canManage && (
                    <div className="mt-4 border-t pt-4">
                      <JobStatusActions
                        job={job}
                        canManage={canManage}
                        canAdminister={canAdminister}
                        onUpdated={handleUpdated}
                        onDeleted={handleDeleted}
                      />
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
            <span>
              Showing {from}–{to} of {pagination.total} {pagination.total === 1 ? "job" : "jobs"}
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
