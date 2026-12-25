import Link from "next/link";
import { Search } from "lucide-react";
import { getPublicJobs } from "@/lib/api";
import { JobCard } from "@/components/job-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const metadata = { title: "Jobs | HireFlow" };

export default async function Jobs({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const params = await searchParams;
  const q = params.q ?? "";
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const limit = 12;
  const { items, pagination } = await getPublicJobs({ search: q, page, limit });

  const hrefFor = (target: number) => {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (target > 1) sp.set("page", String(target));
    const qs = sp.toString();
    return qs ? `/jobs?${qs}` : "/jobs";
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Open Positions</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {pagination.total > 0
              ? `${pagination.total} published ${pagination.total === 1 ? "job" : "jobs"}${q ? ` matching “${q}”` : ""}`
              : "Browse published roles from active hiring teams."}
          </p>
        </div>
      </div>
      <form action="/jobs" className="mb-6 flex max-w-md gap-2">
        <Input name="q" defaultValue={q} placeholder="Search jobs..." aria-label="Search jobs" />
        <Button type="submit">
          <Search className="h-4 w-4" /> Search
        </Button>
      </form>

      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">
          No open jobs found{q ? ` for “${q}”` : ""}. Check back soon or try a different search.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((j) => (
            <JobCard key={j.id} j={j} />
          ))}
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-3">
          {page > 1 ? (
            <Button variant="outline" size="sm" asChild>
              <Link href={hrefFor(page - 1)}>Previous</Link>
            </Button>
          ) : null}
          <span className="text-sm text-muted-foreground">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          {page < pagination.totalPages ? (
            <Button variant="outline" size="sm" asChild>
              <Link href={hrefFor(page + 1)}>Next</Link>
            </Button>
          ) : null}
        </div>
      )}
    </main>
  );
}
