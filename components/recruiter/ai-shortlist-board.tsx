"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, Check, Loader2, RefreshCw, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import {
  aiRecommendationLabel,
  getAiShortlist,
  runAiShortlist,
} from "@/lib/ai-shortlist";
import { formatDateTime } from "@/lib/candidate-portal";
import { getErrorMessage } from "@/lib/http";
import { APPLICATION_STATUS_LABEL, initials, type ApplicationStatus } from "@/lib/recruiter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState, Pill } from "@/components/dashboard/ui";

/**
 * AI shortlist board for one job.
 *
 * Data comes from `lib/ai-shortlist`: `getAiShortlist(jobId, page, limit)`
 * returns the ranked page (`{ items, pagination, lastRunAt }`) and
 * `runAiShortlist(jobId, { force })` returns the run record, after which the
 * board refetches page 1. Entries are normalised defensively below (flat
 * sub-scores, nested breakdown objects and `insufficient_data` rows all
 * render the same way) — the UI itself never shows raw JSON.
 */

const PAGE_SIZE = 5;
const CREDIT = "Powered by samiulScoreBlend";

// ---------------------------------------------------------------------------
// Normalised view model
// ---------------------------------------------------------------------------

type BreakdownItem = { label: string; percent: number; weightPercent: number | null };

type ShortlistEntry = {
  key: string;
  rank: number | null;
  applicationId: string | null;
  name: string;
  headline: string | null;
  status: string | null;
  score: number | null;
  recommendation: string | null;
  insufficientData: boolean;
  matched: string[];
  missing: string[];
  explanation: string | null;
  breakdown: BreakdownItem[];
};

type ShortlistBoardData = {
  /** Entries for the current page (already sliced when paging client-side). */
  entries: ShortlistEntry[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  /** Lower-cased run status, e.g. "completed", "insufficient_data", "running". */
  status: string | null;
  generatedAt: string | null;
  message: string | null;
};

// ---------------------------------------------------------------------------
// Defensive normalisation helpers
// ---------------------------------------------------------------------------

type UnknownRecord = Record<string, unknown>;

function asRecord(value: unknown): UnknownRecord | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as UnknownRecord)
    : null;
}

function pick(record: UnknownRecord | null, keys: string[]): unknown {
  if (!record) return undefined;
  for (const key of keys) {
    if (record[key] !== undefined && record[key] !== null) return record[key];
  }
  return undefined;
}

