import { api } from "./http";

// ---------------------------------------------------------------------------
// AI features API client (candidate summary, interview assistant, pipeline
// insights)
//
// Same transport as lib/ai-shortlist.ts: `api` in ./http sends the bearer
// token and `x-organization-id`, refreshes an expired token once, and
// unwraps the backend envelope `{ success, message, data }`, so each call
// below resolves to the backend's `data` payload.
//
// Backend contract (ai-shortlisting module, ai-features.service.ts). Every
// endpoint is DB-derived by id only — the client never sends candidate
// data — and answers even without an AI key, labelling the result with
// `source`: "gemini" (AI-generated), "rule" (deterministic rule result,
// no AI configured) or "rule_fallback" (AI configured but unavailable).
//   POST /applications/:id/ai-candidate-summary   body (strict): {}
//     data: { applicationId, jobId, summary, keyStrengths, watchPoints,
//             matchedSkills, missingSkills, source }
//   POST /interviews/:id/ai-questions             body (strict): { count }
//     data: { interviewId, applicationId, jobId,
//             questions: [{ question, focus, whatGoodLooksLike }], source }
//   POST /interviews/:id/ai-feedback-summary      body (strict): {}
//     data: { interviewId, applicationId, jobId, summary, strengths,
//             concerns, recommendation, evaluationCount, averageRating,
//             source }
//   GET  /jobs/:id/ai-shortlist/insights
//     data: { jobId, jobTitle, totalApplications,
//             stages: [{ stage, count, avgCurrentAgeDays }],
//             bottleneck: StageInsight | null,
//             scoreDistribution: { scored, insufficientData, unscored,
//               avgScore, buckets: [{ range, count }] },
//             topMissingSkills: [{ skill, count }], summary,
//             source: "rule" }
// ---------------------------------------------------------------------------

export type AiFeatureSource = "gemini" | "rule" | "rule_fallback";

/** Neutral, user-facing label for where a result came from. */
export function aiFeatureSourceLabel(source: AiFeatureSource | string | null | undefined): string {
  switch (source) {
    case "gemini":
      return "AI-generated";
    case "rule_fallback":
      return "Rule-based (AI unavailable)";
    default:
      return "Rule-based";
  }
}

export type AiCandidateSummary = {
  applicationId: string;
  jobId: string;
  summary: string;
  keyStrengths: string[];
  watchPoints: string[];
  matchedSkills: string[];
  missingSkills: string[];
  source: AiFeatureSource;
};

export type AiInterviewQuestion = {
  question: string;
  focus: string;
  whatGoodLooksLike: string;
};

export type AiInterviewQuestions = {
  interviewId: string;
  applicationId: string;
  jobId: string;
  questions: AiInterviewQuestion[];
  source: AiFeatureSource;
};

export type AiFeedbackRecommendation = "strong_yes" | "yes" | "mixed" | "no";

export const AI_FEEDBACK_RECOMMENDATION_LABEL: Record<AiFeedbackRecommendation, string> = {
  strong_yes: "Strong yes",
  yes: "Yes",
  mixed: "Mixed",
  no: "No",
};

export function aiFeedbackRecommendationLabel(
  recommendation: string | null | undefined
): string {
  if (!recommendation) return "—";
  return (
    AI_FEEDBACK_RECOMMENDATION_LABEL[recommendation as AiFeedbackRecommendation] ??
    recommendation
  );
}

export type AiInterviewFeedbackSummary = {
  interviewId: string;
  applicationId: string;
  jobId: string;
  summary: string;
  strengths: string[];
  concerns: string[];
  recommendation: AiFeedbackRecommendation | string;
  evaluationCount: number;
  averageRating: number;
  source: AiFeatureSource;
};

export type AiPipelineStageInsight = {
  stage: string;
  count: number;
  /** Mean days applications have sat in this stage, 1 decimal. */
  avgCurrentAgeDays: number;
};

export type AiPipelineInsights = {
  jobId: string;
  jobTitle: string;
  totalApplications: number;
  stages: AiPipelineStageInsight[];
  /** Slowest non-terminal stage with >= 3 applications, else null. */
  bottleneck: AiPipelineStageInsight | null;
  scoreDistribution: {
    scored: number;
    insufficientData: number;
    unscored: number;
    avgScore: number | null;
    buckets: { range: string; count: number }[];
  };
  topMissingSkills: { skill: string; count: number }[];
  summary: string;
  source: AiFeatureSource;
};

// ---------------------------------------------------------------------------
// Normalisation helpers (defensive, like lib/ai-shortlist.ts: unknown or
// malformed fields become empty/zero states, never invented content)
// ---------------------------------------------------------------------------

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asFiniteNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function asStringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.trim() !== "");
}

function asSource(value: unknown): AiFeatureSource {
  return value === "gemini" || value === "rule_fallback" ? value : "rule";
}

function asStageInsight(value: unknown): AiPipelineStageInsight | null {
  const record = asRecord(value);
  if (!record || typeof record.stage !== "string" || record.stage.trim() === "") return null;
  return {
    stage: record.stage,
    count: asFiniteNumber(record.count) ?? 0,
    avgCurrentAgeDays: asFiniteNumber(record.avgCurrentAgeDays) ?? 0,
  };
}

