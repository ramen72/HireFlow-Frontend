"use client";

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { downloadCandidateResume, type RecruiterResume } from "@/lib/recruiter";
import { saveBlob } from "@/lib/files";
import { getErrorMessage } from "@/lib/http";
import { Button } from "@/components/ui/button";

export function RecruiterResumeButton({
  candidateId,
  resume,
  label = "Resume",
  size = "sm",
  variant = "outline",
  className,
}: {
  candidateId: string;
  resume: Pick<RecruiterResume, "id" | "originalName">;
  label?: string;
  size?: "default" | "sm" | "lg" | "icon";
  variant?: "default" | "outline" | "ghost" | "secondary";
  className?: string;
}) {
  const [busy, setBusy] = useState(false);

  async function handleDownload() {
    if (busy) return;
    setBusy(true);
    try {
      const { blob, filename } = await downloadCandidateResume(candidateId, resume.id);
      saveBlob(blob, filename || resume.originalName || "resume");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button
      type="button"
      size={size}
      variant={variant}
      className={className}
      onClick={() => void handleDownload()}
      disabled={busy}
    >
      {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
      {label}
    </Button>
  );
}
