import { api } from "./http";
import type { ApiPage } from "./recruiter";

// ---------------------------------------------------------------------------
// Domain types (mirror backend interview + evaluation modules)
// ---------------------------------------------------------------------------

export type InterviewMode = "ONSITE" | "VIDEO" | "PHONE";
export type InterviewStatus = "SCHEDULED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";
export type CandidateResponse = "PENDING" | "CONFIRMED" | "DECLINED";
export type RescheduleStatus = "PENDING" | "APPROVED" | "REJECTED";
export type EvaluationFormStatus = "ACTIVE" | "ARCHIVED";
export type EvaluationRecommendation = "STRONG_HIRE" | "HIRE" | "MAYBE" | "NO_HIRE" | "STRONG_NO_HIRE";

export const INTERVIEW_MODES: InterviewMode[] = ["VIDEO", "ONSITE", "PHONE"];
export const INTERVIEW_STATUSES: InterviewStatus[] = ["SCHEDULED", "COMPLETED", "CANCELLED", "NO_SHOW"];

export const INTERVIEW_MODE_LABEL: Record<InterviewMode, string> = {
  VIDEO: "Video call",
  ONSITE: "On-site",
  PHONE: "Phone call",
};

export const INTERVIEW_STATUS_LABEL: Record<InterviewStatus, string> = {
  SCHEDULED: "Scheduled",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  NO_SHOW: "No show",
};

export const CANDIDATE_RESPONSE_LABEL: Record<CandidateResponse, string> = {
  PENDING: "Awaiting response",
  CONFIRMED: "Confirmed",
  DECLINED: "Declined",
};

export const EVALUATION_RECOMMENDATIONS: { value: EvaluationRecommendation; label: string }[] = [
  { value: "STRONG_HIRE", label: "Strong hire" },
  { value: "HIRE", label: "Hire" },
  { value: "MAYBE", label: "Maybe" },
  { value: "NO_HIRE", label: "No hire" },
  { value: "STRONG_NO_HIRE", label: "Strong no hire" },
];

export const EVALUATION_RECOMMENDATION_LABEL: Record<EvaluationRecommendation, string> = {
  STRONG_HIRE: "Strong hire",
  HIRE: "Hire",
  MAYBE: "Maybe",
  NO_HIRE: "No hire",
  STRONG_NO_HIRE: "Strong no hire",
};

export type Person = { id: string; name: string; email: string };

export type InterviewPanelist = { userId: string; user: Person };

export type RescheduleRequest = {
  id: string;
  interviewId?: string;
  organizationId?: string;
  proposedAt: string;
  durationMinutes: number | null;
  reason: string | null;
  status: RescheduleStatus;
  responseNote: string | null;
  createdAt: string;
  respondedAt: string | null;
  requestedBy?: Person | null;
  respondedBy?: Person | null;
};

export type InterviewStatusHistoryRow = {
  id: string;
  fromStatus: InterviewStatus | null;
  toStatus: InterviewStatus;
  changedById?: string | null;
  note: string | null;
  createdAt: string;
};

export type EvaluationCriterion = {
  id: string;
  formId?: string;
  name: string;
  description: string | null;
  maxScore: number;
  weight: number;
  sortOrder: number;
};

export type InterviewEvaluationScore = {
  id?: string;
  criterionId: string;
  score: number;
  comment: string | null;
  criterion: { id: string; name: string; maxScore: number; weight: number; sortOrder: number };
};

export type InterviewEvaluation = {
  id: string;
  organizationId?: string;
  interviewId: string;
  formId: string;
  evaluatorId: string;
  recommendation: EvaluationRecommendation;
  overallRating: number;
  strengths: string | null;
  weaknesses: string | null;
  comments: string | null;
  submittedAt: string;
  evaluator: Person;
  form: { id: string; title: string };
  scores: InterviewEvaluationScore[];
};

