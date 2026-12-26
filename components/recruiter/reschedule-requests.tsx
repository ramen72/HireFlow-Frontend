"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/http";
import { formatDateTime } from "@/lib/candidate-portal";
import {
  formatInterviewDateTime,
  respondRescheduleRequest,
  timezoneLabel,
  type RescheduleRequest,
} from "@/lib/interviews";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Pill } from "@/components/dashboard/ui";

function requestStatusText(status: RescheduleRequest["status"]): string {
  if (status === "APPROVED") return "Approved";
  if (status === "REJECTED") return "Declined";
  return "Pending";
}

export function RescheduleRequests({
  interviewId,
  requests,
  timezone,
  canManage,
  onChanged,
}: {
  interviewId: string;
  requests: RescheduleRequest[];
  timezone: string;
  canManage: boolean;
  onChanged: () => void | Promise<void>;
}) {
  const [active, setActive] = useState<{ requestId: string; decision: "APPROVED" | "REJECTED" } | null>(null);
  const [note, setNote] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const ordered = [...requests].sort((a, b) => {
    if (a.status === "PENDING" && b.status !== "PENDING") return -1;
    if (a.status !== "PENDING" && b.status === "PENDING") return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  async function respond(requestId: string, decision: "APPROVED" | "REJECTED") {
    if (busyId) return;
    setBusyId(requestId);
    try {
      await respondRescheduleRequest(interviewId, requestId, {
        status: decision,
        responseNote: note.trim() || undefined,
      });
      toast.success(decision === "APPROVED" ? "Reschedule approved" : "Reschedule declined");
      setActive(null);
      setNote("");
      await onChanged();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  }

  if (ordered.length === 0) {
    return <p className="text-sm text-muted-foreground">No reschedule requests for this interview.</p>;
  }

  return (
    <ul className="space-y-3">
      {ordered.map((request) => {
        const pending = request.status === "PENDING";
        const expanded = active?.requestId === request.id;
        const busy = busyId === request.id;
        return (
          <li
            key={request.id}
            className={`rounded-lg border p-3 ${pending ? "border-amber-500/40 bg-amber-500/5" : ""}`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-medium">
                  Proposed new time: {formatInterviewDateTime(request.proposedAt, timezone)}{" "}
                  <span className="font-normal text-muted-foreground">({timezoneLabel(timezone)})</span>
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Requested {formatDateTime(request.createdAt)}
                  {request.requestedBy?.name ? ` by ${request.requestedBy.name}` : ""}
                  {request.durationMinutes ? ` · ${request.durationMinutes} min` : ""}
                </p>
              </div>
              <Pill text={requestStatusText(request.status)} />
            </div>

            {request.reason?.trim() ? (
              <p className="mt-2 text-sm">
                <span className="text-muted-foreground">Reason: </span>
                {request.reason}
              </p>
            ) : null}

            {!pending ? (
              <p className="mt-2 text-xs text-muted-foreground">
                {request.status === "APPROVED" ? "Approved" : "Declined"}
                {request.respondedBy?.name ? ` by ${request.respondedBy.name}` : ""}
                {request.respondedAt ? ` · ${formatDateTime(request.respondedAt)}` : ""}
                {request.responseNote?.trim() ? ` — ${request.responseNote}` : ""}
              </p>
            ) : canManage ? (
              <>
                {!expanded ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        setActive({ requestId: request.id, decision: "APPROVED" });
                        setNote("");
                      }}
                    >
                      Approve
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setActive({ requestId: request.id, decision: "REJECTED" });
                        setNote("");
                      }}
                    >
                      Decline
                    </Button>
                  </div>
                ) : (
                  <div className="mt-3 rounded-md border bg-background p-3">
                    <p className="text-sm font-medium">
                      {active?.decision === "APPROVED"
                        ? "Approve and move the interview to the proposed time?"
                        : "Decline this reschedule request?"}
                    </p>
                    <label className="mt-2 block text-sm">
                      <span className="mb-1 block font-medium">Response note (optional)</span>
                      <Textarea
                        value={note}
                        onChange={(event) => setNote(event.target.value)}
                        placeholder={
                          active?.decision === "APPROVED"
                            ? "Anything the candidate should know about the new time..."
                            : "Let the candidate know why the current time still works..."
                        }
                        maxLength={1000}
                        disabled={busy}
                      />
                    </label>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant={active?.decision === "REJECTED" ? "destructive" : "default"}
                        onClick={() => active && void respond(request.id, active.decision)}
                        disabled={busy}
                      >
                        {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        {active?.decision === "APPROVED" ? "Confirm approval" : "Confirm decline"}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setActive(null);
                          setNote("");
                        }}
                        disabled={busy}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">
                A hiring team manager needs to approve or decline this request.
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
