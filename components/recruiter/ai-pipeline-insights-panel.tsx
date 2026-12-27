"use client";

/**
 * Pipeline insights panel for the job page AI tab, above the shortlist
 * board. Loads GET /jobs/:id/ai-shortlist/insights on mount (pure
 * server-side computation, always labelled rule-based): stage counts with
 * average time in stage, the bottleneck stage, AI score distribution and
 * the most commonly missing skills.
 */

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, BarChart3, Loader2, RefreshCw } from "lucide-react";
import { getErrorMessage } from "@/lib/http";
import { getPipelineInsights, type AiPipelineInsights } from "@/lib/ai-features";
import { applicationStatusLabel } from "@/lib/recruiter";
import { ErrorState, Loading } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AiSourceBadge } from "./ai-feature-ui";

function BarRow({
  label,
  value,
  max,
  detail,
}: {
  label: string;
  value: number;
  max: number;
  detail: string;
}) {
  const width = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div>
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-sm">
        <span className="min-w-0 break-words font-medium">{label}</span>
        <span className="shrink-0 text-muted-foreground">{detail}</span>
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
      >
        <div className="h-full rounded-full bg-primary" style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border bg-muted/20 p-3">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 break-words text-lg font-semibold">{value}</p>
    </div>
  );
}

export function AiPipelineInsightsPanel({
  jobId,
  className,
}: {
  jobId: string;
  className?: string;
}) {
  const [insights, setInsights] = useState<AiPipelineInsights | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setInsights(await getPipelineInsights(jobId));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    void load();
  }, [load]);

  const distribution = insights?.scoreDistribution;
  const maxStageCount = Math.max(0, ...(insights?.stages.map((stage) => stage.count) ?? []));
  const maxBucketCount = Math.max(0, ...(distribution?.buckets.map((bucket) => bucket.count) ?? []));

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
              Pipeline insights
            </CardTitle>
            <CardDescription>
              Where applicants sit, how long they have waited, and how AI scores are distributed.
            </CardDescription>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {insights ? <AiSourceBadge source={insights.source} /> : null}
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={loading}
              onClick={() => void load()}
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" aria-hidden />
              )}
              Refresh
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        {loading && !insights ? (
          <Loading text="Loading pipeline insights..." />
        ) : error ? (
          <ErrorState message={`Pipeline insights unavailable: ${error}`} onRetry={() => void load()} />
        ) : !insights || insights.totalApplications === 0 ? (
          <p className="text-sm text-muted-foreground">
            No applications for this job yet, so there are no pipeline insights to show.
          </p>
        ) : (
          <>
            {insights.summary ? (
              <p className="break-words text-sm leading-relaxed">{insights.summary}</p>
            ) : null}

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatBox label="Applications" value={String(insights.totalApplications)} />
              <StatBox
                label="Average AI score"
                value={distribution?.avgScore != null ? String(distribution.avgScore) : "—"}
              />
              <StatBox label="Scored" value={String(distribution?.scored ?? 0)} />
              <StatBox
                label="Not scored"
                value={String((distribution?.unscored ?? 0) + (distribution?.insufficientData ?? 0))}
              />
            </div>

            {insights.bottleneck ? (
              <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden />
                <p className="min-w-0 break-words">
                  <span className="font-medium">Slowest stage:</span>{" "}
                  {applicationStatusLabel(insights.bottleneck.stage)} —{" "}
                  {insights.bottleneck.count} applications waiting an average of{" "}
                  {insights.bottleneck.avgCurrentAgeDays} days in stage.
                </p>
              </div>
            ) : null}

            <div className="grid gap-6 md:grid-cols-2">
              <div className="min-w-0 space-y-3">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Applications by stage
                </p>
                {insights.stages.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No stage data yet.</p>
                ) : (
                  insights.stages.map((stage) => (
                    <BarRow
                      key={stage.stage}
                      label={applicationStatusLabel(stage.stage)}
                      value={stage.count}
                      max={maxStageCount}
                      detail={`${stage.count} · avg ${stage.avgCurrentAgeDays}d in stage`}
                    />
                  ))
                )}
              </div>

              <div className="min-w-0 space-y-3">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  AI score distribution
                </p>
                {!distribution || distribution.scored === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No scored applications yet. Run the AI shortlist below to score applicants.
                  </p>
                ) : (
                  distribution.buckets.map((bucket) => (
                    <BarRow
                      key={bucket.range}
                      label={`Score ${bucket.range}`}
                      value={bucket.count}
                      max={maxBucketCount}
                      detail={String(bucket.count)}
                    />
                  ))
                )}
                {distribution && (distribution.insufficientData > 0 || distribution.unscored > 0) ? (
                  <p className="text-xs text-muted-foreground">
                    {distribution.unscored} unscored · {distribution.insufficientData} with
                    insufficient data to score.
                  </p>
                ) : null}
              </div>
            </div>

            <div className="min-w-0">
              <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Most commonly missing skills
              </p>
              {insights.topMissingSkills.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No missing skills recorded. Scores from the AI shortlist feed this list.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {insights.topMissingSkills.map((item) => (
                    <span
                      key={item.skill}
                      className="inline-flex max-w-full items-center gap-1 break-words rounded-full bg-muted px-2.5 py-0.5 text-left text-xs font-medium text-muted-foreground"
                    >
                      {item.skill}
                      <span className="shrink-0 font-semibold text-foreground">×{item.count}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