export type RecruiterInterview = {
  id: string;
  organizationId: string;
  applicationId: string;
  interviewerId: string;
  createdById: string;
  title: string;
  mode: InterviewMode;
  scheduledAt: string;
  durationMinutes: number;
  timezone: string;
  location: string | null;
  notes: string | null;
  status: InterviewStatus;
  candidateResponse: CandidateResponse;
  completedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
  interviewer?: Person;
  createdBy?: Person;
  application?: { id: string; jobId: string; candidateId: string; status: string };
  panelists: InterviewPanelist[];
  statusHistory?: InterviewStatusHistoryRow[];
  rescheduleRequests?: RescheduleRequest[];
  evaluations?: InterviewEvaluation[];
};

export type EvaluationSummary = {
  interview: {
    id: string;
    organizationId: string;
    applicationId: string;
    title: string;
    status: InterviewStatus;
    scheduledAt: string;
    completedAt: string | null;
    interviewer: Person;
    application: {
      id: string;
      status: string;
      job: { id: string; title: string };
      candidate: { id: string; fullName: string; email: string };
    };
  };
  evaluationCount: number;
  averageOverallRating: number | null;
  recommendationCounts: Record<string, number>;
  consensusRecommendation: EvaluationRecommendation | null;
  criteria: {
    criterionId: string;
    criterionName: string;
    formId: string;
    formTitle: string;
    maxScore: number;
    weight: number;
    scoreCount: number;
    averageScore: number;
    highestScore: number;
    lowestScore: number;
    averagePercent: number;
  }[];
  panel: {
    total: number;
    submitted: number;
    pending: number;
    members: {
      userId: string;
      user: Person;
      submitted: boolean;
      evaluationId: string | null;
      submittedAt: string | null;
      recommendation: EvaluationRecommendation | null;
    }[];
  };
};

export type EvaluationForm = {
  id: string;
  organizationId: string;
  jobId: string | null;
  createdById: string;
  title: string;
  description: string | null;
  status: EvaluationFormStatus;
  createdAt: string;
  updatedAt: string;
  criteria: EvaluationCriterion[];
};

export type OrganizationMember = {
  id: string;
  organizationId?: string;
  userId: string;
  role: string;
  user: { id: string; name: string; email: string; status?: string };
};

export type InterviewQuery = {
  page?: number;
  limit?: number;
  applicationId?: string;
  interviewerId?: string;
  status?: InterviewStatus;
  from?: string;
  to?: string;
};

export type CreateInterviewInput = {
  applicationId: string;
  interviewerId: string;
  panelistIds?: string[];
  title: string;
  mode: InterviewMode;
  scheduledAt: string;
  durationMinutes: number;
  timezone: string;
  location?: string;
  notes?: string;
};

export type UpdateInterviewInput = {
  interviewerId?: string;
  panelistIds?: string[];
  title?: string;
  mode?: InterviewMode;
  scheduledAt?: string;
  durationMinutes?: number;
  timezone?: string;
  location?: string | null;
  notes?: string | null;
};

export type EvaluationFormInput = {
  title: string;
  description?: string | null;
  jobId?: string | null;
  status?: EvaluationFormStatus;
  criteria: {
    name: string;
    description?: string;
    maxScore: number;
    weight: number;
  }[];
};

export type SubmitEvaluationInput = {
  formId: string;
  recommendation: EvaluationRecommendation;
  overallRating: number;
  strengths?: string;
  weaknesses?: string;
  comments?: string;
  scores: { criterionId: string; score: number; comment?: string }[];
};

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

export async function listInterviews(query: InterviewQuery = {}): Promise<ApiPage<RecruiterInterview>> {
  const qs = buildQuery({
    page: query.page ?? 1,
    limit: query.limit ?? 10,
    applicationId: query.applicationId,
    interviewerId: query.interviewerId,
    status: query.status,
    from: query.from,
    to: query.to,
  });
  return api.get<ApiPage<RecruiterInterview>>(`/interviews${qs}`);
}

export async function getInterview(id: string): Promise<RecruiterInterview> {
  const data = await api.get<{ interview: RecruiterInterview }>(`/interviews/${encodeURIComponent(id)}`);
  return data.interview;
}

