"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/http";
import { changeInterviewStatus, type InterviewStatus, type RecruiterInterview } from "@/lib/interviews";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

type TargetStatus = "COMPLETED" | "CANCELLED" | "NO_SHOW";

const ACTION_CONFIG: Record<TargetStatus, {
  label: string;
  confirmLabel: string;
  toast: string;
  destructive?: boolean;
  description: string;
}> = {
  COMPLETED: {
    label: "Mark completed",
    confirmLabel: "Mark interview completed",
    toast: "Interview marked completed",
    description: "Scorecards unlock once the interview is completed.",
  },
  CANCELLED: {
    label: "Cancel interview",
    confirmLabel: "Cancel interview",
    toast: "Interview cancelled",
    destructive: true,
    description: "The candidate and panel will see this interview as cancelled. This cannot be undone.",
  },
  NO_SHOW: {
    label: "Mark no-show",
    confirmLabel: "Mark as no-show",
    toast: "Interview marked as no-show",
    destructive: true,
    description: "Use this when the candidate did not attend the scheduled interview.",
  },
};

const TARGETS: TargetStatus[] = ["COMPLETED", "CANCELLED", "NO_SHOW"];

export function InterviewStatusActions({
  interviewId,
  onChanged,
}: {
  interviewId: string;
  onChanged: (updated: RecruiterInterview) => void;
}) {
  const [target, setTarget] = useState<TargetStatus | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<TargetStatus | null>(null);

  async function confirm() {
    if (!target || busy) return;
    const active = target;
    setBusy(active);
    try {
      const updated = await changeInterviewStatus(interviewId, {
        status: active as InterviewStatus as TargetStatus,
        note: note.trim() || undefined,
      });
      toast.success(ACTION_CONFIG[active].toast);
      setTarget(null);
      setNote("");
      onChanged(updated);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {TARGETS.map((status) => (
          <Button
            key={status}
            type="button"
            size="sm"
            variant={
              target === status
                ? ACTION_CONFIG[status].destructive
                  ? "destructive"
                  : "default"
                : ACTION_CONFIG[status].destructive
                  ? "outline"
                  : "secondary"
            }
            aria-expanded={target === status}
            disabled={busy !== null}
            onClick={() => {
              setTarget((prev) => (prev === status ? null : status));
              setNote("");
            }}
          >
            {ACTION_CONFIG[status].label}
          </Button>
        ))}
      </div>

      {target ? (
        <div className="rounded-lg border bg-muted/30 p-3">
          <p className="text-sm font-medium">{ACTION_CONFIG[target].confirmLabel}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{ACTION_CONFIG[target].description}</p>
          <label className="mt-3 block text-sm">
            <span className="mb-1 block font-medium">Note (optional)</span>
            <Textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Add context for the interview history..."
              maxLength={1000}
              disabled={busy !== null}
            />
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant={ACTION_CONFIG[target].destructive ? "destructive" : "default"}
              onClick={() => void confirm()}
              disabled={busy !== null}
            >
              {busy === target && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Confirm: {ACTION_CONFIG[target].label}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setTarget(null)}
              disabled={busy !== null}
            >
              Keep as scheduled
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
