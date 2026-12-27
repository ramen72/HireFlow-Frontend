"use client";

/**
 * Interview kit card for the interview detail page: tailored interview
 * questions (POST /interviews/:id/ai-questions) and a consensus summary of
 * the panel evaluations (POST /interviews/:id/ai-feedback-summary). Both
 * are generated on demand and labelled AI-generated or rule-based via the
 * backend `source`; the feedback recommendation is the panel's aggregate,
 * never an automated hiring decision.
 */

import { useState } from "react";
import { ClipboardList, Loader2, MessagesSquare, RefreshCw, Sparkles } from "lucide-react";
import { getErrorMessage } from "@/lib/http";
import {
  aiFeedbackRecommendationLabel,
  generateInterviewFeedbackSummary,
  generateInterviewQuestions,
  type AiInterviewFeedbackSummary,
  type AiInterviewQuestions,
} from "@/lib/ai-features";
import { ErrorState, Pill, selectCls } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AiBulletList, AiSourceBadge } from "./ai-feature-ui";

const QUESTION_COUNTS = [5, 8, 12];

function QuestionsSection({ interviewId }: { interviewId: string }) {
  const [count, setCount] = useState(8);
  const [result, setResult] = useState<AiInterviewQuestions | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    setLoading(true);
    setError(null);
    try {
      setResult(await generateInterviewQuestions(interviewId, count));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <ClipboardList className="h-4 w-4 text-muted-foreground" aria-hidden />
          Interview questions
        </h3>
        {result ? <AiSourceBadge source={result.source} /> : null}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Questions
          <select
            className={selectCls}
            value={count}
            disabled={loading}
            onChange={(event) => setCount(Number(event.target.value))}
            aria-label="Number of interview questions"
          >
            {QUESTION_COUNTS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
        <Button
          type="button"
          size="sm"
          variant={result ? "outline" : "default"}
          className="w-full sm:w-auto"
          disabled={loading}
          onClick={() => void generate()}
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
          ) : result ? (
            <RefreshCw className="h-3.5 w-3.5" aria-hidden />
          ) : (
            <Sparkles className="h-3.5 w-3.5" aria-hidden />
          )}
          {loading ? "Generating..." : result ? "Regenerate questions" : "Generate questions"}
        </Button>
      </div>

      {error ? (
        <ErrorState message={`Interview questions unavailable: ${error}`} onRetry={() => void generate()} />
      ) : !result ? (
        <p className="text-sm text-muted-foreground">
          No questions generated yet. Questions are tailored to the job&apos;s required skills and
          the gaps on the candidate profile.
        </p>
      ) : result.questions.length === 0 ? (
        <p className="text-sm text-muted-foreground">No questions were returned. Try again.</p>
      ) : (
        <ol className="space-y-3">
          {result.questions.map((item, index) => (
            <li key={`${index}-${item.question}`} className="rounded-lg border bg-muted/20 p-3">
              <p className="break-words text-sm font-medium leading-relaxed">
                {index + 1}. {item.question}
              </p>
              {item.focus ? (
                <p className="mt-1.5">
                  <Pill text={item.focus} />
                </p>
              ) : null}
              {item.whatGoodLooksLike ? (
                <p className="mt-1.5 break-words text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">What good looks like:</span>{" "}
                  {item.whatGoodLooksLike}
                </p>
              ) : null}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function FeedbackSummarySection({ interviewId }: { interviewId: string }) {
  const [result, setResult] = useState<AiInterviewFeedbackSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    setLoading(true);
    setError(null);
    try {
      setResult(await generateInterviewFeedbackSummary(interviewId));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="space-y-3 border-t pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <MessagesSquare className="h-4 w-4 text-muted-foreground" aria-hidden />
          Panel feedback summary
        </h3>
        {result ? <AiSourceBadge source={result.source} /> : null}
      </div>

      <Button
        type="button"
        size="sm"
        variant={result ? "outline" : "default"}
        className="w-full sm:w-auto"
        disabled={loading}
        onClick={() => void generate()}
      >
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
        ) : result ? (
          <RefreshCw className="h-3.5 w-3.5" aria-hidden />
        ) : (
          <Sparkles className="h-3.5 w-3.5" aria-hidden />
        )}
        {loading ? "Summarising..." : result ? "Refresh summary" : "Summarise panel feedback"}
      </Button>

      {error ? (
        <ErrorState message={`Feedback summary unavailable: ${error}`} onRetry={() => void generate()} />
      ) : !result ? (
        <p className="text-sm text-muted-foreground">
          No summary generated yet. Once panelists submit scorecards, summarise their consensus
          here.
        </p>
      ) : result.evaluationCount === 0 ? (
        <p className="text-sm text-muted-foreground">
          No evaluations have been submitted for this interview yet, so there is no panel
          feedback to summarise.
        </p>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-medium">Panel consensus</span>
            <Pill text={aiFeedbackRecommendationLabel(result.recommendation)} />
            <span className="text-muted-foreground">
              {result.evaluationCount} evaluation{result.evaluationCount === 1 ? "" : "s"} ·
              average rating {result.averageRating}/5
            </span>
          </div>
          {result.summary ? (
            <p className="whitespace-pre-line break-words text-sm leading-relaxed">
              {result.summary}
            </p>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <AiBulletList
              label="Strengths"
              values={result.strengths}
              emptyText="No strengths recorded by the panel."
            />
            <AiBulletList
              label="Concerns"
              values={result.concerns}
              emptyText="No concerns recorded by the panel."
            />
          </div>
        </div>
      )}
    </section>
  );
}

export function AiInterviewKitCard({
  interviewId,
  className,
}: {
  interviewId: string;
  className?: string;
}) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
          Interview kit
        </CardTitle>
        <CardDescription>
          Tailored questions for this interview and a consensus summary of the panel&apos;s
          feedback.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <QuestionsSection interviewId={interviewId} />
        <FeedbackSummarySection interviewId={interviewId} />
      </CardContent>
    </Card>
  );
}
