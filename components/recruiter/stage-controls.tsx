"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/http";
import {
  APPLICATION_STATUS_LABEL,
  NEXT_STAGES,
  REJECTION_REASONS,
  changeApplicationStage,
  type ApplicationStatus,
  type RecruiterApplication,
} from "@/lib/recruiter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { selectCls } from "@/components/dashboard/ui";

export function StageControls({
  applicationId,
  currentStatus,
  onChanged,
}: {
  applicationId: string;
  currentStatus: ApplicationStatus;
  onChanged: (updated: RecruiterApplication) => void;
}) {
  const [target, setTarget] = useState<ApplicationStatus | null>(null);
  const [note, setNote] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [rejectionNote, setRejectionNote] = useState("");
  const [busy, setBusy] = useState(false);

  const next = NEXT_STAGES[currentStatus] ?? [];
  if (next.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">
        No further stage changes for a {APPLICATION_STATUS_LABEL[currentStatus].toLowerCase()} application.
      </p>
    );
  }

  async function confirm() {
    if (!target || busy) return;
    setBusy(true);
    try {
      const updated = await changeApplicationStage(applicationId, {
        status: target,
        note: note.trim() || undefined,
        rejectionReason: target === "REJECTED" && rejectionReason ? rejectionReason : undefined,
        rejectionNote: target === "REJECTED" ? rejectionNote.trim() || undefined : undefined,
      });
      toast.success(`Moved to ${APPLICATION_STATUS_LABEL[target]}`);
      setTarget(null);
      setNote("");
      setRejectionReason("");
      setRejectionNote("");
      onChanged(updated);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  const terminalChoice = target === "REJECTED" || target === "WITHDRAWN";

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Move to</span>
        {next.map((stage) => (
          <Button
            key={stage}
            type="button"
            size="sm"
            variant={target === stage ? "default" : terminalChoice ? "outline" : "secondary"}
            aria-expanded={target === stage}
            disabled={busy}
            onClick={() => {
              setTarget((prev) => (prev === stage ? null : stage));
              setNote("");
              setRejectionReason("");
              setRejectionNote("");
            }}
          >
            {APPLICATION_STATUS_LABEL[stage]}
          </Button>
        ))}
      </div>

      {target && (
        <div className="rounded-lg border bg-muted/30 p-3">
          <p className="text-sm font-medium">Move to {APPLICATION_STATUS_LABEL[target]}</p>
          {target === "REJECTED" && (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-sm">
                <span className="mb-1 block font-medium">Reason</span>
                <select
                  className={selectCls + " w-full"}
                  value={rejectionReason}
                  onChange={(event) => setRejectionReason(event.target.value)}
                  disabled={busy}
                >
                  <option value="">Select a reason (optional)</option>
                  {REJECTION_REASONS.map((reason) => (
                    <option key={reason.value} value={reason.value}>
                      {reason.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm">
                <span className="mb-1 block font-medium">Rejection note</span>
                <Input
                  value={rejectionNote}
                  onChange={(event) => setRejectionNote(event.target.value)}
                  placeholder="Internal detail (optional)"
                  maxLength={1000}
                  disabled={busy}
                />
              </label>
            </div>
          )}
          <label className="mt-3 block text-sm">
            <span className="mb-1 block font-medium">Stage note (optional)</span>
            <Textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Add context for the hiring team..."
              maxLength={1000}
              disabled={busy}
            />
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant={terminalChoice ? "destructive" : "default"}
              onClick={() => void confirm()}
              disabled={busy}
            >
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Confirm move to {APPLICATION_STATUS_LABEL[target]}
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setTarget(null)} disabled={busy}>
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
