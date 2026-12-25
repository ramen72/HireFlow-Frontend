"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Building2,
  FileText,
  Handshake,
  Loader2,
  MapPin,
  XCircle,
} from "lucide-react";
import { RequireRole } from "@/components/require-role";
import { getErrorMessage } from "@/lib/http";
import { formatBytes } from "@/lib/files";
import {
  formatDate,
  formatDateTime,
  formatLocation,
  formatOfferSalary,
  formatPortalStatus,
  getMyApplication,
  isTerminalApplicationStatus,
  withdrawApplication,
  type PortalApplicationDetail,
} from "@/lib/candidate-portal";
import { ErrorState, Loading, PageHeader, Pill } from "@/components/dashboard/ui";
import { ResumeDownloadButton } from "@/components/candidate/resume-download-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

function BackLink() {
  return (
    <Link
      href="/dashboard/applications"
      className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition hover:text-foreground"
    >
      <ArrowLeft className="h-4 w-4" /> Back to applications
    </Link>
  );
}

function ApplicationDetail() {
  const params = useParams<{ id: string }>();
  const id = typeof params?.id === "string" ? params.id : "";

  const [app, setApp] = useState<PortalApplicationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawNote, setWithdrawNote] = useState("");
  const [withdrawing, setWithdrawing] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setLoadError(null);
    try {
      const data = await getMyApplication(id);
      setApp(data);
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function confirmWithdraw() {
    if (!app || withdrawing) return;
    setWithdrawing(true);
    try {
      const updated = await withdrawApplication(app.id, withdrawNote);
      setApp(updated);
      setWithdrawOpen(false);
      setWithdrawNote("");
      toast.success("Application withdrawn");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setWithdrawing(false);
    }
  }

  if (loading) {
    return (
      <>
        <BackLink />
        <Loading text="Loading application..." />
      </>
    );
  }

  if (loadError || !app) {
    return (
      <>
        <BackLink />
        <ErrorState message={loadError ?? "Application not found."} onRetry={() => void load()} />
      </>
    );
  }

  const canWithdraw = !isTerminalApplicationStatus(app.status);

  return (
    <>
      <BackLink />
      <PageHeader
        title={app.job.title}
        desc={`${app.job.organization.name} · ${formatLocation(app.job.city, app.job.country)}`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Pill text={formatPortalStatus(app.status)} />
          {canWithdraw && !withdrawOpen ? (
            <Button type="button" variant="outline" size="sm" onClick={() => setWithdrawOpen(true)}>
              <XCircle className="h-3.5 w-3.5" /> Withdraw
            </Button>
          ) : null}
        </div>
      </PageHeader>

      {withdrawOpen ? (
        <Card className="mb-6 border-destructive/30">
          <CardContent className="space-y-3 p-5">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
              <div>
                <p className="font-medium">Withdraw this application?</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  This moves your application to Withdrawn
                  {app.status === "OFFER" ? " and withdraws any active offer" : ""}. You can&apos;t
                  undo this from the portal.
                </p>
              </div>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="withdraw-note" className="text-sm font-medium">
                Note <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <Textarea
                id="withdraw-note"
                value={withdrawNote}
                onChange={(e) => setWithdrawNote(e.target.value)}
                maxLength={1000}
                rows={3}
                placeholder="Let the hiring team know why you're withdrawing..."
                disabled={withdrawing}
              />
              <p className="text-right text-xs text-muted-foreground">{withdrawNote.length}/1000</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="destructive"
                onClick={() => void confirmWithdraw()}
                disabled={withdrawing}
              >
                {withdrawing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <XCircle className="h-4 w-4" />
                )}
                {withdrawing ? "Withdrawing..." : "Confirm withdrawal"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setWithdrawOpen(false);
                  setWithdrawNote("");
                }}
                disabled={withdrawing}
              >
                Keep application
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Application timeline</CardTitle>
              <CardDescription>Applied {formatDateTime(app.createdAt)}</CardDescription>
            </CardHeader>
            <CardContent>
              {app.statusHistory.length === 0 ? (
                <p className="text-sm text-muted-foreground">No status updates yet.</p>
              ) : (
                <ol className="relative space-y-5 border-l pl-5">
                  {app.statusHistory.map((entry, index) => {
                    const latest = index === app.statusHistory.length - 1;
                    return (
                      <li key={entry.id} className="relative">
                        <span
                          className={`absolute -left-[26px] top-1 h-3 w-3 rounded-full border-2 border-background ${
                            latest ? "bg-primary" : "bg-muted-foreground/40"
                          }`}
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <Pill text={formatPortalStatus(entry.toStatus)} />
                          <span className="text-xs text-muted-foreground">
                            {formatDateTime(entry.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {entry.fromStatus
                            ? `${formatPortalStatus(entry.fromStatus)} → ${formatPortalStatus(entry.toStatus)}`
                            : "Application submitted"}
                        </p>
                      </li>
                    );
                  })}
                </ol>
              )}
            </CardContent>
          </Card>

          {app.coverLetter?.trim() ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Cover letter</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                  {app.coverLetter}
                </p>
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Attached resume</CardTitle>
              <CardDescription>The resume shared with this hiring team.</CardDescription>
            </CardHeader>
            <CardContent>
              {app.resume ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{app.resume.originalName}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatBytes(app.resume.sizeBytes)} · Uploaded {formatDate(app.resume.createdAt)}
                      </p>
                    </div>
                  </div>
                  <ResumeDownloadButton profileId={app.resume.candidateId} resume={app.resume} />
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No resume was attached to this application.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Job details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3.5 text-sm">
              <div className="flex items-start gap-2.5">
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Company</p>
                  <p className="font-medium">{app.job.organization.name}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Location</p>
                  <p className="font-medium">{formatLocation(app.job.city, app.job.country)}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Briefcase className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Role</p>
                  <p className="font-medium">
                    {formatPortalStatus(app.job.employmentType)} ·{" "}
                    {formatPortalStatus(app.job.workplaceType)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatPortalStatus(app.job.experienceLevel)} level
                  </p>
                </div>
              </div>
              <Button asChild variant="outline" size="sm" className="w-full">
                <Link href={`/jobs/${app.job.slug}`}>View job posting</Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Interviews</CardTitle>
            </CardHeader>
            <CardContent>
              {app.interviews.length === 0 ? (
                <p className="text-sm text-muted-foreground">No interviews scheduled yet.</p>
              ) : (
                <ul className="space-y-2.5">
                  {app.interviews.map((interview) => (
                    <li key={interview.id} className="rounded-lg border p-3">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium">{interview.title}</p>
                        <Pill text={formatPortalStatus(interview.status)} />
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {formatDateTime(interview.scheduledAt)} · {interview.durationMinutes} min ·{" "}
                        {formatPortalStatus(interview.mode)}
                      </p>
                      {interview.status === "SCHEDULED" ? (
                        <p className="mt-1 text-xs text-muted-foreground">
                          Your response:{" "}
                          <span className="font-medium text-foreground">
                            {formatPortalStatus(interview.candidateResponse)}
                          </span>
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
              {app.interviews.length > 0 ? (
                <Button asChild variant="outline" size="sm" className="mt-3 w-full">
                  <Link href="/dashboard/interviews">Manage interviews</Link>
                </Button>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Offers</CardTitle>
            </CardHeader>
            <CardContent>
              {app.offers.length === 0 ? (
                <p className="text-sm text-muted-foreground">No offers yet.</p>
              ) : (
                <ul className="space-y-2.5">
                  {app.offers.map((offer) => (
                    <li key={offer.id} className="rounded-lg border p-3">
                      <div className="flex items-start justify-between gap-2">
                        <p className="flex items-center gap-1.5 text-sm font-medium">
                          <Handshake className="h-3.5 w-3.5 text-muted-foreground" />
                          {offer.title}
                        </p>
                        <Pill text={formatPortalStatus(offer.status)} />
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {formatOfferSalary(offer)} · Starts {formatDate(offer.startDate)}
                      </p>
                      <Button asChild variant="outline" size="sm" className="mt-2 w-full">
                        <Link href={`/dashboard/offers/${offer.id}`}>View offer</Link>
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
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
      <ApplicationDetail />
    </RequireRole>
  );
}
