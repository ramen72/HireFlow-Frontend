"use client";

/**
 * Shared building blocks for the AI feature cards (candidate summary,
 * interview kit, pipeline insights): the source label (AI-generated vs
 * rule-based), labelled bullet lists and skill chips. Labels stay neutral
 * — no model or vendor names are shown to recruiters.
 */

import { Check, Sparkles, X } from "lucide-react";
import { aiFeatureSourceLabel, type AiFeatureSource } from "@/lib/ai-features";

export function AiSourceBadge({ source }: { source: AiFeatureSource }) {
  const isAi = source === "gemini";
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
        isAi
          ? "bg-purple-500/10 text-purple-600 dark:text-purple-400"
          : "bg-muted text-muted-foreground"
      }`}
    >
      <Sparkles className="h-3 w-3" aria-hidden />
      {aiFeatureSourceLabel(source)}
    </span>
  );
}

export function AiBulletList({
  label,
  values,
  emptyText,
}: {
  label: string;
  values: string[];
  emptyText: string;
}) {
  return (
    <div className="min-w-0">
      <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      {values.length === 0 ? (
        <p className="text-sm text-muted-foreground">{emptyText}</p>
      ) : (
        <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed">
          {values.map((value) => (
            <li key={value} className="break-words">
              {value}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function AiSkillChips({
  label,
  values,
  tone,
  emptyText,
}: {
  label: string;
  values: string[];
  tone: "matched" | "missing";
  emptyText: string;
}) {
  const Icon = tone === "matched" ? Check : X;
  const chipClass =
    tone === "matched"
      ? "bg-green-500/10 text-green-700 dark:text-green-400"
      : "bg-red-500/10 text-red-700 dark:text-red-400";
  return (
    <div className="min-w-0">
      <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      {values.length === 0 ? (
        <p className="text-sm text-muted-foreground">{emptyText}</p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {values.map((value) => (
            <span
              key={value}
              className={`inline-flex max-w-full items-center gap-1 break-words rounded-full px-2.5 py-0.5 text-left text-xs font-medium ${chipClass}`}
            >
              <Icon className="h-3 w-3 shrink-0" aria-hidden />
              {value}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
