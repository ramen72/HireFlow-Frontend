"use client";

/**
 * AI candidate compare (2–3 candidates, side by side).
 *
 * Integration: the job detail page renders the slice-7 board
 * (`components/recruiter/ai-shortlist-board.tsx`, props `{ jobId, canRun }`)
 * in its AI Shortlist tab, reads the same ranking via `lib/ai-shortlist`
 * (`getAiShortlist`), lets the recruiter pick 2–3 ranked applicants, and
 * passes them here mapped from `RankedApplicant` (overallScore -> aiScore,
 * summary/strengths/gaps/matchedSkills/missingSkills carried over).
 *
 * This component never invents a score: it enriches the rows it is given
 * with the real application record (stage, skills, experience, screening)
 * from the existing `GET /applications/:id` API, and renders AI fields
 * only when they were actually supplied. It is read-only — stage changes
 * stay with StageControls / the confirmed bulk action on the page, and
 * nothing here rejects anyone.
 */

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Check, Scale, Sparkles, Star, X } from "lucide-react";
import { formatDate } from "@/lib/candidate-portal";
import { getErrorMessage } from "@/lib/http";
import {
  APPLICATION_STATUS_LABEL,
  getApplication,
  initials,
  type ApplicationStatus,
  type RecruiterApplicationDetail,
} from "@/lib/recruiter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, Loading, Pill } from "@/components/dashboard/ui";

/** One candidate as handed over by the AI Shortlist board. AI fields are optional. */
export type AiCompareCandidate = {
  applicationId: string;
  candidateName?: string;
  headline?: string | null;
  status?: ApplicationStatus;
  /** 1-based position in the board's AI ranking. */
  rank?: number;
  /** AI match score. 0–100 preferred; a 0–1 fraction is also accepted. */
  aiScore?: number | null;
  /** Short AI rationale for the ranking. */
  summary?: string | null;
  strengths?: string[];
  /** Gaps / concerns the AI flagged. */
  gaps?: string[];
  matchedSkills?: string[];
  missingSkills?: string[];
  skills?: string[];
  experienceYears?: number | null;
  location?: string | null;
  screeningRating?: number | null;
  appliedAt?: string;
};

export const MAX_COMPARE_CANDIDATES = 3;

type MergedCandidate = AiCompareCandidate & {
  detail: RecruiterApplicationDetail | null;
  loadError: string | null;
};

