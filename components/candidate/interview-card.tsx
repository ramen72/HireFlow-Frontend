"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  AlertCircle,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  RotateCcw,
  Send,
  Timer,
  UserRound,
  XCircle,
} from "lucide-react";
import {
  formatDateTime,
  formatPortalStatus,
  isTerminalApplicationStatus,
  requestReschedule,
  respondToInterview,
  type PortalInterview,
} from "@/lib/candidate-portal";
import { getErrorMessage } from "@/lib/http";
import { Pill, selectCls } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const DURATION_OPTIONS = [15, 30, 45, 60, 90, 120];

/** Formats a Date as a local `datetime-local` input value (`YYYY-MM-DDTHH:mm`). */
function toLocalInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function InterviewCard({
  interview,
  onChange,
}: {
  interview: PortalInterview;
  onChange: (updated: PortalInterview) => void;
}) {
  const [respondingTo, setRespondingTo] = useState<"CONFIRMED" | "DECLINED" | null>(null);
  const [responseNote, setResponseNote] = useState("");
  const [responding, setResponding] = useState(false);
  const [allowChangeResponse, setAllowChangeResponse] = useState(false);

  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [proposedAt, setProposedAt] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("");
  const [reason, setReason] = useState("");
  const [requesting, setRequesting] = useState(false);
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);
  const [minProposedAt, setMinProposedAt] = useState("");

  useEffect(() => {
    setMinProposedAt(toLocalInputValue(new Date(Date.now() + 60_000)));
  }, []);

  const appStatus = interview.application?.status;
  const canAct = interview.status === "SCHEDULED" && !isTerminalApplicationStatus(appStatus);
  const pendingReschedule =
    interview.rescheduleRequests.find((request) => request.status === "PENDING") ?? null;
  const showResponseActions =
    canAct && (interview.candidateResponse === "PENDING" || allowChangeResponse);
  const panelNames = interview.panelists.map((panelist) => panelist.user?.name).filter(Boolean);

  async function submitResponse() {
    if (!respondingTo || responding) return;
    setResponding(true);
    try {
      const updated = await respondToInterview(interview.id, respondingTo, responseNote);
      onChange({ ...interview, ...updated });
      setRespondingTo(null);
      setResponseNote("");
      setAllowChangeResponse(false);
      toast.success(respondingTo === "CONFIRMED" ? "Interview confirmed" : "Interview declined");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setResponding(false);
    }
  }

  async function submitReschedule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (requesting) return;
    setRescheduleError(null);
    if (!proposedAt) {
      setRescheduleError("Choose a proposed date and time.");
      return;
    }
    const proposedDate = new Date(proposedAt);
    if (Number.isNaN(proposedDate.getTime()) || proposedDate.getTime() <= Date.now()) {
      setRescheduleError("Pick a time in the future.");
      return;
    }
    if (reason.trim().length > 1000) {
      setRescheduleError("Reason must be 1000 characters or fewer.");
      return;
    }
    setRequesting(true);
    try {
      const created = await requestReschedule(interview.id, {
        proposedAt: proposedDate.toISOString(),
        ...(durationMinutes ? { durationMinutes: Number(durationMinutes) } : {}),
        ...(reason.trim() ? { reason: reason.trim() } : {}),
      });
      onChange({ ...interview, rescheduleRequests: [created, ...interview.rescheduleRequests] });
      setRescheduleOpen(false);
      setProposedAt("");
      setDurationMinutes("");
      setReason("");
      toast.success("Reschedule request sent");
    } catch (error) {
      setRescheduleError(getErrorMessage(error));
    } finally {
      setRequesting(false);
    }
  }

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-semibold">{interview.title}</h3>
            {interview.application?.job ? (
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5" />
                  {interview.application.job.organization.name}
                </span>
                <Link
                  href={`/jobs/${interview.application.job.slug}`}
                  className="hover:text-foreground hover:underline"
                >
                  {interview.application.job.title}
                </Link>
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Pill text={formatPortalStatus(interview.status)} />
            {interview.status === "SCHEDULED" && interview.candidateResponse !== "PENDING" ? (
              <Pill text={formatPortalStatus(interview.candidateResponse)} />
            ) : null}
          </div>
        </div>

        <div className="grid gap-3 rounded-lg border bg-muted/30 p-3.5 text-sm sm:grid-cols-2">
          <div className="flex items-start gap-2">
            <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
            <div>
              <p className="font-medium">{formatDateTime(interview.scheduledAt)}</p>
              <p className="text-xs text-muted-foreground">{interview.timezone}</p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Timer className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
            <div>
              <p className="font-medium">{interview.durationMinutes} minutes</p>
              <p className="text-xs text-muted-foreground">
                {formatPortalStatus(interview.mode)} interview
              </p>
            </div>
          </div>
          {interview.location ? (
            <div className="flex items-start gap-2 sm:col-span-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
              <p className="break-words font-medium">{interview.location}</p>
            </div>
          ) : null}
          {interview.interviewer ? (
            <div className="flex items-start gap-2">
              <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Interviewer</p>
                <p className="font-medium">{interview.interviewer.name}</p>
              </div>
            </div>
          ) : null}
          {panelNames.length > 0 ? (
            <div className="flex items-start gap-2">
              <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Panel</p>
                <p className="font-medium">{panelNames.join(", ")}</p>
              </div>
            </div>
          ) : null}
        </div>

        {interview.status !== "SCHEDULED" ? (
          <p className="text-xs text-muted-foreground">
            Only scheduled interviews can be confirmed, declined or rescheduled.
          </p>
        ) : !canAct ? (
          <p className="text-xs text-muted-foreground">
            This application is no longer active, so responses are closed.
          </p>
        ) : (
          <div className="space-y-3">
            {interview.candidateResponse !== "PENDING" && !allowChangeResponse ? (
              <div
                className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm ${
                  interview.candidateResponse === "CONFIRMED"
                    ? "border-green-500/25 bg-green-500/5"
                    : "border-destructive/25 bg-destructive/5"
                }`}
              >
                <div className="flex items-start gap-2">
                  {interview.candidateResponse === "CONFIRMED" ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                  )}
                  <div>
                    <p className="font-medium">
                      {interview.candidateResponse === "CONFIRMED"
                        ? "You confirmed this interview"
                        : "You declined this interview"}
                      {interview.candidateRespondedAt
                        ? ` on ${formatDateTime(interview.candidateRespondedAt)}`
                        : ""}
                      .
                    </p>
                    {interview.candidateResponseNote ? (
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Your note: {interview.candidateResponseNote}
                      </p>
                    ) : null}
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setRespondingTo(null);
                    setResponseNote("");
                    setAllowChangeResponse(true);
                  }}
                >
                  Change response
                </Button>
              </div>
            ) : null}

            {showResponseActions ? (
              respondingTo ? (
                <div className="space-y-2.5 rounded-lg border p-3.5">
                  <p className="text-sm font-medium">
                    {respondingTo === "CONFIRMED" ? "Confirm attendance" : "Decline this interview"}
                  </p>
                  <label
                    htmlFor={`response-note-${interview.id}`}
                    className="block text-xs font-medium text-muted-foreground"
                  >
                    Note <span className="font-normal">(optional)</span>
                  </label>
                  <Textarea
                    id={`response-note-${interview.id}`}
                    value={responseNote}
                    onChange={(e) => setResponseNote(e.target.value)}
                    maxLength={1000}
                    rows={2}
                    placeholder={
                      respondingTo === "CONFIRMED"
                        ? "Anything the interviewer should know?"
                        : "Let the team know why you can't make it — or request a new time below."
                    }
                    disabled={responding}
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={respondingTo === "DECLINED" ? "destructive" : "default"}
                      onClick={() => void submitResponse()}
                      disabled={responding}
                    >
                      {responding ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : respondingTo === "CONFIRMED" ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5" />
                      )}
                      {responding
                        ? "Sending..."
                        : respondingTo === "CONFIRMED"
                          ? "Confirm attendance"
                          : "Decline interview"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setRespondingTo(null);
                        setResponseNote("");
                      }}
                      disabled={responding}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setRespondingTo("CONFIRMED");
                      setResponseNote("");
                    }}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Confirm
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setRespondingTo("DECLINED");
                      setResponseNote("");
                    }}
                  >
                    <XCircle className="h-3.5 w-3.5" /> Decline
                  </Button>
                </div>
              )
            ) : null}

            {pendingReschedule ? (
              <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/25 bg-amber-500/5 p-3 text-sm">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div>
                  <p className="font-medium">
                    Reschedule requested for {formatDateTime(pendingReschedule.proposedAt)}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {pendingReschedule.durationMinutes
                      ? `${pendingReschedule.durationMinutes} minutes · `
                      : ""}
                    Awaiting the hiring team&apos;s response.
                  </p>
                  {pendingReschedule.reason ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Reason: {pendingReschedule.reason}
                    </p>
                  ) : null}
                </div>
              </div>
            ) : rescheduleOpen ? (
              <form onSubmit={submitReschedule} className="space-y-3 rounded-lg border p-3.5" noValidate>
                <p className="flex items-center gap-1.5 text-sm font-medium">
                  <RotateCcw className="h-4 w-4" /> Request a new time
                </p>
                {rescheduleError ? (
                  <p role="alert" className="flex items-start gap-1.5 text-xs text-destructive">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    {rescheduleError}
                  </p>
                ) : null}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor={`proposed-at-${interview.id}`} className="text-xs font-medium">
                      Proposed date &amp; time
                    </label>
                    <Input
                      id={`proposed-at-${interview.id}`}
                      type="datetime-local"
                      value={proposedAt}
                      min={minProposedAt || undefined}
                      onChange={(e) => setProposedAt(e.target.value)}
                      disabled={requesting}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor={`duration-${interview.id}`} className="text-xs font-medium">
                      Duration <span className="font-normal text-muted-foreground">(optional)</span>
                    </label>
                    <select
                      id={`duration-${interview.id}`}
                      className={`${selectCls} w-full`}
                      value={durationMinutes}
                      onChange={(e) => setDurationMinutes(e.target.value)}
                      disabled={requesting}
                    >
                      <option value="">Keep current</option>
                      {DURATION_OPTIONS.map((minutes) => (
                        <option key={minutes} value={minutes}>
                          {minutes} minutes
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor={`reason-${interview.id}`} className="text-xs font-medium">
                    Reason <span className="font-normal text-muted-foreground">(optional)</span>
                  </label>
                  <Textarea
                    id={`reason-${interview.id}`}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    maxLength={1000}
                    rows={2}
                    placeholder="Share a quick reason for the new time."
                    disabled={requesting}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" size="sm" disabled={requesting}>
                    {requesting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    {requesting ? "Sending..." : "Send request"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setRescheduleOpen(false);
                      setRescheduleError(null);
                    }}
                    disabled={requesting}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setRescheduleOpen(true);
                  setRescheduleError(null);
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" /> Request reschedule
              </Button>
            )}
          </div>
        )}

        {interview.rescheduleRequests.length > 0 ? (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Reschedule history
            </p>
            <ul className="space-y-1.5">
              {interview.rescheduleRequests.map((request) => (
                <li
                  key={request.id}
                  className="flex flex-wrap items-start justify-between gap-2 rounded-lg border px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-medium">
                      {formatDateTime(request.proposedAt)}
                      {request.durationMinutes ? ` · ${request.durationMinutes} min` : ""}
                    </p>
                    {request.reason ? (
                      <p className="mt-0.5 text-muted-foreground">Reason: {request.reason}</p>
                    ) : null}
                    {request.responseNote ? (
                      <p className="mt-0.5 text-muted-foreground">
                        Response: {request.responseNote}
                      </p>
                    ) : null}
                    <p className="mt-0.5 text-muted-foreground">
                      Requested {formatDateTime(request.createdAt)}
                    </p>
                  </div>
                  <Pill text={formatPortalStatus(request.status)} />
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
