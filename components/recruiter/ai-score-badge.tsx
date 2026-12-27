"use client";

/**
 * Compact AI match badge for applicant lists/cards.
 *
 * Pass the full `AiScore` from `@/lib/ai-shortlist` (preferred — the
 * recommendation label is shown next to the number) or a bare 0–100
 * overall score. `null`/`undefined` means the application has not been
 * scored or there was not enough data to score it, so an explicit
 * "Insufficient data" badge is shown instead of a made-up number.
 */

import { CircleHelp, Sparkles } from "lucide-react";
import { aiRecommendationLabel, type AiScore } from "@/lib/ai-shortlist";
import { cn } from "@/lib/utils";

export type AiScoreBadgeProps = {
  score?: AiScore | number | null;
  /** Show the recommendation label ("Strong match", …) when available. Default true. */
  showRecommendation?: boolean;
  className?: string;
};

function overallOf(score: AiScore | number | null | undefined): number | null {
  const value = typeof score === "number" ? score : score?.overallScore;
  if (value == null || !Number.isFinite(value)) return null;
  return Math.min(100, Math.max(0, Math.round(value)));
}

/** Same soft-tone palette as `Pill` in components/dashboard/ui. */
function toneFor(value: number): string {
  if (value >= 80) return "bg-green-500/10 text-green-600 dark:text-green-400";
  if (value >= 60) return "bg-blue-500/10 text-blue-600 dark:text-blue-400";
  if (value >= 40) return "bg-amber-500/10 text-amber-600 dark:text-amber-400";
  return "bg-red-500/10 text-red-600 dark:text-red-400";
}

export function AiScoreBadge({ score, showRecommendation = true, className }: AiScoreBadgeProps) {
  const overall = overallOf(score);

  if (overall === null) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground",
          className
        )}
        title="Not enough candidate or job data to produce an AI score yet"
      >
        <CircleHelp className="h-3.5 w-3.5" aria-hidden />
        AI · Insufficient data
      </span>
    );
  }

  const recommendation =
    showRecommendation && typeof score === "object" && score !== null
      ? aiRecommendationLabel(score.recommendation)
      : null;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
        toneFor(overall),
        className
      )}
      title={
        recommendation && recommendation !== "—"
          ? `AI match score ${overall} of 100 — ${recommendation}`
          : `AI match score ${overall} of 100`
      }
    >
      <Sparkles className="h-3.5 w-3.5" aria-hidden />
      AI {overall}
      {recommendation && recommendation !== "—" ? (
        <span className="font-medium">· {recommendation}</span>
      ) : null}
    </span>
  );
}
