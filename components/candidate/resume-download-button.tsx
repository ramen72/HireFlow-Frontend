"use client";

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { downloadResume, type PortalResume } from "@/lib/candidate-portal";
import { saveBlob } from "@/lib/files";
import { getErrorMessage } from "@/lib/http";
import { Button } from "@/components/ui/button";

export function ResumeDownloadButton({
  profileId,
  resume,
  size = "sm",
  variant = "outline",
  label = "Download",
  className,
}: {
  profileId: string;
  resume: Pick<PortalResume, "id" | "originalName">;
  size?: "default" | "sm" | "lg" | "icon";
  variant?: "default" | "outline" | "ghost" | "secondary";
  label?: string;
  className?: string;
}) {
  const [busy, setBusy] = useState(false);

  async function handleDownload() {
    if (busy) return;
    setBusy(true);
    try {
      const { blob, filename } = await downloadResume(profileId, resume.id);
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
