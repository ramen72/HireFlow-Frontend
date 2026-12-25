"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  Briefcase,
  Building2,
  CalendarDays,
  Clock,
  Handshake,
  MapPin,
} from "lucide-react";
import { RequireRole } from "@/components/require-role";
import {
  formatDate,
  formatDateTime,
  formatLocation,
  formatOfferSalary,
  formatPortalStatus,
  isOfferAwaitingResponse,
  listMyOffers,
  type PortalOffer,
  type PortalOfferStatus,
  type PortalPagination,
} from "@/lib/candidate-portal";
import { getErrorMessage } from "@/lib/http";
import { Empty, ErrorState, Loading, PageHeader, Pill } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const PAGE_SIZE = 10;

const FILTERS: { value: "" | PortalOfferStatus; label: string }[] = [
  { value: "", label: "All" },
  { value: "SENT", label: "Sent" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "DECLINED", label: "Declined" },
  { value: "WITHDRAWN", label: "Withdrawn" },
  { value: "EXPIRED", label: "Expired" },
];

const EMPTY_PAGINATION: PortalPagination = { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 0 };

function OfferCard({ offer }: { offer: PortalOffer }) {
  const pending = isOfferAwaitingResponse(offer);
  return (
    <Card className={pending ? "border-primary/40 shadow-sm" : undefined}>
      <CardContent className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              href={`/dashboard/offers/${offer.id}`}
              className="text-base font-semibold hover:underline"
            >
              {offer.title}
            </Link>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5" />
                {offer.job.organization.name}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Briefcase className="h-3.5 w-3.5" />
                {offer.job.title}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" />
                {formatLocation(offer.job.city, offer.job.country)}
              </span>
            </p>
          </div>
          <Pill text={formatPortalStatus(offer.status)} />
        </div>

        <div className="mt-4 grid gap-3 rounded-lg border bg-muted/30 p-3.5 text-sm sm:grid-cols-3">
          <div className="flex items-start gap-2">
            <Banknote className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Salary</p>
              <p className="font-medium">{formatOfferSalary(offer)}</p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Start date</p>
              <p className="font-medium">{formatDate(offer.startDate)}</p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">
                {offer.status === "SENT" ? "Respond by" : "Expires"}
              </p>
              <p className="font-medium">{formatDateTime(offer.expiresAt)}</p>
            </div>
          </div>
        </div>

        {pending ? (
          <p className="mt-3 flex items-start gap-1.5 rounded-lg border border-primary/25 bg-primary/5 px-3 py-2 text-xs font-medium text-primary">
            <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Awaiting your response — review the offer and accept or decline by{" "}
            {formatDateTime(offer.expiresAt)}.
          </p>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3 text-xs text-muted-foreground">
          <span>Received {formatDate(offer.sentAt ?? offer.createdAt)}</span>
          <Button asChild size="sm" variant={pending ? "default" : "outline"}>
            <Link href={`/dashboard/offers/${offer.id}`}>
              View offer <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function Offers() {
  const [items, setItems] = useState<PortalOffer[]>([]);
  const [pagination, setPagination] = useState<PortalPagination>(EMPTY_PAGINATION);
  const [status, setStatus] = useState<"" | PortalOfferStatus>("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async (targetPage: number, targetStatus: string) => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await listMyOffers({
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

  function pickStatus(next: "" | PortalOfferStatus) {
    if (next === status) return;
    setStatus(next);
    setPage(1);
  }

  const activeFilterLabel = FILTERS.find((filter) => filter.value === status)?.label ?? "All";

  return (
    <>
      <PageHeader
        title="Offers"
        desc="Review formal offers from hiring teams and accept or decline them."
      />

      <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Filter offers by status">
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
        <Loading text="Loading offers..." />
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={() => void load(page, status)} />
      ) : items.length === 0 ? (
        status ? (
          <Empty text={`No ${activeFilterLabel.toLowerCase()} offers.`} />
        ) : (
          <div className="rounded-xl border border-dashed p-10 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Handshake className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-semibold">No offers yet</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              When a hiring team extends an offer, you&apos;ll be able to review the details and
              accept or decline it here.
            </p>
            <Button asChild variant="outline" className="mt-5">
              <Link href="/dashboard/applications">View my applications</Link>
            </Button>
          </div>
        )
      ) : (
        <>
          <div className="space-y-4">
            {items.map((offer) => (
              <OfferCard key={offer.id} offer={offer} />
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
      <Offers />
    </RequireRole>
  );
}