// ---------------------------------------------------------------------------
// API client
// ---------------------------------------------------------------------------

/**
 * Candidate summary for one application, derived server-side from the
 * profile and the job's skills. Generated on demand (POST); nothing is
 * persisted by the backend, so each call re-derives it.
 */
export async function generateCandidateSummary(
  applicationId: string
): Promise<AiCandidateSummary> {
  const data = await api.post<Record<string, unknown>>(
    `/applications/${encodeURIComponent(applicationId)}/ai-candidate-summary`,
    {}
  );
  return {
    applicationId: asString(data.applicationId) || applicationId,
    jobId: asString(data.jobId),
    summary: asString(data.summary),
    keyStrengths: asStringList(data.keyStrengths),
    watchPoints: asStringList(data.watchPoints),
    matchedSkills: asStringList(data.matchedSkills),
    missingSkills: asStringList(data.missingSkills),
    source: asSource(data.source),
  };
}

/**
 * Interview questions tailored to the job's required skills and the gaps
 * on the candidate profile. `count` is clamped to the backend's 1–20.
 */
export async function generateInterviewQuestions(
  interviewId: string,
  count = 8
): Promise<AiInterviewQuestions> {
  const safeCount = Math.min(20, Math.max(1, Math.round(count) || 8));
  const data = await api.post<Record<string, unknown>>(
    `/interviews/${encodeURIComponent(interviewId)}/ai-questions`,
    { count: safeCount }
  );
  const questions = (Array.isArray(data.questions) ? data.questions : [])
    .map((item) => {
      const record = asRecord(item);
      if (!record) return null;
      const question = asString(record.question).trim();
      if (!question) return null;
      return {
        question,
        focus: asString(record.focus),
        whatGoodLooksLike: asString(record.whatGoodLooksLike),
      };
    })
    .filter((item): item is AiInterviewQuestion => item !== null);
  return {
    interviewId: asString(data.interviewId) || interviewId,
    applicationId: asString(data.applicationId),
    jobId: asString(data.jobId),
    questions,
    source: asSource(data.source),
  };
}

/**
 * Consensus summary of the panel evaluations submitted for an interview.
 * With no evaluations yet the backend still answers (evaluationCount 0),
 * which the UI renders as its empty state.
 */
export async function generateInterviewFeedbackSummary(
  interviewId: string
): Promise<AiInterviewFeedbackSummary> {
  const data = await api.post<Record<string, unknown>>(
    `/interviews/${encodeURIComponent(interviewId)}/ai-feedback-summary`,
    {}
  );
  return {
    interviewId: asString(data.interviewId) || interviewId,
    applicationId: asString(data.applicationId),
    jobId: asString(data.jobId),
    summary: asString(data.summary),
    strengths: asStringList(data.strengths),
    concerns: asStringList(data.concerns),
    recommendation: asString(data.recommendation) || "mixed",
    evaluationCount: asFiniteNumber(data.evaluationCount) ?? 0,
    averageRating: asFiniteNumber(data.averageRating) ?? 0,
    source: asSource(data.source),
  };
}

/**
 * Pipeline insights for a job: stage counts and average time in stage,
 * bottleneck stage, AI score distribution and most-missing skills.
 * Pure server-side computation (source is always "rule").
 */
export async function getPipelineInsights(jobId: string): Promise<AiPipelineInsights> {
  const data = await api.get<Record<string, unknown>>(
    `/jobs/${encodeURIComponent(jobId)}/ai-shortlist/insights`
  );
  const distribution = asRecord(data.scoreDistribution);
  const buckets = (Array.isArray(distribution?.buckets) ? distribution.buckets : [])
    .map((item) => {
      const record = asRecord(item);
      if (!record || typeof record.range !== "string") return null;
      return { range: record.range, count: asFiniteNumber(record.count) ?? 0 };
    })
    .filter((item): item is { range: string; count: number } => item !== null);
  const topMissingSkills = (Array.isArray(data.topMissingSkills) ? data.topMissingSkills : [])
    .map((item) => {
      const record = asRecord(item);
      if (!record || typeof record.skill !== "string" || record.skill.trim() === "") return null;
      return { skill: record.skill, count: asFiniteNumber(record.count) ?? 0 };
    })
    .filter((item): item is { skill: string; count: number } => item !== null);
  return {
    jobId: asString(data.jobId) || jobId,
    jobTitle: asString(data.jobTitle),
    totalApplications: asFiniteNumber(data.totalApplications) ?? 0,
    stages: (Array.isArray(data.stages) ? data.stages : [])
      .map(asStageInsight)
      .filter((item): item is AiPipelineStageInsight => item !== null),
    bottleneck: asStageInsight(data.bottleneck),
    scoreDistribution: {
      scored: asFiniteNumber(distribution?.scored) ?? 0,
      insufficientData: asFiniteNumber(distribution?.insufficientData) ?? 0,
      unscored: asFiniteNumber(distribution?.unscored) ?? 0,
      avgScore: asFiniteNumber(distribution?.avgScore),
      buckets,
    },
    topMissingSkills,
    summary: asString(data.summary),
    source: asSource(data.source),
  };
}
