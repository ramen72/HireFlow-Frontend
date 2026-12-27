import { ApiError, api, getErrorMessage } from "./http";
import {
  changeApplicationStage,
  type ApiPage,
  type ApplicationStatus,
  type Pagination,
  type RecruiterApplication,
  type RecruiterCandidate,
  type RecruiterResume,
} from "./recruiter";

// ---------------------------------------------------------------------------
// AI shortlist API client
//
// Auth and organization context are handled by `api` in ./http exactly like
// every other recruiter client: it sends `Authorization: Bearer <accessToken>`
// and `x-organization-id` (when an organization is active), includes
// credentials, transparently refreshes an expired access token once, and
// unwraps the backend envelope `{ success, message, data }` — so every
// `api.get`/`api.post` below resolves to the backend's `data` payload.
//
// Backend contract (ai-shortlisting module) -> frontend mapping done here:
//   POST /jobs/:id/ai-shortlist/run        201
//     body (strict): { applicationIds?: string[] } — no `force` field exists;
//     a run always re-scores every active application (or the given subset).
//     data: { jobId, modelVersion, total, scored, insufficientData, items }
//   GET  /jobs/:id/ai-shortlist?page&limit
//     data: { job: { id, title }, items, pagination }
//     item: { rank: number | null,
//             application: { id, status, createdAt, candidate },
//             aiScore: BackendAiScore | null }
//   GET  /applications/:id/ai-score
//     data: { applicationId, jobId, aiScore: BackendAiScore | null }
//   POST /applications/:id/ai-score/feedback
//     body (strict): { feedback?: string | null, overrideScore?: number | null }
//     data: { aiScore: BackendAiScore }  (the updated score row; there is no
//     separate feedback record on the backend)
//
// BackendAiScore fields: id, organizationId, jobId, applicationId,
// createdById, status ("scored" | "insufficient_data"), score,
// overrideScore, effectiveScore (override ?? score), breakdown,
// matchedSkills, missingSkills, explanation, feedback, modelVersion, source,
// createdAt, updatedAt.
//
// Mapping rules:
//   overallScore = effectiveScore, summary = explanation, model = modelVersion.
//   `insufficient_data` rows (and never-scored applications) map to
//   `aiScore: null` — never a fake 0 — which is what the board, score card
//   and badge already render as their insufficient-data state. The row-level
//   summary/matched/missing/insufficientData fields on RankedApplicant keep
//   the backend explanation visible on the board for those entries.
// Bulk shortlisting reuses the existing stage endpoint via
// `changeApplicationStage` (POST /applications/:id/stage, status SHORTLISTED),
// so stage-transition validation and history stay server-side.
// ---------------------------------------------------------------------------

export type AiRecommendation = "STRONG_MATCH" | "MATCH" | "POSSIBLE_MATCH" | "WEAK_MATCH";

export const AI_RECOMMENDATION_LABEL: Record<AiRecommendation, string> = {
  STRONG_MATCH: "Strong match",
  MATCH: "Match",
  POSSIBLE_MATCH: "Possible match",
  WEAK_MATCH: "Weak match",
};

export function aiRecommendationLabel(recommendation: string | null | undefined): string {
  if (!recommendation) return "—";
  return AI_RECOMMENDATION_LABEL[recommendation as AiRecommendation] ?? recommendation;
}

/** One scored component of the backend breakdown (points out of maxPoints). */
export type AiBreakdownComponent = {
  points: number;
  maxPoints: number;
  /** Nominal weight before redistribution (required 70, preferred 20, experience/profile 10). */
  weight: number;
  ratio: number | null;
};

export type AiScoreBreakdown = {
  required?: AiBreakdownComponent;
  preferred?: AiBreakdownComponent;
  experienceProfile?: AiBreakdownComponent;
};

/**
 * One application's AI evaluation. Scores are 0–100; sub-scores may be absent.
 * Only scored rows become an `AiScore` — insufficient-data / unscored
 * applications are represented by `null` wherever an `AiScore` is expected,
 * so `overallScore` is always a real number here.
 */
