"use client";

/**
 * Full AI explainability card for the applicant detail page: overall score,
 * skills/experience/education breakdown, matched and missing skill chips,
 * the AI explanation (summary, strengths, gaps), and — when `applicationId`
 * is given — a recruiter feedback/override form (agree/disagree, optional
 * 1–5 rating and comment) submitted through `submitAiFeedback`.
 *
 * A `null` score renders an explicit insufficient-data state; no score is
 * ever invented, and the AI never moves or rejects the candidate — the
 * recruiter's verdict here is feedback on the score, not a stage change.
 */

import { useState, type FormEvent } from "react";
import { Check, CircleHelp, Loader2, Sparkles, Star, ThumbsDown, ThumbsUp, X } from "lucide-react";
import { toast } from "sonner";
import { formatDate } from "@/lib/candidate-portal";
import { getErrorMessage } from "@/lib/http";
import {
  aiRecommendationLabel,
  submitAiFeedback,
  type AiFeedback,
  type AiFeedbackVerdict,
  type AiScore,
} from "@/lib/ai-shortlist";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { AiScoreBadge } from "./ai-score-badge";

export type AiScoreCardProps = {
  score: AiScore | null | undefined;
  /** When set (and a score exists), the feedback/override form is shown. */
  applicationId?: string;
  onFeedbackSubmitted?: (feedback: AiFeedback) => void | Promise<void>;
  className?: string;
};

function clampScore(value: number | null | undefined): number | null {
  if (value == null || !Number.isFinite(value)) return null;
  return Math.min(100, Math.max(0, Math.round(value)));
}

function barTone(value: number): string {
  if (value >= 80) return "bg-green-500";
  if (value >= 60) return "bg-blue-500";
  if (value >= 40) return "bg-amber-500";
  return "bg-red-500";
}

