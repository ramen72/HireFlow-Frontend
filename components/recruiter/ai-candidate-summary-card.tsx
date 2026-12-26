"use client";

/**
 * Candidate summary card for the applicant detail page, shown after the AI
 * score card. The summary is generated on demand (POST
 * /applications/:id/ai-candidate-summary) — the backend derives it from
 * the candidate profile and the job's skills and does not persist it, so
 * nothing loads until the recruiter asks, and "Regenerate" simply asks
 * again. The result is labelled AI-generated or rule-based via `source`.
 */

import { useState } from "react";
import { Loader2, RefreshCw, Sparkles } from "lucide-react";
import { getErrorMessage } from "@/lib/http";
import { generateCandidateSummary, type AiCandidateSummary } from "@/lib/ai-features";
import { ErrorState } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AiBulletList, AiSkillChips, AiSourceBadge } from "./ai-feature-ui";

export function AiCandidateSummaryCard({
  applicationId,
  className,
}: {
  applicationId: string;
  className?: string;
}) {
  const [summary, setSummary] = useState<AiCandidateSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    setLoading(true);
    setError(null);
    try {
      setSummary(await generateCandidateSummary(applicationId));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
              Candidate summary
            </CardTitle>
            <CardDescription>
              A short brief from the candidate profile matched against this job&apos;s skills.
            </CardDescription>
          </div>
          {summary ? <AiSourceBadge source={summary.source} /> : null}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {error ? (
          <ErrorState message={`Candidate summary unavailable: ${error}`} onRetry={() => void generate()} />
        ) : null}

        {!summary && !error ? (
          <div className="flex flex-col items-start gap-3">
            <p className="text-sm text-muted-foreground">
              No summary generated yet. Generate one to see key strengths, watch points and how
              the profile skills line up with the role.
            </p>
            <Button
              type="button"
              size="sm"
              className="w-full sm:w-auto"
              disabled={loading}
              onClick={() => void generate()}
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
              ) : (
                <Sparkles className="h-3.5 w-3.5" aria-hidden />
              )}
              {loading ? "Generating..." : "Generate summary"}
            </Button>
          </div>
        ) : null}

        {summary ? (
          <>
            <p className="whitespace-pre-line break-words text-sm leading-relaxed">
              {summary.summary || "No summary text was returned for this candidate."}
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <AiBulletList
                label="Key strengths"
                values={summary.keyStrengths}
                emptyText="No strengths identified from the profile."
              />
              <AiBulletList
                label="Watch points"
                values={summary.watchPoints}
                emptyText="No watch points identified."
              />
              <AiSkillChips
                label="Matched skills"
                values={summary.matchedSkills}
                tone="matched"
                emptyText="No required skills matched."
              />
              <AiSkillChips
                label="Missing skills"
                values={summary.missingSkills}
                tone="missing"
                emptyText="No required skills missing."
              />
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="w-full sm:w-auto"
              disabled={loading}
              onClick={() => void generate()}
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" aria-hidden />
              )}
              {loading ? "Regenerating..." : "Regenerate"}
            </Button>
          </>
        ) : null}
      </CardContent>
    </Card>
  );
}