export type AiScore = {
  id: string;
  applicationId: string;
  jobId: string;
  organizationId?: string;
  /** Backend `effectiveScore` (recruiter override wins over the model score). */
  overallScore: number;
  skillsScore: number | null;
  experienceScore: number | null;
  /** The backend does not score education separately; always null. */
  educationScore: number | null;
  /** Derived from overallScore bands; the backend sends no recommendation. */
  recommendation: AiRecommendation | string | null;
  /** Backend `explanation`. */
  summary: string | null;
  strengths: string[];
  gaps: string[];
  matchedSkills: string[];
  missingSkills: string[];
  /** Backend `modelVersion`, e.g. "samiulScoreBlend-v1". */
  model: string | null;
  createdAt: string;
  updatedAt: string;
  // Backend fields carried through for explainability / feedback state.
  status?: string;
  /** Raw model score before any recruiter override. */
  score?: number | null;
  effectiveScore?: number | null;
  overrideScore?: number | null;
  explanation?: string | null;
  feedback?: string | null;
  source?: string | null;
  breakdown?: AiScoreBreakdown | null;
  createdById?: string;
};

/** One row of a job's AI ranking, highest score first (rank 1 = best match). */
export type RankedApplicant = {
  /**
   * Backend rank for scored entries. The backend leaves unscored /
   * insufficient-data entries unranked (`rank: null`, listed last); those
   * fall back to their 1-based position in the ranked list so existing
   * consumers that sort/display a numeric rank keep working — the board
   * already renders that same position as the badge for unranked entries.
   */
  rank: number;
  applicationId: string;
  jobId: string;
  status: ApplicationStatus;
  candidate: RecruiterCandidate;
  /** The board endpoint does not include the resume; always null. */
  resume: RecruiterResume | null;
  /** Null when never scored or `insufficient_data` — no invented score. */
  aiScore: AiScore | null;
  /** When the candidate applied. */
  createdAt: string;
  // Row-level copies so insufficient-data entries still show their backend
  // explanation and skill gaps on the board despite `aiScore: null`.
  summary?: string | null;
  explanation?: string | null;
  matchedSkills?: string[];
  missingSkills?: string[];
  insufficientData?: boolean;
};

export type AiShortlistPage = ApiPage<RankedApplicant> & {
  jobId: string;
  job?: { id: string; title: string } | null;
  /**
   * The backend list endpoint does not report a last-run timestamp, so this
   * stays null rather than guessing one from the current page's rows.
   */
  lastRunAt: string | null;
};

export type AiShortlistRunStatus = "RUNNING" | "COMPLETED" | "PARTIAL" | "FAILED";

export type AiShortlistRun = {
  id?: string;
  jobId: string;
  status: AiShortlistRunStatus | string;
  totalApplicants: number | null;
  scoredCount: number | null;
  /** Applications the backend could not score (`insufficientData`). */
  skippedCount: number | null;
  failedCount: number | null;
  startedAt: string | null;
  completedAt: string | null;
  createdAt?: string;
  modelVersion?: string | null;
  insufficientData?: number | null;
  /** Ranked entries returned by the run, mapped like the board list. */
  items?: RankedApplicant[];
};

export type AiFeedbackVerdict = "AGREE" | "DISAGREE";

export type AiFeedbackInput = {
  verdict: AiFeedbackVerdict;
  /** Optional 1–5 rating of how useful/accurate the AI score was. */
  rating?: number;
  comment?: string;
  /** Optional recruiter override for the score (0–100); null clears it. */
  overrideScore?: number | null;
};

export type AiFeedback = {
  id: string;
  applicationId: string;
  aiScoreId: string | null;
  verdict: AiFeedbackVerdict;
  rating: number | null;
  comment: string | null;
  createdById?: string;
  createdAt: string;
  updatedAt?: string;
  /** Feedback string as stored on the backend score row. */
  feedback?: string | null;
  overrideScore?: number | null;
  /** The updated score row returned by the backend, mapped. */
  aiScore?: AiScore | null;
};

export type BulkShortlistResult = {
  succeeded: RecruiterApplication[];
  failed: { applicationId: string; error: string }[];
};

// ---------------------------------------------------------------------------
// Backend payload shapes (the `data` inside the response envelope)
// ---------------------------------------------------------------------------