export async function createInterview(input: CreateInterviewInput): Promise<RecruiterInterview> {
  const data = await api.post<{ interview: RecruiterInterview }>("/interviews", input);
  return data.interview;
}

export async function updateInterview(id: string, input: UpdateInterviewInput): Promise<RecruiterInterview> {
  const data = await api.patch<{ interview: RecruiterInterview }>(
    `/interviews/${encodeURIComponent(id)}`,
    input
  );
  return data.interview;
}

export async function changeInterviewStatus(
  id: string,
  input: { status: "COMPLETED" | "CANCELLED" | "NO_SHOW"; note?: string }
): Promise<RecruiterInterview> {
  const payload: { status: "COMPLETED" | "CANCELLED" | "NO_SHOW"; note?: string } = { status: input.status };
  if (input.note?.trim()) payload.note = input.note.trim();
  const data = await api.post<{ interview: RecruiterInterview }>(
    `/interviews/${encodeURIComponent(id)}/status`,
    payload
  );
  return data.interview;
}

export async function listRescheduleRequests(interviewId: string): Promise<RescheduleRequest[]> {
  const data = await api.get<{ items: RescheduleRequest[] }>(
    `/interviews/${encodeURIComponent(interviewId)}/reschedule-requests`
  );
  return data.items;
}

export async function respondRescheduleRequest(
  interviewId: string,
  requestId: string,
  input: { status: "APPROVED" | "REJECTED"; responseNote?: string }
): Promise<RescheduleRequest> {
  const payload: { status: "APPROVED" | "REJECTED"; responseNote?: string } = { status: input.status };
  if (input.responseNote?.trim()) payload.responseNote = input.responseNote.trim();
  const data = await api.post<{ rescheduleRequest: RescheduleRequest }>(
    `/interviews/${encodeURIComponent(interviewId)}/reschedule-requests/${encodeURIComponent(requestId)}/respond`,
    payload
  );
  return data.rescheduleRequest;
}

export async function getInterviewEvaluationSummary(interviewId: string): Promise<EvaluationSummary> {
  const data = await api.get<{ summary: EvaluationSummary }>(
    `/interviews/${encodeURIComponent(interviewId)}/evaluations/summary`
  );
  return data.summary;
}

export async function listInterviewEvaluations(interviewId: string): Promise<InterviewEvaluation[]> {
  const data = await api.get<{ evaluations: InterviewEvaluation[] }>(
    `/interviews/${encodeURIComponent(interviewId)}/evaluations`
  );
  return data.evaluations;
}

export async function submitInterviewEvaluation(
  interviewId: string,
  input: SubmitEvaluationInput
): Promise<InterviewEvaluation> {
  const data = await api.post<{ evaluation: InterviewEvaluation }>(
    `/interviews/${encodeURIComponent(interviewId)}/evaluations`,
    input
  );
  return data.evaluation;
}

export async function listEvaluationForms(
  query: { page?: number; limit?: number; jobId?: string; status?: EvaluationFormStatus } = {}
): Promise<ApiPage<EvaluationForm>> {
  const qs = buildQuery({
    page: query.page ?? 1,
    limit: query.limit ?? 20,
    jobId: query.jobId,
    status: query.status,
  });
  return api.get<ApiPage<EvaluationForm>>(`/evaluation-forms${qs}`);
}

export async function createEvaluationForm(input: EvaluationFormInput): Promise<EvaluationForm> {
  const data = await api.post<{ form: EvaluationForm }>("/evaluation-forms", input);
  return data.form;
}

export async function updateEvaluationForm(id: string, input: Partial<EvaluationFormInput>): Promise<EvaluationForm> {
  const data = await api.patch<{ form: EvaluationForm }>(`/evaluation-forms/${encodeURIComponent(id)}`, input);
  return data.form;
}

export async function listOrganizationMembers(organizationId: string): Promise<OrganizationMember[]> {
  const data = await api.get<{ members: OrganizationMember[] }>(
    `/organizations/${encodeURIComponent(organizationId)}/members`
  );
  return data.members;
}

