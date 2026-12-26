"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { Loader2, Star } from "lucide-react";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/http";
import {
  EVALUATION_RECOMMENDATIONS,
  listEvaluationForms,
  submitInterviewEvaluation,
  type EvaluationForm,
  type EvaluationRecommendation,
  type InterviewEvaluation,
} from "@/lib/interviews";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ErrorState, Loading, selectCls } from "@/components/dashboard/ui";

export function ScorecardForm({
  interviewId,
  jobId,
  canManageForms,
  onSubmitted,
}: {
  interviewId: string;
  jobId: string;
  canManageForms?: boolean;
  onSubmitted: (evaluation: InterviewEvaluation) => void | Promise<void>;
}) {
  const [forms, setForms] = useState<EvaluationForm[]>([]);
  const [formsLoading, setFormsLoading] = useState(true);
  const [formsError, setFormsError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [formId, setFormId] = useState("");

  const [scores, setScores] = useState<Record<string, string>>({});
  const [scoreComments, setScoreComments] = useState<Record<string, string>>({});
  const [rating, setRating] = useState(0);
  const [recommendation, setRecommendation] = useState<EvaluationRecommendation | "">("");
  const [strengths, setStrengths] = useState("");
  const [weaknesses, setWeaknesses] = useState("");
  const [comments, setComments] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setFormsLoading(true);
    setFormsError(null);
    try {
      const data = await listEvaluationForms({ status: "ACTIVE", limit: 100 });
      const applicable = data.items.filter((form) => !form.jobId || form.jobId === jobId);
      setForms(applicable);
      setFormId((current) =>
        applicable.some((form) => form.id === current) ? current : applicable[0]?.id ?? ""
      );
    } catch (error) {
      setFormsError(getErrorMessage(error));
    } finally {
      setFormsLoading(false);
    }
  }, [jobId, reloadKey]);

  useEffect(() => {
    void load();
  }, [load]);

  const selectedForm = useMemo(() => forms.find((form) => form.id === formId) ?? null, [forms, formId]);

  function resetScorecard() {
    setScores({});
    setScoreComments({});
    setRating(0);
    setRecommendation("");
    setStrengths("");
    setWeaknesses("");
    setComments("");
    setErrors({});
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy || !selectedForm) return;

    const nextErrors: Record<string, string> = {};
    const scorePayload: { criterionId: string; score: number; comment?: string }[] = [];
    for (const criterion of selectedForm.criteria) {
      const raw = scores[criterion.id];
      const value = raw === undefined || raw === "" ? NaN : Number(raw);
      if (!Number.isInteger(value) || value < 1 || value > criterion.maxScore) {
        nextErrors[`criterion-${criterion.id}`] = `Score ${criterion.name} from 1 to ${criterion.maxScore}`;
      } else {
        const comment = scoreComments[criterion.id]?.trim();
        scorePayload.push({
          criterionId: criterion.id,
          score: value,
          ...(comment ? { comment } : {}),
        });
      }
    }
    if (rating < 1 || rating > 5) nextErrors.rating = "Choose an overall rating from 1 to 5";
    if (!recommendation) nextErrors.recommendation = "Choose a recommendation";

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast.error("Complete the required scorecard fields");
      return;
    }

    setBusy(true);
    setErrors({});
    try {
      const evaluation = await submitInterviewEvaluation(interviewId, {
        formId: selectedForm.id,
        recommendation: recommendation as EvaluationRecommendation,
        overallRating: rating,
        scores: scorePayload,
        ...(strengths.trim() ? { strengths: strengths.trim() } : {}),
        ...(weaknesses.trim() ? { weaknesses: weaknesses.trim() } : {}),
        ...(comments.trim() ? { comments: comments.trim() } : {}),
      });
      toast.success("Scorecard submitted");
      resetScorecard();
      await onSubmitted(evaluation);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  if (formsLoading) return <Loading text="Loading scorecard forms..." />;
  if (formsError) return <ErrorState message={formsError} onRetry={() => setReloadKey((key) => key + 1)} />;

  if (forms.length === 0 || !selectedForm) {
    return (
      <div className="rounded-lg border border-dashed p-6 text-center">
        <p className="text-sm text-muted-foreground">
          No active scorecard forms are available for this job yet.
        </p>
        {canManageForms ? (
          <Button asChild size="sm" variant="outline" className="mt-3">
            <Link href="/recruiter/scorecards">Create a scorecard form</Link>
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          {forms.length > 1 ? (
            <label className="block text-sm">
              <span className="mb-1 block font-medium">Scorecard form</span>
              <select
                className={selectCls + " w-full min-w-56"}
                value={formId}
                onChange={(event) => {
                  setFormId(event.target.value);
                  setScores({});
                  setScoreComments({});
                  setErrors({});
                }}
                disabled={busy}
              >
                {forms.map((form) => (
                  <option key={form.id} value={form.id}>
                    {form.title}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <>
              <p className="font-medium">{selectedForm.title}</p>
              {selectedForm.description ? (
                <p className="mt-0.5 text-sm text-muted-foreground">{selectedForm.description}</p>
              ) : null}
            </>
          )}
        </div>
        <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">
          {selectedForm.criteria.length} criteria
        </span>
      </div>

      <div className="space-y-3">
        {selectedForm.criteria.map((criterion) => {
          const errorKey = `criterion-${criterion.id}`;
          return (
            <div key={criterion.id} className="rounded-lg border p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{criterion.name}</p>
                  {criterion.description ? (
                    <p className="mt-0.5 text-xs text-muted-foreground">{criterion.description}</p>
                  ) : null}
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">
                  max {criterion.maxScore} · weight {criterion.weight}
                </span>
              </div>
              <div className="mt-2 grid gap-2 sm:grid-cols-[150px_1fr]">
                <select
                  aria-label={`Score for ${criterion.name}`}
                  className={selectCls + " w-full"}
                  value={scores[criterion.id] ?? ""}
                  onChange={(event) => {
                    const value = event.target.value;
                    setScores((prev) => ({ ...prev, [criterion.id]: value }));
                    setErrors((prev) => {
                      if (!prev[errorKey]) return prev;
                      const next = { ...prev };
                      delete next[errorKey];
                      return next;
                    });
                  }}
                  disabled={busy}
                >
                  <option value="">Select score</option>
                  {Array.from({ length: criterion.maxScore }, (_, index) => index + 1).map((value) => (
                    <option key={value} value={value}>
                      {value} / {criterion.maxScore}
                    </option>
                  ))}
                </select>
                <input
                  aria-label={`Comment for ${criterion.name}`}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                  value={scoreComments[criterion.id] ?? ""}
                  onChange={(event) =>
                    setScoreComments((prev) => ({ ...prev, [criterion.id]: event.target.value }))
                  }
                  placeholder="Evidence or example (optional)"
                  maxLength={1000}
                  disabled={busy}
                />
              </div>
              {errors[errorKey] ? (
                <p className="mt-1 text-xs text-destructive">{errors[errorKey]}</p>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="mb-1 text-sm font-medium" id="overall-rating-label">
            Overall rating
          </p>
          <div className="flex items-center gap-1" role="group" aria-labelledby="overall-rating-label">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                aria-label={`Rate ${value} out of 5`}
                aria-pressed={rating >= value}
                className={`rounded p-1 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  rating >= value ? "text-amber-500" : "text-muted-foreground/40 hover:text-amber-500/70"
                }`}
                onClick={() => {
                  setRating(value);
                  setErrors((prev) => {
                    if (!prev.rating) return prev;
                    const next = { ...prev };
                    delete next.rating;
                    return next;
                  });
                }}
                disabled={busy}
              >
                <Star className="h-6 w-6" fill={rating >= value ? "currentColor" : "none"} />
              </button>
            ))}
            <span className="ml-2 text-sm text-muted-foreground">
              {rating > 0 ? `${rating} / 5` : "Not rated"}
            </span>
          </div>
          {errors.rating ? <p className="mt-1 text-xs text-destructive">{errors.rating}</p> : null}
        </div>

        <div>
          <label htmlFor="scorecard-recommendation" className="mb-1 block text-sm font-medium">
            Recommendation
          </label>
          <select
            id="scorecard-recommendation"
            className={selectCls + " h-10 w-full"}
            value={recommendation}
            onChange={(event) => {
              setRecommendation(event.target.value as EvaluationRecommendation | "");
              setErrors((prev) => {
                if (!prev.recommendation) return prev;
                const next = { ...prev };
                delete next.recommendation;
                return next;
              });
            }}
            disabled={busy}
          >
            <option value="">Select recommendation</option>
            {EVALUATION_RECOMMENDATIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {errors.recommendation ? (
            <p className="mt-1 text-xs text-destructive">{errors.recommendation}</p>
          ) : null}
        </div>

        <label className="text-sm sm:col-span-2">
          <span className="mb-1 block font-medium">Strengths (optional)</span>
          <Textarea
            value={strengths}
            onChange={(event) => setStrengths(event.target.value)}
            placeholder="What stood out positively?"
            maxLength={2000}
            disabled={busy}
          />
        </label>

        <label className="text-sm sm:col-span-2">
          <span className="mb-1 block font-medium">Concerns (optional)</span>
          <Textarea
            value={weaknesses}
            onChange={(event) => setWeaknesses(event.target.value)}
            placeholder="Gaps, risks, or areas to probe next time..."
            maxLength={2000}
            disabled={busy}
          />
        </label>

        <label className="text-sm sm:col-span-2">
          <span className="mb-1 block font-medium">Additional comments (optional)</span>
          <Textarea
            value={comments}
            onChange={(event) => setComments(event.target.value)}
            placeholder="Anything else the hiring team should know..."
            maxLength={4000}
            disabled={busy}
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={busy}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          Submit scorecard
        </Button>
        <Button type="button" variant="ghost" onClick={resetScorecard} disabled={busy}>
          Reset
        </Button>
      </div>
    </form>
  );
}