type BackendAiScore = {
  id: string;
  organizationId: string;
  jobId: string;
  applicationId: string;
  createdById: string;
  status: string;
  score: number | null;
  overrideScore: number | null;
  effectiveScore: number | null;
  breakdown: unknown;
  matchedSkills: string[];
  missingSkills: string[];
  explanation: string | null;
  feedback: string | null;
  modelVersion: string;
  source: string;
  createdAt: string;
  updatedAt: string;
};

type BackendCandidate = {
  id: string;
  fullName: string;
  email: string;
  headline: string | null;
  skills: string[];
  experienceYears: number | null;
};

type BackendRankedItem = {
  rank: number | null;
  application: {
    id: string;
    status: string;
    createdAt: string;
    candidate: BackendCandidate;
  };
  aiScore: BackendAiScore | null;
};

type BackendRunResult = {
  jobId: string;
  modelVersion: string;
  total: number;
  scored: number;
  insufficientData: number;
  items: BackendRankedItem[];
};

// ---------------------------------------------------------------------------
// Mapping helpers
// ---------------------------------------------------------------------------

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asFiniteNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function asStringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.trim() !== "");
}

const round1 = (value: number): number => Math.round(value * 10) / 10;

/** Recommendation band derived from the real score (backend sends none). */
function recommendationFor(score: number): AiRecommendation {
  if (score >= 80) return "STRONG_MATCH";
  if (score >= 60) return "MATCH";
  if (score >= 40) return "POSSIBLE_MATCH";
  return "WEAK_MATCH";
}

function mapBreakdownComponent(value: unknown): AiBreakdownComponent | undefined {
  const record = asRecord(value);
  if (!record) return undefined;
  const points = asFiniteNumber(record.points);
  const maxPoints = asFiniteNumber(record.maxPoints);
  if (points === null || maxPoints === null) return undefined;
  return {
    points,
    maxPoints,
    weight: asFiniteNumber(record.weight) ?? 0,
    ratio: asFiniteNumber(record.ratio),
  };
}

/**
 * Keeps only the three scored components. The stored breakdown also carries
 * ruleScore/aiScore/finalScore/blend bookkeeping, which the board would
 * otherwise render as extra breakdown bars.
 */
function mapBreakdown(value: unknown): AiScoreBreakdown | null {
  const record = asRecord(value);
  if (!record) return null;
  const breakdown: AiScoreBreakdown = {};
  const required = mapBreakdownComponent(record.required);
  const preferred = mapBreakdownComponent(record.preferred);
  const experienceProfile = mapBreakdownComponent(record.experienceProfile);
  if (required) breakdown.required = required;
  if (preferred) breakdown.preferred = preferred;
  if (experienceProfile) breakdown.experienceProfile = experienceProfile;
  return Object.keys(breakdown).length > 0 ? breakdown : null;
}

/** Flat sub-scores for the score card, derived from the real breakdown. */
function subScores(breakdown: AiScoreBreakdown | null, rawBreakdown: unknown) {
  let skillsScore: number | null = null;
  const skillParts = [breakdown?.required, breakdown?.preferred].filter(
    (part): part is AiBreakdownComponent => Boolean(part)
  );
  const skillMax = skillParts.reduce((sum, part) => sum + part.maxPoints, 0);
  if (skillMax > 0) {
    const skillPoints = skillParts.reduce((sum, part) => sum + part.points, 0);
    skillsScore = round1((skillPoints / skillMax) * 100);
  }

  let experienceScore: number | null = null;
  const experienceProfile = breakdown?.experienceProfile;
  if (experienceProfile && experienceProfile.maxPoints > 0) {
    // Prefer the pure experience ratio when the job set a minimum; the
    // component ratio also folds in profile completeness.
    const nested = asRecord(asRecord(rawBreakdown)?.experienceProfile);
    const experienceRatio = asFiniteNumber(asRecord(nested?.experience)?.ratio);
    const ratio = experienceRatio ?? experienceProfile.ratio;
    if (ratio !== null) experienceScore = round1(Math.min(1, Math.max(0, ratio)) * 100);
  }

  return { skillsScore, experienceScore, educationScore: null };
}

/**
 * Maps a backend score row to the frontend `AiScore`, or null when there is
 * no usable score: never scored, `insufficient_data`, or no effective score.
 */
