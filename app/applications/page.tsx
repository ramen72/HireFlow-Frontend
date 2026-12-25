"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RequireRole } from "@/components/require-role";
import { listMyApplications, type PortalApplicationListItem } from "@/lib/candidate-portal";
import { getErrorMessage } from "@/lib/http";
import { ErrorState, Loading } from "@/components/dashboard/ui";
import { ApplicationCard } from "@/components/candidate/application-card";
import { Button } from "@/components/ui/button";

function MyApplications() {
  const [items, setItems] = useState<PortalApplicationListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await listMyApplications({ page: 1, limit: 50 });
      setItems(data.items);
      setTotal(data.pagination.total);
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">My Applications</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track the status of every role you&apos;ve applied to.
          </p>
        </div>
        <Button asChild>
          <Link href="/jobs">Browse jobs</Link>
        </Button>
      </div>

      {loading ? (
        <Loading text="Loading your applications..." />
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={() => void load()} />
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center">
          <h2 className="text-lg font-semibold">No applications yet</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Find a role that fits and apply in a couple of clicks.
          </p>
          <Button asChild className="mt-5">
            <Link href="/jobs">Browse open jobs</Link>
          </Button>
        </div>
      ) : (
        <>
          <div className="space-y-4">
            {items.map((application) => (
              <ApplicationCard key={application.id} application={application} />
            ))}
          </div>
          {total > items.length ? (
            <p className="mt-5 text-center text-sm text-muted-foreground">
              Showing {items.length} of {total}. Open your{" "}
              <Link href="/dashboard/applications" className="underline underline-offset-2">
                dashboard
              </Link>{" "}
              to see the rest.
            </p>
          ) : null}
        </>
      )}
    </main>
  );
}

export default function Applications() {
  return (
    <RequireRole role="candidate">
      <MyApplications />
    </RequireRole>
  );
}
