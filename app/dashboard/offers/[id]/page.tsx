"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  Briefcase,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Handshake,
  Loader2,
  MapPin,
  Timer,
  XCircle,
} from "lucide-react";
import { RequireRole } from "@/components/require-role";
import { getErrorMessage } from "@/lib/http";
import {
  acceptOffer,
  declineOffer,
  formatDate,
  formatDateTime,
  formatLocation,
  formatOfferSalary,
  formatPortalStatus,
  getMyOffer,
  isOfferAwaitingResponse,
  type PortalOffer,
} from "@/lib/candidate-portal";
import { ErrorState, Loading, PageHeader, Pill } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

function BackLink() {
  return (
    <Link
      href="/dashboard/offers"
      className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition hover:text-foreground"
    >
      <ArrowLeft className="h-4 w-4" /> Back to offers
    </Link>
  );
}

function Tile({ icon: Icon, label, value }: { icon: typeof Banknote; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2.5 rounded-lg border bg-muted/30 p-3.5">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="break-words text-sm font-medium">{value}</p>
      </div>
    </div>
  );
}

function OfferDetail() {
  const params = useParams<{ id: string }>();
  const id = typeof params?.id === "string" ? params.id : "";

  const [offer, setOffer] = useState<PortalOffer | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [action, setAction] = useState<"accept" | "decline" | null>(null);
  const [declineReason, setDeclineReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setLoadError(null);
    try {
      const data = await getMyOffer(id);
      setOffer(data);
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function confirmAccept() {
    if (!offer || submitting) return;
    setSubmitting(true);
    try {
      const updated = await acceptOffer(offer.id);
      setOffer(updated);
      setAction(null);
      toast.success("Offer accepted — congratulations!");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmDecline() {
    if (!offer || submitting) return;
    if (declineReason.trim().length > 1000) {
      toast.error("Reason must be 1000 characters or fewer.");
      return;
    }
    setSubmitting(true);
    try {
      const updated = await declineOffer(offer.id, declineReason);
      setOffer(updated);
      setAction(null);
      setDeclineReason("");
      toast.success("Offer declined");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <>
        <BackLink />
        <Loading text="Loading offer..." />
      </>
    );
  }

  if (loadError || !offer) {
    return (
      <>
        <BackLink />
        <ErrorState message={loadError ?? "Offer not found."} onRetry={() => void load()} />
      </>
    );
  }

  const pending = isOfferAwaitingResponse(offer);
  const job = offer.job;
  const timelineEvents = offer.events.filter((event) => event.toStatus !== "DRAFT");

  return (
    <>
      <BackLink />
      <PageHeader title={offer.title} desc={`${job.organization.name} · ${job.title}`}>
        <Pill text={formatPortalStatus(offer.status)} />
      </PageHeader>

      {pending ? (
        <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-primary/25 bg-primary/5 p-4 text-sm">
          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p>
            <span className="font-medium">This offer is waiting for your response.</span>{" "}
            <span className="text-muted-foreground">
              It expires {formatDateTime(offer.expiresAt)}. Review the details carefully before you
              accept or decline.
            </span>
          </p>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Offer details</CardTitle>
              <CardDescription>Everything included in this offer.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-xl border bg-primary/5 p-4">
                <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  <Banknote className="h-3.5 w-3.5" /> Compensation
                </p>
                <p className="mt-1 text-2xl font-bold">{formatOfferSalary(offer)}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {formatPortalStatus(offer.employmentType)} position · {offer.currency}
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Tile
                  icon={CalendarDays}
                  label="Start date"
                  value={formatDate(offer.startDate)}
                />
                <Tile
                  icon={Timer}
                  label="Offer expires"
                  value={formatDateTime(offer.expiresAt)}
                />
                <Tile
                  icon={Handshake}
                  label="Offer sent"
                  value={offer.sentAt ? formatDateTime(offer.sentAt) : "—"}
                />
                <Tile
                  icon={Clock}
                  label="Responded"
                  value={offer.respondedAt ? formatDateTime(offer.respondedAt) : "Not yet"}
                />
              </div>

              {offer.benefits?.trim() ? (
                <div className="border-t pt-4">
                  <h3 className="mb-1.5 text-sm font-semibold">Benefits</h3>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                    {offer.benefits}
                  </p>
                </div>
              ) : null}

              {offer.terms?.trim() ? (
                <div className="border-t pt-4">
                  <h3 className="mb-1.5 text-sm font-semibold">Terms &amp; conditions</h3>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                    {offer.terms}
                  </p>
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Offer timeline</CardTitle>
            </CardHeader>
            <CardContent>
              {timelineEvents.length === 0 ? (
                <p className="text-sm text-muted-foreground">No activity recorded yet.</p>
              ) : (
                <ol className="relative space-y-5 border-l pl-5">
                  {timelineEvents.map((event, index) => {
                    const latest = index === timelineEvents.length - 1;
                    return (
                      <li key={`${event.toStatus}-${event.createdAt}-${index}`} className="relative">
                        <span
                          className={`absolute -left-[26px] top-1 h-3 w-3 rounded-full border-2 border-background ${
                            latest ? "bg-primary" : "bg-muted-foreground/40"
                          }`}
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <Pill text={formatPortalStatus(event.toStatus)} />
                          <span className="text-xs text-muted-foreground">
                            {formatDateTime(event.createdAt)}
                          </span>
                        </div>
                        {event.note ? (
                          <p className="mt-1 text-xs text-muted-foreground">{event.note}</p>
                        ) : null}
                      </li>
                    );
                  })}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className={pending ? "border-primary/40" : undefined}>
            <CardHeader>
              <CardTitle className="text-lg">Your response</CardTitle>
              <CardDescription>
                {pending
                  ? "Accepting moves your application to Hired; declining closes it."
                  : "This offer is no longer awaiting a response."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {pending ? (
                action === "accept" ? (
                  <div className="space-y-3 rounded-lg border p-3.5 text-sm">
                    <p className="font-medium">Accept this offer?</p>
                    <p className="text-muted-foreground">
                      Your application will move to Hired and the hiring team will be notified. Your
                      start date is {formatDate(offer.startDate)}.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => void confirmAccept()}
                        disabled={submitting}
                      >
                        {submitting ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                        {submitting ? "Accepting..." : "Confirm acceptance"}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setAction(null)}
                        disabled={submitting}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : action === "decline" ? (
                  <div className="space-y-3 rounded-lg border border-destructive/25 p-3.5 text-sm">
                    <p className="font-medium">Decline this offer?</p>
                    <div className="space-y-1.5">
                      <label htmlFor="decline-reason" className="text-xs font-medium text-muted-foreground">
                        Reason <span className="font-normal">(optional)</span>
                      </label>
                      <Textarea
                        id="decline-reason"
                        value={declineReason}
                        onChange={(e) => setDeclineReason(e.target.value)}
                        maxLength={1000}
                        rows={3}
                        placeholder="Share a quick reason for declining."
                        disabled={submitting}
                      />
                      <p className="text-right text-xs text-muted-foreground">
                        {declineReason.length}/1000
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        onClick={() => void confirmDecline()}
                        disabled={submitting}
                      >
                        {submitting ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5" />
                        )}
                        {submitting ? "Declining..." : "Decline offer"}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setAction(null)}
                        disabled={submitting}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Button
                      type="button"
                      className="w-full"
                      onClick={() => setAction("accept")}
                    >
                      <CheckCircle2 className="h-4 w-4" /> Accept offer
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full"
                      onClick={() => setAction("decline")}
                    >
                      <XCircle className="h-4 w-4" /> Decline offer
                    </Button>
                  </div>
                )
              ) : offer.status === "ACCEPTED" ? (
                <div className="flex items-start gap-2.5 rounded-lg border border-green-500/25 bg-green-500/5 p-3.5 text-sm">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
                  <div>
                    <p className="font-medium">You accepted this offer.</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {offer.respondedAt
                        ? `Responded ${formatDateTime(offer.respondedAt)}. `
                        : ""}
                      Your application has moved to Hired.
                    </p>
                  </div>
                </div>
              ) : offer.status === "DECLINED" ? (
                <div className="flex items-start gap-2.5 rounded-lg border p-3.5 text-sm">
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                  <div>
                    <p className="font-medium">You declined this offer.</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {offer.respondedAt ? `Responded ${formatDateTime(offer.respondedAt)}.` : ""}
                    </p>
                    {offer.declineReason ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Reason: {offer.declineReason}
                      </p>
                    ) : null}
                  </div>
                </div>
              ) : offer.status === "WITHDRAWN" ? (
                <div className="flex items-start gap-2.5 rounded-lg border p-3.5 text-sm">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  <p className="text-muted-foreground">
                    This offer was withdrawn and can no longer be accepted.
                  </p>
                </div>
              ) : (
                <div className="flex items-start gap-2.5 rounded-lg border p-3.5 text-sm">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  <p className="text-muted-foreground">
                    This offer has expired and can no longer be accepted.
                  </p>
                </div>
              )}

              <Button asChild variant="outline" size="sm" className="w-full">
                <Link href={`/dashboard/applications/${offer.applicationId}`}>
                  View my application
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Job details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3.5 text-sm">
              <div className="flex items-start gap-2.5">
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Company</p>
                  <p className="font-medium">{job.organization.name}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Briefcase className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Role</p>
                  <Link href={`/jobs/${job.slug}`} className="font-medium hover:underline">
                    {job.title}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {formatPortalStatus(job.employmentType)} · {formatPortalStatus(job.workplaceType)}{" "}
                    · {formatPortalStatus(job.experienceLevel)}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Location</p>
                  <p className="font-medium">{formatLocation(job.city, job.country)}</p>
                </div>
              </div>
              <Button asChild variant="outline" size="sm" className="w-full">
                <Link href={`/jobs/${job.slug}`}>View job posting</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

export default function Page() {
  return (
    <RequireRole role="candidate">
      <OfferDetail />
    </RequireRole>
  );
}