// ---------------------------------------------------------------------------
// Permissions (mirror backend role rules; the server remains the enforcement point)
// ---------------------------------------------------------------------------

export const INTERVIEWER_CAPABLE_ROLES = [
  "ORGANIZATION_ADMIN",
  "SUPER_ADMIN",
  "RECRUITER",
  "HR",
  "HIRING_MANAGER",
  "INTERVIEWER",
];

export function canManageInterviews(backendRole: string): boolean {
  return ["ORGANIZATION_ADMIN", "SUPER_ADMIN", "RECRUITER", "HR", "HIRING_MANAGER"].includes(backendRole);
}

export function canManageEvaluationForms(backendRole: string): boolean {
  return canManageInterviews(backendRole);
}

export function canActOnInterview(
  backendRole: string,
  userId: string | undefined,
  interview: Pick<RecruiterInterview, "interviewerId" | "panelists">
): boolean {
  if (canManageInterviews(backendRole)) return true;
  if (backendRole !== "INTERVIEWER" || !userId) return false;
  return interview.interviewerId === userId || interview.panelists.some((panelist) => panelist.userId === userId);
}

export function eligibleInterviewers(members: OrganizationMember[]): OrganizationMember[] {
  return members.filter(
    (member) =>
      INTERVIEWER_CAPABLE_ROLES.includes(member.role) &&
      (!member.user.status || member.user.status === "ACTIVE")
  );
}

// ---------------------------------------------------------------------------
// Timezone-aware scheduling helpers
// ---------------------------------------------------------------------------

export function browserTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

export const TIMEZONES = [
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Europe/Paris",
  "Asia/Kolkata",
  "Asia/Dhaka",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Australia/Sydney",
];

export function timezoneOptions(current?: string | null): string[] {
  const set = new Set<string>([browserTimeZone(), ...TIMEZONES]);
  if (current) set.add(current);
  return [...set];
}

function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

/** Interprets a `datetime-local` value ("YYYY-MM-DDTHH:mm") in the given IANA timezone and returns a UTC ISO string. */
export function zonedInputToIso(localValue: string, timeZone: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(localValue);
  if (!match) return null;
  const [year, month, day, hour, minute] = match.slice(1).map(Number);
  if (!isValidTimeZone(timeZone)) return null;
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute);
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const offsetAt = (timestamp: number) => {
    const parts = formatter.formatToParts(new Date(timestamp));
    const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);
    const wallAsUtc = Date.UTC(
      get("year"),
      get("month") - 1,
      get("day"),
      get("hour") % 24,
      get("minute"),
      get("second")
    );
    return wallAsUtc - timestamp;
  };
  let timestamp = utcGuess - offsetAt(utcGuess);
  timestamp = utcGuess - offsetAt(timestamp);
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** Formats a UTC ISO instant as a `datetime-local` value ("YYYY-MM-DDTHH:mm") in the given IANA timezone. */
export function isoToZonedInput(iso: string | null | undefined, timeZone: string): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const zone = isValidTimeZone(timeZone) ? timeZone : browserTimeZone();
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      hour12: false,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).formatToParts(date);
    const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
    const hour = get("hour") === "24" ? "00" : get("hour");
    return `${get("year")}-${get("month")}-${get("day")}T${hour}:${get("minute")}`;
  } catch {
    return "";
  }
}

export function formatInterviewDateTime(iso: string | null | undefined, timeZone?: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  const options: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeStyle: "short" };
  if (timeZone && isValidTimeZone(timeZone)) options.timeZone = timeZone;
  try {
    return date.toLocaleString(undefined, options);
  } catch {
    return date.toLocaleString();
  }
}

export function timezoneLabel(timeZone: string | null | undefined): string {
  if (!timeZone) return "UTC";
  return timeZone.replace(/_/g, " ");
}

export function isInterviewInFuture(iso: string): boolean {
  const date = new Date(iso);
  return !Number.isNaN(date.getTime()) && date.getTime() > Date.now();
}