function cleanList(values: string[] | undefined): string[] {
  if (!values) return [];
  const seen = new Set<string>();
  return values.filter((value) => {
    const key = value.trim().toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function BreakdownBar({ label, value }: { label: string; value: number | null }) {
  const score = clampScore(value);
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground">{score === null ? "Not scored" : `${score} / 100`}</span>
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label={`${label} score`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={score ?? undefined}
        aria-valuetext={score === null ? "Not scored" : `${score} of 100`}
      >
        {score !== null && (
          <div className={`h-full rounded-full ${barTone(score)}`} style={{ width: `${score}%` }} />
        )}
      </div>
    </div>
  );
}

function SkillChips({
  label,
  values,
  tone,
  icon: Icon,
  emptyText,
}: {
  label: string;
  values: string[];
  tone: string;
  icon: typeof Check;
  emptyText: string;
}) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      {values.length === 0 ? (
        <p className="text-sm text-muted-foreground">{emptyText}</p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {values.map((value) => (
            <span
              key={value}
              className={`inline-flex max-w-full items-center gap-1 break-words rounded-full px-2.5 py-0.5 text-left text-xs font-medium ${tone}`}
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

function BulletList({ label, values }: { label: string; values: string[] }) {
  if (values.length === 0) return null;
  return (
    <div>
      <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <ul className="list-disc space-y-1 pl-5 text-sm">
        {values.map((value) => (
          <li key={value} className="break-words">{value}</li>
        ))}
      </ul>
    </div>
  );
}

function FeedbackForm({
  applicationId,
  onFeedbackSubmitted,
}: {
  applicationId: string;
  onFeedbackSubmitted?: AiScoreCardProps["onFeedbackSubmitted"];
}) {
  const [verdict, setVerdict] = useState<AiFeedbackVerdict | "">("");
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState<AiFeedback | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!verdict) {
      setError("Choose whether you agree with this AI score");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const feedback = await submitAiFeedback(applicationId, {
        verdict,
        ...(rating > 0 ? { rating } : {}),
        ...(comment.trim() ? { comment: comment.trim() } : {}),
      });
      setSubmitted(feedback);
      setVerdict("");
      setRating(0);
      setComment("");
      toast.success(
        feedback.verdict === "AGREE"
          ? "Thanks — your agreement with the AI score was recorded"
          : "Thanks — your disagreement with the AI score was recorded"
      );
      await onFeedbackSubmitted?.(feedback);
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 border-t pt-4" noValidate>
      <div>
        <p className="text-sm font-medium">Do you agree with this AI score?</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Your verdict is recorded as feedback on the score. It does not move or reject the candidate.
        </p>
      </div>

      {submitted && (
        <p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground" role="status">
          Last feedback recorded: {submitted.verdict === "AGREE" ? "Agree" : "Disagree"}
          {submitted.rating ? ` · rated ${submitted.rating}/5` : ""}
          {submitted.comment ? ` · “${submitted.comment}”` : ""} · {formatDate(submitted.createdAt)}
        </p>
      )}

      <div className="flex flex-wrap gap-2" role="group" aria-label="Verdict on the AI score">
        <Button
          type="button"
          size="sm"
          variant={verdict === "AGREE" ? "default" : "outline"}
          aria-pressed={verdict === "AGREE"}
          disabled={busy}
          onClick={() => {
            setVerdict("AGREE");
            setError(null);
          }}
        >
          <ThumbsUp className="h-3.5 w-3.5" aria-hidden /> Agree
        </Button>
        <Button
          type="button"
          size="sm"
          variant={verdict === "DISAGREE" ? "default" : "outline"}
          aria-pressed={verdict === "DISAGREE"}
          disabled={busy}
          onClick={() => {
            setVerdict("DISAGREE");
            setError(null);
          }}
        >
          <ThumbsDown className="h-3.5 w-3.5" aria-hidden /> Disagree / override
        </Button>
      </div>

      <div>
        <span className="mb-1 block text-sm font-medium">
          How useful was this score? <span className="font-normal text-muted-foreground">(optional)</span>
        </span>
        <div className="flex items-center gap-1" role="radiogroup" aria-label="Usefulness rating">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={rating === value}
              aria-label={`${value} of 5`}
              disabled={busy}
              onClick={() => setRating(rating === value ? 0 : value)}
              className="rounded-md p-1 text-muted-foreground transition-colors hover:text-amber-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              <Star
                className={`h-5 w-5 ${value <= rating ? "fill-amber-500 text-amber-500" : ""}`}
                aria-hidden
              />
            </button>
          ))}
          {rating > 0 && <span className="ml-1 text-sm text-muted-foreground">{rating} / 5</span>}
        </div>
      </div>

      <label className="block text-sm">
        <span className="mb-1 block font-medium">
          Comment <span className="font-normal text-muted-foreground">(optional)</span>
        </span>
        <Textarea
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          placeholder="Why do you agree or disagree with this score?"
          maxLength={2000}
          disabled={busy}
        />
      </label>

      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      <Button type="submit" size="sm" disabled={busy}>
        {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />}
        {busy ? "Submitting..." : "Submit feedback"}
      </Button>
    </form>
  );
}

export function AiScoreCard({ score, applicationId, onFeedbackSubmitted, className }: AiScoreCardProps) {
  if (!score || clampScore(score.overallScore) === null) {
    return (
      <Card className={className}>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4 w-4 text-primary" aria-hidden /> AI match score
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-start gap-3 rounded-lg border border-dashed p-4">
            <CircleHelp className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
            <div>
              <p className="text-sm font-medium">Insufficient data</p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                This application has not been AI-scored yet, or there is not enough candidate or job
                data to score it fairly. No score is shown rather than a guessed one — run AI
                shortlisting for the job once the profile and job details are complete.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const overall = clampScore(score.overallScore) as number;
  const recommendation = aiRecommendationLabel(score.recommendation);
  const matchedSkills = cleanList(score.matchedSkills);
  const missingSkills = cleanList(score.missingSkills);
  const strengths = cleanList(score.strengths);
  const gaps = cleanList(score.gaps);
  const feedbackApplicationId = applicationId || score.applicationId;

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4 w-4 text-primary" aria-hidden /> AI match score
          </CardTitle>
          <AiScoreBadge score={score} />
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex flex-wrap items-end gap-x-4 gap-y-1">
          <p className="text-4xl font-bold leading-none">
            {overall}
            <span className="text-base font-medium text-muted-foreground"> / 100</span>
          </p>
          {recommendation !== "—" && <p className="pb-0.5 text-sm font-medium">{recommendation}</p>}
          <p className="pb-0.5 text-xs text-muted-foreground">
            Scored {formatDate(score.updatedAt || score.createdAt)}
            {score.model ? ` · ${score.model}` : ""}
          </p>
        </div>

        <div className="space-y-3">
          <BreakdownBar label="Skills" value={score.skillsScore} />
          <BreakdownBar label="Experience" value={score.experienceScore} />
          <BreakdownBar label="Education" value={score.educationScore} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <SkillChips
            label="Matched skills"
            values={matchedSkills}
            tone="bg-green-500/10 text-green-600 dark:text-green-400"
            icon={Check}
            emptyText="No matched skills reported."
          />
          <SkillChips
            label="Missing skills"
            values={missingSkills}
            tone="bg-red-500/10 text-red-600 dark:text-red-400"
            icon={X}
            emptyText="No missing skills reported."
          />
        </div>

        {(score.summary || strengths.length > 0 || gaps.length > 0) && (
          <div className="space-y-4">
            {score.summary && (
              <div>
                <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Why this score
                </p>
                <p className="break-words text-sm">{score.summary}</p>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <BulletList label="Strengths" values={strengths} />
              <BulletList label="Gaps" values={gaps} />
            </div>
          </div>
        )}

        {applicationId && feedbackApplicationId && (
          <FeedbackForm applicationId={feedbackApplicationId} onFeedbackSubmitted={onFeedbackSubmitted} />
        )}
      </CardContent>
    </Card>
  );
}