function mapAiScore(raw: BackendAiScore | null | undefined): AiScore | null {
  if (!raw) return null;
  const effectiveScore = asFiniteNumber(raw.effectiveScore) ?? asFiniteNumber(raw.score);
  if (raw.status === "insufficient_data" || effectiveScore === null) return null;

  const breakdown = mapBreakdown(raw.breakdown);
  return {
    id: raw.id,
    applicationId: raw.applicationId,
    jobId: raw.jobId,
    organizationId: raw.organizationId,
    overallScore: effectiveScore,
    ...subScores(breakdown, raw.breakdown),
    recommendation: recommendationFor(effectiveScore),
    summary: raw.explanation ?? null,
    // The backend has no separate strengths/gaps lists; matched/missing
    // skills below carry that information without duplicating it in the UI.
    strengths: [],
    gaps: [],
    matchedSkills: asStringList(raw.matchedSkills),
    missingSkills: asStringList(raw.missingSkills),
    model: raw.modelVersion ?? null,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    status: raw.status,
    score: raw.score ?? null,
    effectiveScore,
    overrideScore: raw.overrideScore ?? null,
    explanation: raw.explanation ?? null,
    feedback: raw.feedback ?? null,
    source: raw.source ?? null,
    breakdown,
    createdById: raw.createdById,
  };
}

function mapRankedItem(
  item: BackendRankedItem,
  jobId: string,
  fallbackRank: number
): RankedApplicant {
  const { application, aiScore: rawScore } = item;
  const candidate = application.candidate;
  return {
    rank: item.rank ?? fallbackRank,
    applicationId: application.id,
    jobId,
    status: application.status as ApplicationStatus,
    candidate: {
      id: candidate.id,
      fullName: candidate.fullName,
      email: candidate.email,
      headline: candidate.headline ?? null,
      skills: asStringList(candidate.skills),
      experienceYears: candidate.experienceYears ?? null,
      // Not provided by the board endpoint; empty means unknown, not a state.
      status: "",
    },
    resume: null,
    aiScore: mapAiScore(rawScore),
    createdAt: application.createdAt,
    summary: rawScore?.explanation ?? null,
    explanation: rawScore?.explanation ?? null,
    matchedSkills: asStringList(rawScore?.matchedSkills),
    missingSkills: asStringList(rawScore?.missingSkills),
    insufficientData: rawScore?.status === "insufficient_data",
  };
}

// ---------------------------------------------------------------------------
// API client
// ---------------------------------------------------------------------------

function buildQuery(query: Record<string, string | number | undefined>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === "") continue;
    params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

/**
 * Runs (or re-runs) AI scoring for every active applicant of a job.
 * The backend has no `force` flag — a run always re-scores — so `force` is
 * accepted for call-site compatibility and not sent (the run body schema is
 * strict and would reject it). Pass `applicationIds` to score a subset.
 */
export async function runAiShortlist(
  jobId: string,
  options: { force?: boolean; applicationIds?: string[] } = {}
): Promise<AiShortlistRun> {
  const payload: { applicationIds?: string[] } = {};
  if (options.applicationIds && options.applicationIds.length > 0) {
    payload.applicationIds = options.applicationIds;
  }
  const data = await api.post<BackendRunResult>(
    `/jobs/${encodeURIComponent(jobId)}/ai-shortlist/run`,
    payload
  );
  const items = (data.items ?? []).map((item, index) =>
    mapRankedItem(item, data.jobId ?? jobId, index + 1)
  );
  return {
    jobId: data.jobId ?? jobId,
    // The run is synchronous: it either completes (possibly with some
    // applicants skipped for insufficient data) or the request fails.
    status: data.insufficientData > 0 ? "PARTIAL" : "COMPLETED",
    totalApplicants: data.total ?? null,
    scoredCount: data.scored ?? null,
    skippedCount: data.insufficientData ?? null,
    failedCount: 0,
    startedAt: null,
    completedAt: null,
    modelVersion: data.modelVersion ?? null,
    insufficientData: data.insufficientData ?? null,
    items,
  };
}