function normalizeScore(score: number | null | undefined): number | null {
  if (score == null || !Number.isFinite(score)) return null;
  const percent = score > 0 && score <= 1 ? score * 100 : score;
  return Math.min(100, Math.max(0, Math.round(percent)));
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

function ChipRow({ label, values, tone }: { label: string; values: string[]; tone: string }) {
  if (values.length === 0) return null;
  return (
    <div>
      <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {values.map((value) => (
          <span key={value} className={`max-w-full break-words rounded-full px-2.5 py-0.5 text-xs ${tone}`}>
            {value}
          </span>
        ))}
      </div>
    </div>
  );
}

function BulletList({
  label,
  values,
  icon: Icon,
  iconClass,
}: {
  label: string;
  values: string[];
  icon: typeof Check;
  iconClass: string;
}) {
  if (values.length === 0) return null;
  return (
    <div>
      <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <ul className="space-y-1.5 text-sm">
        {values.map((value) => (
          <li key={value} className="flex items-start gap-2">
            <Icon className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${iconClass}`} />
            <span className="min-w-0 break-words">{value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FactRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1.5 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words text-right font-medium">{value}</dd>
    </div>
  );
}

export function AiCompare({
  candidates,
  applicationIds,
  onRemove,
  onClear,
}: {
  /** Rich rows from the board (preferred — carries the AI fields). */
  candidates?: AiCompareCandidate[];
  /** Id-only fallback; profile data is fetched, no AI fields are shown. */
  applicationIds?: string[];
  onRemove?: (applicationId: string) => void;
  onClear?: () => void;
}) {
  const selected = useMemo<AiCompareCandidate[]>(() => {
    const rows =
      candidates && candidates.length > 0
        ? candidates
        : (applicationIds ?? []).map((applicationId) => ({ applicationId }));
    const seen = new Set<string>();
    return rows
      .filter((row) => {
        if (!row.applicationId || seen.has(row.applicationId)) return false;
        seen.add(row.applicationId);
        return true;
      })
      .slice(0, MAX_COMPARE_CANDIDATES);
  }, [candidates, applicationIds]);

  const selectedKey = selected.map((row) => row.applicationId).join(",");
  const [details, setDetails] = useState<Record<string, RecruiterApplicationDetail | null>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const ids = selectedKey ? selectedKey.split(",") : [];
    if (ids.length === 0) {
      setDetails({});
      setErrors({});
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    void Promise.allSettled(ids.map((id) => getApplication(id))).then((results) => {
      if (cancelled) return;
      const nextDetails: Record<string, RecruiterApplicationDetail | null> = {};
      const nextErrors: Record<string, string> = {};
      results.forEach((result, index) => {
        const id = ids[index];
        if (result.status === "fulfilled") {
          nextDetails[id] = result.value;
        } else {
          // Keep showing the board's AI row; only the profile enrichment failed.
          nextDetails[id] = null;
          nextErrors[id] = getErrorMessage(result.reason);
        }
      });
      setDetails(nextDetails);
      setErrors(nextErrors);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [selectedKey]);

  const merged = useMemo<MergedCandidate[]>(
    () =>
      selected.map((row) => ({
        ...row,
        detail: details[row.applicationId] ?? null,
        loadError: errors[row.applicationId] ?? null,
      })),
    [selected, details, errors]
  );

  const scores = merged
    .map((row) => normalizeScore(row.aiScore))
    .filter((score): score is number => score != null);
  const topScore = scores.length >= 2 ? Math.max(...scores) : null;
  const topScoreCount = topScore == null ? 0 : scores.filter((score) => score === topScore).length;

  return (
    <section aria-label="AI candidate comparison" className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-base font-semibold">
            <Scale className="h-4 w-4 text-primary" /> Compare candidates
          </h3>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Side-by-side AI ranking and profile facts for 2–3 candidates. The AI score is decision
            support only — you make the final call, and comparing never changes anyone&apos;s stage.
          </p>
        </div>
        {onClear && merged.length > 0 && (
          <Button type="button" size="sm" variant="ghost" className="w-full sm:w-auto" onClick={onClear}>
            Clear comparison
          </Button>
        )}
      </div>

      {merged.length < 2 ? (
        <Empty
          text={
            merged.length === 1
              ? "One candidate selected — pick at least one more from the AI Shortlist to compare."
              : "Select 2–3 candidates from the AI Shortlist above to compare them here."
          }
        />
      ) : loading && merged.every((row) => !row.detail && !row.candidateName) ? (
        <Loading text="Loading candidates to compare..." />
      ) : (
        <div
          className={`grid gap-4 sm:grid-cols-2 ${merged.length === 3 ? "xl:grid-cols-3" : ""}`}
        >
          {merged.map((row) => {
            const detail = row.detail;
            const name = detail?.candidate.fullName ?? row.candidateName ?? "Candidate";
            const headline = detail?.candidate.headline ?? row.headline ?? detail?.candidate.email;
            const status = detail?.status ?? row.status;
            const score = normalizeScore(row.aiScore);
            const isTop = score != null && topScore != null && score === topScore && topScoreCount === 1;
            const matchedSkills = cleanList(row.matchedSkills);
            const missingSkills = cleanList(row.missingSkills);
            const allSkills = cleanList(detail?.candidate.skills ?? row.skills).filter(
              (skill) => !matchedSkills.some((m) => m.toLowerCase() === skill.toLowerCase())
            );
            const experienceYears = detail?.candidate.experienceYears ?? row.experienceYears;
            const location = detail?.candidate.location ?? row.location;
            const screeningRating = detail?.screeningRating ?? row.screeningRating;
            const appliedAt = detail?.createdAt ?? row.appliedAt;

            return (
              <Card key={row.applicationId} className={isTop ? "border-primary/50 ring-1 ring-primary/30" : undefined}>
                <CardHeader className="p-4 pb-3 sm:p-6 sm:pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                        {initials(name)}
                      </div>
                      <div className="min-w-0">
                        <CardTitle className="break-words text-base leading-snug">
                          <Link href={`/recruiter/applications/${row.applicationId}`} className="hover:underline">
                            {name}
                          </Link>
                        </CardTitle>
                        {headline ? (
                          <p className="mt-0.5 break-words text-sm leading-snug text-muted-foreground">{headline}</p>
                        ) : null}
                      </div>
                    </div>
                    {onRemove && (
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 shrink-0"
                        aria-label={`Remove ${name} from comparison`}
                        onClick={() => onRemove(row.applicationId)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {row.rank != null && <Pill text={`AI rank #${row.rank}`} />}
                    {status && <Pill text={APPLICATION_STATUS_LABEL[status]} />}
                    {isTop && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                        <Sparkles className="h-3 w-3" /> Highest AI score
                      </span>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 p-4 pt-0 sm:p-6 sm:pt-0">
                  {score != null ? (
                    <div>
                      <div className="flex items-end justify-between">
                        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                          AI match score
                        </span>
                        <span className="text-2xl font-bold leading-none">
                          {score}
                          <span className="text-sm font-medium text-muted-foreground">/100</span>
                        </span>
                      </div>
                      <div
                        className="mt-2 h-2 overflow-hidden rounded-full bg-muted"
                        role="img"
                        aria-label={`AI match score ${score} out of 100`}
                      >
                        <div className="h-full rounded-full bg-primary" style={{ width: `${score}%` }} />
                      </div>
                    </div>
                  ) : (
                    <p className="rounded-lg bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                      No AI score supplied for this candidate — comparing profile facts only.
                    </p>
                  )}

                  {row.summary?.trim() ? (
                    <p className="break-words text-sm leading-relaxed text-muted-foreground">{row.summary.trim()}</p>
                  ) : null}

                  <dl className="divide-y border-y">
                    <FactRow
                      label="Experience"
                      value={experienceYears != null ? `${experienceYears} yr${experienceYears === 1 ? "" : "s"}` : "—"}
                    />
                    <FactRow label="Location" value={location?.trim() || "—"} />
                    <FactRow
                      label="Screening rating"
                      value={screeningRating != null ? `${screeningRating}/5` : "Not rated"}
                    />
                    <FactRow label="Applied" value={appliedAt ? formatDate(appliedAt) : "—"} />
                  </dl>

                  {screeningRating != null && (
                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Star className="h-3.5 w-3.5" /> Screening-team rating, separate from the AI score.
                    </p>
                  )}

                  <BulletList label="Strengths" values={cleanList(row.strengths)} icon={Check} iconClass="text-green-600" />
                  <BulletList label="Gaps to probe" values={cleanList(row.gaps)} icon={AlertTriangle} iconClass="text-amber-600" />
                  <ChipRow label="Matched skills" values={matchedSkills} tone="bg-green-500/10 text-green-700 dark:text-green-400" />
                  <ChipRow label="Missing skills" values={missingSkills} tone="bg-amber-500/10 text-amber-700 dark:text-amber-400" />
                  <ChipRow label={matchedSkills.length > 0 ? "Other skills" : "Skills"} values={allSkills} tone="bg-muted" />

                  {row.loadError && (
                    <p role="alert" className="rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive">
                      Couldn&apos;t load the full profile: {row.loadError}
                    </p>
                  )}

                  <Button asChild size="sm" variant="outline" className="w-full">
                    <Link href={`/recruiter/applications/${row.applicationId}`}>View applicant</Link>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