function asString(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return null;
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

/** Scores arrive either as 0–1 fractions or 0–100 points; both become 0–100. */
function toPercent(value: unknown, max?: unknown): number | null {
  const score = asNumber(value);
  if (score === null) return null;
  const ceiling = asNumber(max);
  const percent =
    ceiling !== null && ceiling > 0 ? (score / ceiling) * 100 : score <= 1 ? score * 100 : score;
  return Math.max(0, Math.min(100, percent));
}

/** Explanations arrive as a string or as a list of lines. */
function asText(value: unknown): string | null {
  const single = asString(value);
  if (single) return single;
  if (Array.isArray(value)) {
    const lines = value.map((line) => asString(line)).filter(Boolean) as string[];
    if (lines.length > 0) return lines.join("\n");
  }
  return null;
}

const BREAKDOWN_LABELS: Record<string, string> = {
  required: "Required skills",
  preferred: "Preferred skills",
  experienceProfile: "Experience & profile",
  skills: "Skills",
  experience: "Experience",
  education: "Education",
};

function humanizeLabel(raw: string): string {
  if (BREAKDOWN_LABELS[raw]) return BREAKDOWN_LABELS[raw];
  const spaced = raw
    .replace(/[_-]+/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim();
  if (!spaced) return raw;
  const titled = spaced.charAt(0).toUpperCase() + spaced.slice(1);
  return titled.replace(/\bAi\b/g, "AI").replace(/\bCv\b/g, "CV");
}

function toSkillList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const skills: string[] = [];
  for (const item of value) {
    const label =
      asString(item) ??
      asString(pick(asRecord(item), ["skill", "name", "label", "keyword", "title"]));
    if (label && !skills.some((skill) => skill.toLowerCase() === label.toLowerCase())) {
      skills.push(label);
    }
  }
  return skills;
}

const BREAKDOWN_SKIP_KEYS = new Set([
  "total",
  "overall",
  "overallscore",
  "totalscore",
  "blendedscore",
  "finalscore",
  "score",
]);

function toBreakdown(value: unknown): BreakdownItem[] {
  const items: BreakdownItem[] = [];

  const push = (rawLabel: unknown, rawScore: unknown, rawMax: unknown, rawWeight: unknown) => {
    const label = asString(rawLabel);
    // A component with no possible points had no data behind it; skip the bar
    // instead of showing a misleading 0%.
    if (asNumber(rawMax) === 0) return;
    const percent = toPercent(rawScore, rawMax);
    if (!label || percent === null) return;
    if (BREAKDOWN_SKIP_KEYS.has(label.toLowerCase().replace(/[^a-z]/g, ""))) return;
    items.push({
      label: humanizeLabel(label),
      percent: Math.round(percent),
      weightPercent: (() => {
        const weight = toPercent(rawWeight);
        return weight === null || weight === 0 ? null : Math.round(weight);
      })(),
    });
  };

  if (Array.isArray(value)) {
    for (const item of value) {
      const record = asRecord(item);
      if (!record) continue;
      push(
        pick(record, ["label", "name", "key", "title", "factor", "criterion"]),
        pick(record, ["score", "value", "percent", "percentage", "points"]),
        pick(record, ["maxScore", "maxPoints", "max", "outOf"]),
        pick(record, ["weight", "weightPercent"])
      );
    }
    return items;
  }

  const record = asRecord(value);
  if (record) {
    for (const [key, raw] of Object.entries(record)) {
      const nested = asRecord(raw);
      if (nested) {
        push(
          pick(nested, ["label", "name"]) ?? key,
          pick(nested, ["score", "value", "percent", "percentage", "points"]),
          pick(nested, ["maxScore", "maxPoints", "max", "outOf"]),
          pick(nested, ["weight", "weightPercent"])
        );
      } else {
        push(key, raw, undefined, undefined);
      }
    }
  }
  return items;
}

function normalizeEntry(raw: unknown, fallbackRank: number): ShortlistEntry | null {
  const entry = asRecord(raw);
  if (!entry) return null;

  // Analysis fields may sit on the entry itself or in a nested object.
  const analysis =
    asRecord(pick(entry, ["analysis", "match", "result", "scoring", "aiScore"])) ?? entry;
  const candidate = asRecord(pick(entry, ["candidate", "applicant", "profile"]));
  const application = asRecord(pick(entry, ["application"]));

  const name =
    asString(pick(candidate, ["fullName", "name"])) ??
    asString(pick(entry, ["candidateName", "fullName", "name"])) ??
    "Candidate";

  const statusRaw =
    asString(pick(entry, ["applicationStatus", "stage"])) ??
    asString(pick(application, ["status"])) ??
    asString(pick(entry, ["status"]));
  const status =
    statusRaw && statusRaw.toUpperCase() in APPLICATION_STATUS_LABEL
      ? APPLICATION_STATUS_LABEL[statusRaw.toUpperCase() as ApplicationStatus]
      : null;

  const entryStatus = (
    asString(pick(analysis, ["status", "dataStatus", "state"])) ??
    asString(pick(entry, ["dataStatus"]))
  )?.toLowerCase();
  const flaggedInsufficient =
    entryStatus === "insufficient_data" ||
    pick(analysis, ["insufficientData", "insufficient_data"]) === true ||
    pick(entry, ["insufficientData", "insufficient_data"]) === true;

  const rawScore = flaggedInsufficient
    ? null
    : toPercent(
        pick(analysis, [
          "overallScore",
          "score",
          "totalScore",
          "matchScore",
          "blendedScore",
          "finalScore",
          "percent",
        ]) ?? pick(entry, ["overallScore", "score", "totalScore", "matchScore"]),
        pick(analysis, ["maxScore", "max", "outOf"])
      );
  // No score at all means the candidate could not be scored reliably.
  const insufficientData = flaggedInsufficient || rawScore === null;
  const score = insufficientData ? null : rawScore;

  const recommendationRaw = asString(pick(analysis, ["recommendation"]));
  const recommendation =
    recommendationRaw && !insufficientData
      ? aiRecommendationLabel(recommendationRaw)
      : null;

  const applicationId =
    asString(pick(entry, ["applicationId"])) ??
    asString(pick(application, ["id"])) ??
    (candidate ? asString(pick(entry, ["id"])) : null);

  const matchedSkills = toSkillList(
    pick(analysis, ["matchedSkills", "matched", "matchedKeywords", "skillsMatched"]) ??
      pick(entry, ["matchedSkills", "matched"])
  );
  const matched =
    matchedSkills.length > 0 ? matchedSkills : toSkillList(pick(analysis, ["strengths"]));
  const missingSkills = toSkillList(
    pick(analysis, ["missingSkills", "missing", "missingKeywords", "skillsMissing"]) ??
      pick(entry, ["missingSkills", "missing"])
  );
  const missing =
    missingSkills.length > 0 ? missingSkills : toSkillList(pick(analysis, ["gaps"]));

  const explanation =
    asText(pick(analysis, ["explanation", "summary", "rationale", "reason", "verdict"])) ??
    asText(pick(entry, ["explanation", "summary", "reason"]));

  let breakdown = toBreakdown(
    pick(analysis, ["breakdown", "scoreBreakdown", "components", "factors", "scores"]) ??
      pick(entry, ["breakdown", "scoreBreakdown"])
  );
  if (breakdown.length === 0 && !insufficientData) {
    // The API client exposes flat sub-scores instead of a breakdown object.
    breakdown = (
      [
        ["Skills", pick(analysis, ["skillsScore"])],
        ["Experience", pick(analysis, ["experienceScore"])],
        ["Education", pick(analysis, ["educationScore"])],
      ] as const
    ).flatMap(([label, value]) => {
      const percent = toPercent(value);
      return percent === null
        ? []
        : [{ label, percent: Math.round(percent), weightPercent: null }];
    });
  }

  const rank = asNumber(pick(entry, ["rank", "position"]));

  return {
    key: applicationId ?? asString(pick(candidate, ["id"])) ?? `${name}-${fallbackRank}`,
    rank: rank !== null && rank > 0 ? Math.round(rank) : null,
    applicationId,
    name,
    headline:
      asString(pick(candidate, ["headline", "title", "currentRole"])) ??
      asString(pick(entry, ["headline"])) ??
      asString(pick(candidate, ["email"])) ??
      asString(pick(entry, ["candidateEmail", "email"])),
    status,
    score: score === null ? null : Math.round(score),
    recommendation: recommendation === "—" ? null : recommendation,
    insufficientData,
    matched,
    missing,
    explanation,
    breakdown,
  };
}

function normalizeBoard(raw: unknown, requestedPage: number): ShortlistBoardData {
  // Unwrap `{ data: ... }` envelopes (possibly nested once).
  let root: unknown = raw;
  for (let depth = 0; depth < 2; depth += 1) {
    const record = asRecord(root);
    if (record && (Array.isArray(record.data) || asRecord(record.data))) {
      root = record.data;
    } else {
      break;
    }
  }

  const record = asRecord(root);
  const run = asRecord(pick(record, ["run", "shortlistRun", "meta"]));

  const rawItems = Array.isArray(root)
    ? root
    : pick(record, ["items", "results", "candidates", "entries", "shortlist", "rankings", "data"]);
  const itemList = Array.isArray(rawItems) ? rawItems : [];

  const pagination = asRecord(pick(record, ["pagination", "pageInfo", "paging"]));
  const totalFromApi =
    asNumber(pick(pagination, ["total", "totalItems", "count"])) ??
    asNumber(pick(record, ["total", "totalCandidates", "count"]));
  const limitFromApi = asNumber(pick(pagination, ["limit", "pageSize", "perPage"]));
  const pageFromApi = asNumber(pick(pagination, ["page", "currentPage"]));
  const totalPagesFromApi = asNumber(pick(pagination, ["totalPages", "pages", "lastPage"]));

  const status = (
    asString(pick(record, ["status", "state", "runStatus"])) ??
    asString(pick(run, ["status", "state"]))
  )?.toLowerCase() ??
    (pick(record, ["insufficientData", "insufficient_data"]) === true
      ? "insufficient_data"
      : null);

  const generatedAt =
    asString(pick(record, ["generatedAt", "runAt", "lastRunAt", "computedAt", "completedAt"])) ??
    asString(pick(run, ["generatedAt", "runAt", "completedAt", "createdAt"])) ??
    asString(pick(record, ["updatedAt"]));

  const rawMessage =
    asString(pick(record, ["message", "reason", "detail", "note"])) ??
    asString(pick(run, ["message", "reason"]));
  const message = rawMessage && !/^success/i.test(rawMessage) ? rawMessage : null;

  const limit = Math.max(1, Math.round(limitFromApi ?? PAGE_SIZE));
  const total = Math.max(0, Math.round(totalFromApi ?? itemList.length));
  const totalPages =
    totalPagesFromApi !== null && totalPagesFromApi > 0
      ? Math.round(totalPagesFromApi)
      : Math.max(1, Math.ceil(total / limit));
  const page = Math.min(
    Math.max(1, Math.round(pageFromApi ?? requestedPage)),
    Math.max(1, totalPages)
  );

  const entries = itemList
    .map((item, index) => normalizeEntry(item, (page - 1) * limit + index + 1))
    .filter((entry): entry is ShortlistEntry => entry !== null);

  return { entries, page, limit, total, totalPages, status, generatedAt, message };
}

// ---------------------------------------------------------------------------
// Presentation pieces
// ---------------------------------------------------------------------------

function scoreTone(score: number): { ring: string; chip: string; label: string } {
  if (score >= 85)
    return { ring: "text-green-600", chip: "bg-green-500/10 text-green-600", label: "Excellent match" };
  if (score >= 70)
    return { ring: "text-emerald-600", chip: "bg-emerald-500/10 text-emerald-600", label: "Strong match" };
  if (score >= 50)
    return { ring: "text-amber-600", chip: "bg-amber-500/10 text-amber-600", label: "Moderate match" };
  return { ring: "text-red-600", chip: "bg-red-500/10 text-red-600", label: "Weak match" };
}

function ScoreRing({ score }: { score: number | null }) {
  const size = 64;
  const stroke = 6;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const filled = score === null ? 0 : (score / 100) * circumference;
  const tone = score === null ? null : scoreTone(score);

  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={score === null ? "No score available" : `Match score ${score} out of 100`}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          style={{ stroke: "hsl(var(--muted))" }}
        />
        {score !== null && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={stroke}
            strokeLinecap="round"
            stroke="currentColor"
            strokeDasharray={`${filled} ${circumference}`}
            className={tone?.ring}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-lg font-bold leading-none">{score === null ? "—" : score}</span>
        <span className="mt-0.5 text-[10px] leading-none text-muted-foreground">/ 100</span>
      </div>
    </div>
  );
}

function RankBadge({ rank }: { rank: number }) {
  const tone =
    rank === 1
      ? "bg-amber-500/15 text-amber-700 dark:text-amber-400"
      : rank === 2
        ? "bg-slate-500/15 text-slate-600 dark:text-slate-300"
        : rank === 3
          ? "bg-orange-500/15 text-orange-700 dark:text-orange-400"
          : "bg-muted text-muted-foreground";
  return (
    <span
      className={`inline-flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full px-1.5 text-xs font-bold ${tone}`}
      aria-label={`Rank ${rank}`}
    >
      #{rank}
    </span>
  );
}

const MAX_CHIPS = 10;

function SkillChips({
  title,
  skills,
  variant,
}: {
  title: string;
  skills: string[];
  variant: "matched" | "missing";
}) {
  if (skills.length === 0) return null;
  const shown = skills.slice(0, MAX_CHIPS);
  const hiddenCount = skills.length - shown.length;
  const chipCls =
    variant === "matched"
      ? "bg-green-500/10 text-green-700 dark:text-green-400"
      : "bg-red-500/10 text-red-700 dark:text-red-400";
  const Icon = variant === "matched" ? Check : X;

  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{title}</p>
      <ul className="mt-1.5 flex flex-wrap gap-1.5" aria-label={title}>
        {shown.map((skill) => (
          <li
            key={skill}
            className={`inline-flex max-w-full items-center gap-1 break-words rounded-full px-2.5 py-0.5 text-left text-xs font-medium ${chipCls}`}
          >
            <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
            {skill}
          </li>
        ))}
        {hiddenCount > 0 && (
          <li className="inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
            +{hiddenCount} more
          </li>
        )}
      </ul>
    </div>
  );
}