/** Ranked applicants for a job, best AI score first. */
export async function getAiShortlist(
  jobId: string,
  page = 1,
  limit = 20
): Promise<AiShortlistPage> {
  const safePage = Math.max(1, page);
  const safeLimit = Math.min(Math.max(1, limit), 100);
  const qs = buildQuery({ page: safePage, limit: safeLimit });
  const data = await api.get<{
    job: { id: string; title: string };
    items: BackendRankedItem[];
    pagination: Pagination;
  }>(`/jobs/${encodeURIComponent(jobId)}/ai-shortlist${qs}`);
  const resolvedJobId = data.job?.id ?? jobId;
  return {
    jobId: resolvedJobId,
    job: data.job ?? null,
    items: (data.items ?? []).map((item, index) =>
      mapRankedItem(item, resolvedJobId, (safePage - 1) * safeLimit + index + 1)
    ),
    pagination: data.pagination ?? { page: safePage, limit: safeLimit, total: 0, totalPages: 0 },
    lastRunAt: null,
  };
}

/**
 * AI score for one application, or `null` when it has not been scored yet
 * or the latest run found insufficient data to score it.
 */
export async function getApplicationAiScore(applicationId: string): Promise<AiScore | null> {
  try {
    const data = await api.get<{
      applicationId: string;
      jobId: string;
      aiScore: BackendAiScore | null;
    }>(`/applications/${encodeURIComponent(applicationId)}/ai-score`);
    return mapAiScore(data.aiScore);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

/**
 * Records recruiter feedback on an AI score. The backend stores a single
 * feedback string (plus an optional score override) on the score row, so
 * verdict/rating/comment are composed into that string, e.g.
 * "Agree (4/5): Strong React match". Returns the submitted feedback with
 * the updated score row the backend responds with.
 */
export async function submitAiFeedback(
  applicationId: string,
  input: AiFeedbackInput
): Promise<AiFeedback> {
  const rating =
    input.rating !== undefined && Number.isFinite(input.rating)
      ? Math.min(5, Math.max(1, Math.round(input.rating)))
      : null;
  const comment = input.comment?.trim() || null;
  const verdictLabel = input.verdict === "AGREE" ? "Agree" : "Disagree";
  const feedback = [rating !== null ? `${verdictLabel} (${rating}/5)` : verdictLabel, comment]
    .filter(Boolean)
    .join(": ")
    .slice(0, 2000);

  const payload: { feedback: string; overrideScore?: number | null } = { feedback };
  if (input.overrideScore !== undefined) payload.overrideScore = input.overrideScore;

  const data = await api.post<{ aiScore: BackendAiScore }>(
    `/applications/${encodeURIComponent(applicationId)}/ai-score/feedback`,
    payload
  );
  const rawScore = data.aiScore;
  return {
    id: rawScore.id,
    applicationId: rawScore.applicationId ?? applicationId,
    aiScoreId: rawScore.id,
    verdict: input.verdict,
    rating,
    comment,
    createdById: rawScore.createdById,
    // No separate feedback record exists; the score row's updatedAt is when
    // this feedback was recorded.
    createdAt: rawScore.updatedAt ?? rawScore.createdAt,
    updatedAt: rawScore.updatedAt,
    feedback: rawScore.feedback ?? feedback,
    overrideScore: rawScore.overrideScore ?? null,
    aiScore: mapAiScore(rawScore),
  };
}

/**
 * Moves several applications to SHORTLISTED through the existing stage API
 * (`POST /applications/:id/stage`). Partial failures are reported per
 * application instead of rejecting the whole batch, so one invalid
 * transition (e.g. an already-rejected application) cannot block the rest.
 */
export async function bulkShortlist(
  applicationIds: string[],
  note?: string
): Promise<BulkShortlistResult> {
  const uniqueIds = [...new Set(applicationIds.filter(Boolean))];
  const results = await Promise.allSettled(
    uniqueIds.map((id) =>
      changeApplicationStage(id, { status: "SHORTLISTED", note: note?.trim() || undefined })
    )
  );
  const succeeded: RecruiterApplication[] = [];
  const failed: BulkShortlistResult["failed"] = [];
  results.forEach((result, index) => {
    if (result.status === "fulfilled") {
      succeeded.push(result.value);
    } else {
      failed.push({ applicationId: uniqueIds[index], error: getErrorMessage(result.reason) });
    }
  });
  return { succeeded, failed };
}
