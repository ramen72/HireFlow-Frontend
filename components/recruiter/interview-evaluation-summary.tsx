"use client";

import { Star } from "lucide-react";
import { formatDateTime } from "@/lib/candidate-portal";
import {
  EVALUATION_RECOMMENDATION_LABEL,
  type EvaluationRecommendation,
  type EvaluationSummary,
  type InterviewEvaluation,
} from "@/lib/interviews";
import { Pill } from "@/components/dashboard/ui";

function recommendationText(value: string | null | undefined): string | null {
  if (!value) return null;
  return EVALUATION_RECOMMENDATION_LABEL[value as EvaluationRecommendation] ?? value;
}

function RatingStars({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((index) => (
        <Star
          key={index}
          className={`h-3.5 w-3.5 ${value >= index ? "text-amber-500" : "text-muted-foreground/30"}`}
          fill={value >= index ? "currentColor" : "none"}
        />
      ))}
    </span>
  );
}

export function InterviewEvaluationSummary({
  summary,
  evaluations,
  canViewFeedback,
  lockedNote,
}: {
  summary: EvaluationSummary;
  evaluations: InterviewEvaluation[];
  canViewFeedback: boolean;
  lockedNote?: string;
}) {
  const consensus = recommendationText(summary.consensusRecommendation);
  const submittedCount = summary.panel.submitted;
  const panelTotal = summary.panel.total;

  const panelProgress = (
    <div>
      <h3 className="text-sm font-semibold">Panel progress</h3>
      {summary.panel.members.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">No panel members are assigned.</p>
      ) : (
        <ul className="mt-2 divide-y rounded-lg border">
          {summary.panel.members.map((member) => {
            const recommendation = recommendationText(member.recommendation);
            return (
              <li key={member.userId} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium">{member.user.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{member.user.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  {member.submitted ? (
                    <>
                      {canViewFeedback && recommendation ? <Pill text={recommendation} /> : null}
                      <span className="text-xs text-muted-foreground">
                        {canViewFeedback
                          ? member.submittedAt
                            ? formatDateTime(member.submittedAt)
                            : "Submitted"
                          : "Submitted"}
                      </span>
                    </>
                  ) : (
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">Pending</span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );

  if (!canViewFeedback) {
    return (
      <div className="space-y-5">
        {panelProgress}
        <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
          {lockedNote ??
            "Panel feedback, average ratings and consensus scores stay hidden until you submit your own scorecard."}{" "}
          {submittedCount} of {panelTotal} panelists have submitted so far.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border p-3">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Scorecards</p>
          <p className="mt-1 text-xl font-semibold">
            {submittedCount} <span className="text-sm font-normal text-muted-foreground">of {panelTotal} panelists</span>
          </p>
        </div>
        <div className="rounded-lg border p-3">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Average rating</p>
          <p className="mt-1 flex items-center gap-2 text-xl font-semibold">
            {summary.averageOverallRating != null ? `${summary.averageOverallRating.toFixed(1)} / 5` : "—"}
            {summary.averageOverallRating != null ? <RatingStars value={Math.round(summary.averageOverallRating)} /> : null}
          </p>
        </div>
        <div className="rounded-lg border p-3">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Consensus</p>
          <div className="mt-1.5">
            {consensus ? <Pill text={consensus} /> : <span className="text-sm text-muted-foreground">No consensus yet</span>}
          </div>
        </div>
      </div>

      {panelProgress}

      {summary.criteria.length > 0 ? (
        <div>
          <h3 className="text-sm font-semibold">Criteria averages</h3>
          <div className="mt-2 overflow-x-auto rounded-lg border">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-3 py-2 font-semibold">Criterion</th>
                  <th className="px-3 py-2 font-semibold">Average</th>
                  <th className="px-3 py-2 font-semibold">Range</th>
                  <th className="px-3 py-2 font-semibold">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {summary.criteria.map((criterion) => (
                  <tr key={`${criterion.formId}-${criterion.criterionId}`}>
                    <td className="px-3 py-2.5">
                      <p className="font-medium">{criterion.criterionName}</p>
                      <p className="text-xs text-muted-foreground">
                        {criterion.formTitle} · weight {criterion.weight}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      {criterion.averageScore} / {criterion.maxScore}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-muted-foreground">
                      {criterion.lowestScore}–{criterion.highestScore}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{ width: `${Math.max(0, Math.min(100, criterion.averagePercent))}%` }}
                          />
                        </div>
                        <span className="text-xs text-muted-foreground">{criterion.averagePercent}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      <div>
        <h3 className="text-sm font-semibold">Panel feedback</h3>
        {evaluations.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            No scorecards have been submitted for this interview yet.
          </p>
        ) : (
          <ul className="mt-2 space-y-3">
            {evaluations.map((evaluation) => {
              const recommendation = recommendationText(evaluation.recommendation);
              return (
                <li key={evaluation.id} className="rounded-lg border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{evaluation.evaluator?.name ?? "Evaluator"}</p>
                      <p className="text-xs text-muted-foreground">
                        {evaluation.form?.title ?? "Scorecard"} · {formatDateTime(evaluation.submittedAt)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {recommendation ? <Pill text={recommendation} /> : null}
                      <RatingStars value={evaluation.overallRating} />
                    </div>
                  </div>

                  <ul className="mt-3 grid gap-1.5 text-sm sm:grid-cols-2">
                    {evaluation.scores.map((score) => (
                      <li key={score.id ?? score.criterionId} className="flex items-start justify-between gap-2 rounded bg-muted/30 px-2.5 py-1.5">
                        <div className="min-w-0">
                          <span className="block truncate text-xs text-muted-foreground">
                            {score.criterion?.name ?? "Criterion"}
                          </span>
                          {score.comment?.trim() ? (
                            <span className="block text-xs">{score.comment}</span>
                          ) : null}
                        </div>
                        <span className="shrink-0 text-xs font-medium">
                          {score.score}/{score.criterion?.maxScore ?? "?"}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <dl className="mt-3 space-y-2 text-sm">
                    {evaluation.strengths?.trim() ? (
                      <div>
                        <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Strengths</dt>
                        <dd className="mt-0.5 whitespace-pre-line">{evaluation.strengths}</dd>
                      </div>
                    ) : null}
                    {evaluation.weaknesses?.trim() ? (
                      <div>
                        <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Concerns</dt>
                        <dd className="mt-0.5 whitespace-pre-line">{evaluation.weaknesses}</dd>
                      </div>
                    ) : null}
                    {evaluation.comments?.trim() ? (
                      <div>
                        <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Comments</dt>
                        <dd className="mt-0.5 whitespace-pre-line">{evaluation.comments}</dd>
                      </div>
                    ) : null}
                  </dl>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
