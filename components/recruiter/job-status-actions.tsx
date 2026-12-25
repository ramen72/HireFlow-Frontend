"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/http";
import { deleteJob, jobAction, type JobAction, type JobStatus, type RecruiterJob } from "@/lib/recruiter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type ActionKind = JobAction | "delete";

type ActionDef = {
  label: string;
  confirmLabel: string;
  description: string;
  variant: "default" | "outline" | "destructive";
  destructive?: boolean;
  reason?: boolean;
  done: string;
};

const ACTIONS: Record<ActionKind, ActionDef> = {
  publish: {
    label: "Publish",
    confirmLabel: "Publish job",
    description: "Publishing makes this job visible on the public job board and starts accepting applications.",
    variant: "default",
    done: "published",
  },
  pause: {
    label: "Pause",
    confirmLabel: "Pause job",
    description: "Pausing hides this job from candidates while keeping its details and applicants intact.",
    variant: "outline",
    reason: true,
    done: "paused",
  },
  unpublish: {
    label: "Unpublish",
    confirmLabel: "Move to draft",
    description: "Moving to draft removes the public listing. You can publish it again at any time.",
    variant: "outline",
    reason: true,
    done: "moved to draft",
  },
  close: {
    label: "Close",
    confirmLabel: "Close job",
    description: "Closing stops accepting applications. Closed jobs can no longer be edited, only archived.",
    variant: "outline",
    destructive: true,
    reason: true,
    done: "closed",
  },
  archive: {
    label: "Archive",
    confirmLabel: "Archive job",
    description: "Archiving moves the job out of active work. Archived jobs are read-only.",
    variant: "outline",
    destructive: true,
    reason: true,
    done: "archived",
  },
  delete: {
    label: "Delete",
    confirmLabel: "Delete job",
    description: "Deleting removes the job from every organization list and from the public job board.",
    variant: "destructive",
    destructive: true,
    done: "deleted",
  },
};

function availableActions(status: JobStatus, canAdminister: boolean): ActionKind[] {
  switch (status) {
    case "DRAFT":
      return canAdminister ? ["publish", "archive", "delete"] : ["publish"];
    case "PUBLISHED":
      return canAdminister ? ["pause", "unpublish", "close", "archive"] : ["pause", "unpublish"];
    case "PAUSED":
      return canAdminister ? ["publish", "unpublish", "close", "archive"] : ["publish", "unpublish"];
    case "EXPIRED":
      return canAdminister ? ["unpublish", "close", "archive"] : ["unpublish"];
    case "CLOSED":
      return canAdminister ? ["archive", "delete"] : [];
    case "ARCHIVED":
      return canAdminister ? ["delete"] : [];
    default:
      return [];
  }
}

export function JobStatusActions({
  job,
  canManage,
  canAdminister,
  onUpdated,
  onDeleted,
}: {
  job: RecruiterJob;
  canManage: boolean;
  canAdminister: boolean;
  onUpdated: (job: RecruiterJob) => void;
  onDeleted?: (id: string) => void;
}) {
  const [pending, setPending] = useState<ActionKind | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  if (!canManage) return null;
  const actions = availableActions(job.status, canAdminister);
  if (actions.length === 0) {
    return <p className="text-xs text-muted-foreground">No lifecycle actions are available for this job.</p>;
  }
  const current = pending ? ACTIONS[pending] : null;

  async function confirm() {
    if (!pending || busy) return;
    const def = ACTIONS[pending];
    setBusy(true);
    try {
      if (pending === "delete") {
        await deleteJob(job.id);
        toast.success(`Job ${def.done}`);
        setPending(null);
        setReason("");
        onDeleted?.(job.id);
      } else {
        const updated = await jobAction(job.id, pending, reason.trim() ? { reason } : {});
        toast.success(`Job ${def.done}`);
        setPending(null);
        setReason("");
        onUpdated(updated);
      }
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  function choose(kind: ActionKind) {
    if (busy) return;
    setPending((prev) => (prev === kind ? null : kind));
    setReason("");
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {actions.map((kind) => {
          const def = ACTIONS[kind];
          const active = pending === kind;
          return (
            <Button
              key={kind}
              type="button"
              size="sm"
              variant={active ? "default" : def.variant}
              aria-expanded={active}
              onClick={() => choose(kind)}
              disabled={busy}
            >
              {def.label}
            </Button>
          );
        })}
      </div>
      {pending && current && (
        <div className="rounded-lg border bg-muted/30 p-3 text-sm">
          <p className="font-medium">{current.confirmLabel}</p>
          <p className="mt-0.5 text-muted-foreground">{current.description}</p>
          {current.reason && (
            <Input
              className="mt-3 bg-background"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Reason (optional)"
              maxLength={500}
              disabled={busy}
              aria-label="Reason (optional)"
            />
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant={current.destructive ? "destructive" : "default"}
              onClick={() => void confirm()}
              disabled={busy}
            >
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />} {current.confirmLabel}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                setPending(null);
                setReason("");
              }}
              disabled={busy}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