function BreakdownBars({ breakdown }: { breakdown: BreakdownItem[] }) {
  if (breakdown.length === 0) return null;
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        Score breakdown
      </p>
      <ul className="mt-2 space-y-2">
        {breakdown.map((item) => (
          <li
            key={item.label}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 text-sm sm:grid-cols-[9rem_minmax(0,1fr)_2.5rem] sm:gap-y-0"
          >
            <span className="min-w-0 break-words text-muted-foreground">
              {item.label}
              {item.weightPercent !== null && (
                <span className="text-xs"> · {item.weightPercent}% weight</span>
              )}
            </span>
            <div
              className="order-3 col-span-2 h-1.5 overflow-hidden rounded-full bg-muted sm:order-none sm:col-span-1"
              role="progressbar"
              aria-label={`${item.label} score`}
              aria-valuenow={item.percent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-500"
                style={{ width: `${item.percent}%` }}
              />
            </div>
            <span className="order-2 text-right text-xs font-medium tabular-nums sm:order-none">
              {item.percent}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function EntryCard({ entry, rank }: { entry: ShortlistEntry; rank: number }) {
  const tone = entry.score === null ? null : scoreTone(entry.score);

  return (
    <Card>
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-start gap-3 sm:gap-4">
          <div className="flex min-w-0 flex-1 items-start gap-2 sm:gap-3">
            <RankBadge rank={rank} />
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
              {initials(entry.name)}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {entry.applicationId ? (
                  <Link
                    href={`/recruiter/applications/${entry.applicationId}`}
                    className="break-words font-semibold hover:underline"
                  >
                    {entry.name}
                  </Link>
                ) : (
                  <span className="break-words font-semibold">{entry.name}</span>
                )}
                {entry.status && <Pill text={entry.status} />}
                {entry.insufficientData ? (
                  <span className="inline-block rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-600">
                    Insufficient data
                  </span>
                ) : (
                  tone && (
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${tone.chip}`}
                    >
                      {entry.recommendation ?? tone.label}
                    </span>
                  )
                )}
              </div>
              {entry.headline && (
                <p className="mt-0.5 break-words text-sm leading-snug text-muted-foreground">{entry.headline}</p>
              )}
              {entry.applicationId && (
                <Button asChild size="sm" variant="outline" className="mt-2">
                  <Link href={`/recruiter/applications/${entry.applicationId}`}>View applicant</Link>
                </Button>
              )}
            </div>
          </div>
          <ScoreRing score={entry.score} />
        </div>

        {(entry.explanation || entry.matched.length > 0 || entry.missing.length > 0 || entry.breakdown.length > 0) && (
          <div className="mt-4 space-y-4 border-t pt-4">
            {entry.explanation && (
              <p className="whitespace-pre-line break-words text-sm leading-relaxed text-muted-foreground">
                {entry.explanation}
              </p>
            )}
            {entry.insufficientData && !entry.explanation && (
              <p className="text-sm text-muted-foreground">
                Not enough profile or application data to score this candidate yet.
              </p>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <SkillChips title="Matched skills" skills={entry.matched} variant="matched" />
              <SkillChips title="Missing skills" skills={entry.missing} variant="missing" />
            </div>
            <BreakdownBars breakdown={entry.breakdown} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function BoardSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading AI shortlist">
      {[0, 1, 2].map((index) => (
        <Card key={index}>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <Skeleton className="h-7 w-7 rounded-full" />
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-full max-w-56" />
              </div>
              <Skeleton className="h-16 w-16 rounded-full" />
            </div>
            <div className="mt-4 space-y-2 border-t pt-4">
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Board
// ---------------------------------------------------------------------------

export function AiShortlistBoard({
  jobId,
  canRun = true,
}: {
  jobId: string;
  /** Hide the Run / Re-run actions for read-only roles. */
  canRun?: boolean;
}) {
  const [data, setData] = useState<ShortlistBoardData | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  // Outcome of the last run this session, for states the ranked page alone
  // cannot express (still running, nobody scoreable, partial failures).
  const [runNotice, setRunNotice] = useState<{
    kind: "running" | "insufficient_data" | "partial" | "failed";
    message: string;
  } | null>(null);
  const requestSeq = useRef(0);

  const load = useCallback(async () => {
    if (!jobId) return;
    const seq = ++requestSeq.current;
    setLoading(true);
    setError(null);
    try {
      const result = await getAiShortlist(jobId, page, PAGE_SIZE);
      if (requestSeq.current !== seq) return;
      setData(normalizeBoard(result, page));
    } catch (err) {
      if (requestSeq.current !== seq) return;
      setError(getErrorMessage(err));
    } finally {
      if (requestSeq.current === seq) setLoading(false);
    }
  }, [jobId, page, reloadKey]);

  useEffect(() => {
    void load();
  }, [load]);

  // A new job starts from page 1 with a fresh board.
  useEffect(() => {
    setData(null);
    setPage(1);
    setError(null);
    setRunNotice(null);
  }, [jobId]);

  const handleRun = useCallback(async () => {
    if (!jobId || running) return;
    setRunning(true);
    setError(null);
    try {
      // Re-running re-scores everyone, so stale scores never survive a
      // job edit; the run record itself carries counts, not the board.
      const run = await runAiShortlist(jobId, { force: true });
      const runStatus = (run.status ?? "").toUpperCase();
      const scored = run.scoredCount ?? null;
      const skipped = run.skippedCount ?? null;
      const failed = run.failedCount ?? null;

      if (runStatus === "FAILED") {
        setRunNotice({
          kind: "failed",
          message: "The AI shortlist run failed. Please try again in a moment.",
        });
        toast.error("AI shortlist run failed");
        return;
      }
      if (runStatus === "RUNNING" || runStatus === "QUEUED" || runStatus === "PENDING") {
        setRunNotice({
          kind: "running",
          message: "The AI shortlist is being generated. Check back in a moment.",
        });
        toast.success("AI shortlist run started");
        return;
      }
      if (scored === 0 && (skipped ?? 0) > 0) {
        setRunNotice({
          kind: "insufficient_data",
          message:
            "No applicant had enough profile or application data to score yet. Add skills and experience details, then run the shortlist again.",
        });
      } else if (runStatus === "PARTIAL" || (failed ?? 0) > 0 || (skipped ?? 0) > 0) {
        setRunNotice({
          kind: "partial",
          message: `Ranked ${scored ?? 0} ${scored === 1 ? "candidate" : "candidates"}${
            (skipped ?? 0) > 0 ? `, skipped ${skipped} with insufficient data` : ""
          }${(failed ?? 0) > 0 ? `, ${failed} could not be scored` : ""}.`,
        });
      } else {
        setRunNotice(null);
      }
      toast.success(
        scored !== null
          ? `AI shortlist updated — ${scored} ${scored === 1 ? "candidate" : "candidates"} ranked`
          : "AI shortlist updated"
      );
      // Refetch the ranked page from the top.
      setPage(1);
      setReloadKey((key) => key + 1);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setRunning(false);
    }
  }, [jobId, running]);

  const view = data;
  const status = view?.status ?? null;
  const isRunningStatus =
    runNotice?.kind === "running" ||
    status === "running" ||
    status === "queued" ||
    status === "processing" ||
    status === "pending";
  const entriesAllInsufficient =
    (view?.entries.length ?? 0) > 0 && (view?.entries.every((entry) => entry.insufficientData) ?? false);
  const isInsufficient =
    status === "insufficient_data" || runNotice?.kind === "insufficient_data" || entriesAllInsufficient;
  const hasRun =
    runNotice !== null ||
    Boolean(view?.generatedAt) ||
    (status !== null && status !== "not_run" && status !== "empty" && status !== "idle") ||
    (view?.total ?? 0) > 0;
  const entries = view?.entries ?? [];
  const from = !view || view.total === 0 ? 0 : (view.page - 1) * view.limit + 1;
  const to = view ? Math.min(view.page * view.limit, view.total) : 0;

  const runButton = (label: string, size: "sm" | "default" = "sm") =>
    canRun ? (
      <Button type="button" size={size} className="w-full sm:w-auto" onClick={() => void handleRun()} disabled={running || loading || isRunningStatus}>
        {running ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Running…
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4" aria-hidden="true" /> {label}
          </>
        )}
      </Button>
    ) : null;

  return (
    <section aria-label="AI shortlist" className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-semibold leading-tight">AI shortlist</h2>
            <p className="text-sm text-muted-foreground">
              Applicants ranked by match score for this role. {CREDIT}.
            </p>
            {view?.generatedAt && (
              <p className="mt-0.5 text-xs text-muted-foreground">
                Last run {formatDateTime(view.generatedAt)}
                {view.total > 0 &&
                  ` · ${view.total} ${view.total === 1 ? "candidate" : "candidates"} ranked`}
              </p>
            )}
          </div>
        </div>
        {hasRun && entries.length > 0 && !loading && !error && runButton("Re-run shortlist")}
      </div>

      {loading && !view ? (
        <BoardSkeleton />
      ) : error && !view ? (
        <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : isRunningStatus && entries.length === 0 ? (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-5 text-sm text-muted-foreground"
          aria-live="polite"
        >
          <span className="inline-flex items-center gap-2.5">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            The AI shortlist is being generated. Check back in a moment.
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={() => setReloadKey((key) => key + 1)}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Refresh
          </Button>
        </div>
      ) : isInsufficient && entries.length === 0 ? (
        <div className="rounded-xl border border-dashed border-amber-500/40 bg-amber-500/5 p-6 text-center sm:p-10">
          <AlertCircle className="mx-auto h-8 w-8 text-amber-600" aria-hidden="true" />
          <h3 className="mt-3 font-semibold">Not enough data to rank candidates yet</h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            {runNotice?.message ??
              view?.message ??
              "This job needs more applicant detail — skills, experience or application answers — before a reliable shortlist can be generated."}
          </p>
          {canRun && <div className="mt-4 flex justify-center">{runButton("Run again", "default")}</div>}
          <p className="mt-4 text-xs text-muted-foreground">{CREDIT}</p>
        </div>
      ) : entries.length === 0 ? (
        <div className="rounded-xl border border-dashed p-6 text-center sm:p-10">
          <Sparkles className="mx-auto h-8 w-8 text-primary" aria-hidden="true" />
          <h3 className="mt-3 font-semibold">
            {hasRun ? "No candidates were ranked" : "No AI shortlist yet"}
          </h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            {hasRun
              ? (runNotice?.message ??
                view?.message ??
                "The last run did not rank any applicants for this role. Run it again once new applications arrive.")
              : "Run the AI shortlist to rank this job's applicants by skill match, experience and application strength."}
          </p>
          {canRun ? (
            <div className="mt-4 flex justify-center">
              {runButton(hasRun ? "Run shortlist again" : "Run AI shortlist", "default")}
            </div>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">
              Your role can view the shortlist once a recruiter runs it.
            </p>
          )}
          <p className="mt-4 text-xs text-muted-foreground">{CREDIT}</p>
        </div>
      ) : (
        <>
          {isInsufficient && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm text-amber-700 dark:text-amber-400"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {view?.message ??
                  "Some candidates could not be scored reliably because their profile or application data is incomplete."}
              </span>
            </div>
          )}
          {(runNotice?.kind === "partial" || runNotice?.kind === "failed") && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm text-amber-700 dark:text-amber-400"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{runNotice.message}</span>
            </div>
          )}
          {error && <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />}

          <ol
            className={`space-y-3 ${running || loading ? "pointer-events-none opacity-60" : ""}`}
            aria-busy={running || loading}
            aria-label="Ranked candidates"
          >
            {entries.map((entry, index) => (
              <li key={entry.key}>
                <EntryCard
                  entry={entry}
                  rank={entry.rank ?? (view ? (view.page - 1) * view.limit + index + 1 : index + 1)}
                />
              </li>
            ))}
          </ol>

          {view && (
            <div className="flex flex-col gap-3 text-sm text-muted-foreground sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <span>
                Showing {from}–{to} of {view.total}{" "}
                {view.total === 1 ? "candidate" : "candidates"}
              </span>
              {view.totalPages > 1 && (
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={view.page <= 1 || loading || running}
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                  >
                    Previous
                  </Button>
                  <span aria-live="polite">
                    Page {view.page} of {view.totalPages}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={view.page >= view.totalPages || loading || running}
                    onClick={() => setPage((current) => current + 1)}
                  >
                    Next
                  </Button>
                </div>
              )}
            </div>
          )}

          <p className="text-xs text-muted-foreground">
            Scores are a ranking guide, not a hiring decision — review each applicant before
            moving them forward. {CREDIT}.
          </p>
        </>
      )}
    </section>
  );
}

export default AiShortlistBoard;
