import { api } from "./http";

/** pagination shape shared by candidate portal list endpoints */
export type PortalPagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type PortalOrganization = {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
};

/** Profile that owns a resume; also used as `:id` in the profile resume routes. */
export type PortalResume = {
  id: string;
  candidateId: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  checksumSha256: string;
  createdAt: string;
};

export type PortalExperience = {
  id: string;
  candidateId: string;
  company: string;
  title: string;
  location: string | null;
  /** YYYY-MM */
  startDate: string | null;
  /** YYYY-MM */
  endDate: string | null;
  isCurrent: boolean;
  description: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PortalEducation = {
  id: string;
  candidateId: string;
  institution: string;
  degree: string | null;
  fieldOfStudy: string | null;
  /** YYYY-MM */
  startDate: string | null;
  /** YYYY-MM */
  endDate: string | null;
  description: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PortalExperienceInput = {
  company: string;
  title: string;
  location?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  isCurrent?: boolean;
  description?: string | null;
};

export type PortalEducationInput = {
  institution: string;
  degree?: string | null;
  fieldOfStudy?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  description?: string | null;
};

export type ParsedResumeExperience = {
  company: string;
  title: string;
  location?: string;
  startDate?: string | null;
  endDate?: string | null;
  isCurrent?: boolean;
  description?: string;
};

export type ParsedResumeEducation = {
  institution: string;
  degree?: string;
  fieldOfStudy?: string;
  startDate?: string | null;
  endDate?: string | null;
  description?: string;
};

/** Suggestions parsed from a resume; nothing is applied until the candidate confirms. */
export type ParsedResumeDraft = {
  fullName?: string;
  phone?: string;
  location?: string;
  headline?: string;
  summary?: string;
  skills?: string[];
  experienceYears?: number;
  linkedinUrl?: string;
  portfolioUrl?: string;
  experiences?: ParsedResumeExperience[];
  education?: ParsedResumeEducation[];
};

export type PortalParseDraft = {
  id: string;
  candidateId: string;
  resumeId: string | null;
  parser: "DETERMINISTIC" | "AI" | "HYBRID";
  status: "PENDING_REVIEW" | "APPLIED" | "DISMISSED" | "SUPERSEDED";
  draft: ParsedResumeDraft;
  warnings: string[];
  resume: { id: string; originalName: string } | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
};

export const PARSE_DRAFT_PROFILE_FIELDS = [
  "fullName",
  "phone",
  "location",
  "headline",
  "summary",
  "skills",
  "experienceYears",
  "linkedinUrl",
  "portfolioUrl",
] as const;

export type ParseDraftProfileField = (typeof PARSE_DRAFT_PROFILE_FIELDS)[number];

export type ApplyParseDraftInput = {
  profileFields?: ParseDraftProfileField[];
  experienceIndices?: number[];
  educationIndices?: number[];
};

export type ApplyParseDraftResult = {
  profile: PortalProfile;
  applied: {
    profileFields: ParseDraftProfileField[];
    experiences: number;
    education: number;
    skippedExperiences: number;
    skippedEducation: number;
  };
};

export type PortalResumeUploadResult = {
  resume: PortalResume;
  parseDraft: PortalParseDraft | null;
  parseMessage: string | null;
};

/** The authenticated candidate's single platform-wide profile. */
export type PortalProfile = {
  id: string;
  userId: string | null;
  fullName: string;
  email: string;
  phone: string | null;
  location: string | null;
  headline: string | null;
  summary: string | null;
  skills: string[];
  experienceYears: number | null;
  linkedinUrl: string | null;
  portfolioUrl: string | null;
  status: "ACTIVE" | "ARCHIVED" | "DELETED";
  createdAt: string;
  updatedAt: string;
  resumes: PortalResume[];
  experiences: PortalExperience[];
  education: PortalEducation[];
  parseDraft: PortalParseDraft | null;
};

export type PortalProfileUpdate = {
  fullName?: string;
  phone?: string | null;
  location?: string | null;
  headline?: string | null;
  summary?: string | null;
  skills?: string[] | null;
  experienceYears?: number | null;
  linkedinUrl?: string | null;
  portfolioUrl?: string | null;
};

export type PortalApplicationStatus =
  | "APPLIED"
  | "SCREENING"
  | "SHORTLISTED"
  | "INTERVIEW"
  | "OFFER"
  | "HIRED"
  | "REJECTED"
  | "WITHDRAWN";

export type PortalJobSummary = {
  id: string;
  title: string;
  slug: string;
  jobCode?: string | null;
  employmentType: string;
  workplaceType: string;
  experienceLevel: string;
  city: string | null;
  country: string | null;
  /** Omitted from the offer job summary. */
  status?: string;
  organization: PortalOrganization;
};

export type PortalApplicationListItem = {
  id: string;
  organizationId: string;
  jobId: string;
  candidateId: string;
  resumeId: string | null;
  status: PortalApplicationStatus;
  source: string | null;
  hiredAt: string | null;
  rejectedAt: string | null;
  withdrawnAt: string | null;
  createdAt: string;
  updatedAt: string;
  job: PortalJobSummary;
  resume: PortalResume | null;
};

export type PortalRescheduleStatus = "PENDING" | "APPROVED" | "REJECTED";

export type PortalRescheduleRequest = {
  id: string;
  proposedAt: string;
  durationMinutes: number | null;
  reason: string | null;
  status: PortalRescheduleStatus;
  responseNote: string | null;
  createdAt: string;
  respondedAt: string | null;
};

export type PortalInterview = {
  id: string;
  organizationId: string;
  applicationId: string;
  title: string;
  mode: "ONSITE" | "VIDEO" | "PHONE";
  scheduledAt: string;
  durationMinutes: number;
  timezone: string;
  location: string | null;
  status: "SCHEDULED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";
  candidateResponse: "PENDING" | "CONFIRMED" | "DECLINED";
  candidateRespondedAt: string | null;
  candidateResponseNote: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
  interviewer: { id: string; name: string } | null;
  panelists: { userId: string; user: { id: string; name: string } }[];
  rescheduleRequests: PortalRescheduleRequest[];
  application?: {
    id: string;
    status: PortalApplicationStatus;
    job: {
      id: string;
      title: string;
      slug: string;
      organization: PortalOrganization;
    };
  };
};

export type PortalOfferStatus = "DRAFT" | "SENT" | "ACCEPTED" | "DECLINED" | "WITHDRAWN" | "EXPIRED";

export type PortalOfferSummary = {
  id: string;
  title: string;
  employmentType: string;
  salary: string | number;
  currency: string;
  salaryPeriod: string;
  startDate: string;
  expiresAt: string;
  benefits: string | null;
  terms: string | null;
  status: PortalOfferStatus;
  sentAt: string | null;
  respondedAt: string | null;
  acceptedAt: string | null;
  declinedAt: string | null;
  withdrawnAt: string | null;
  expiredAt: string | null;
  declineReason: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PortalOfferEvent = {
  fromStatus: string | null;
  toStatus: string;
  note: string | null;
  createdAt: string;
};

export type PortalOffer = PortalOfferSummary & {
  organizationId: string;
  applicationId: string;
  jobId: string;
  job: PortalJobSummary;
  events: PortalOfferEvent[];
};

export type PortalApplicationDetail = Omit<PortalApplicationListItem, "job"> & {
  job: PortalJobSummary & { description: string | null };
  coverLetter: string | null;
  statusHistory: {
    id: string;
    fromStatus: PortalApplicationStatus | null;
    toStatus: PortalApplicationStatus;
    createdAt: string;
  }[];
  interviews: PortalInterview[];
  offers: PortalOfferSummary[];
};

export type PortalPage<T> = { items: T[]; pagination: PortalPagination };

type ListQuery = { page?: number; limit?: number };
type StatusQuery = ListQuery & { status?: string };

export const TERMINAL_APPLICATION_STATUSES: PortalApplicationStatus[] = ["HIRED", "REJECTED", "WITHDRAWN"];

export function isTerminalApplicationStatus(status: string | null | undefined): boolean {
  return status === "HIRED" || status === "REJECTED" || status === "WITHDRAWN" || status === "DELETED";
}

/** A SENT offer that has not passed its expiry timestamp. */
export function isOfferAwaitingResponse(offer: Pick<PortalOfferSummary, "status" | "expiresAt">): boolean {
  if (offer.status !== "SENT") return false;
  const expires = new Date(offer.expiresAt).getTime();
  return Number.isFinite(expires) && expires > Date.now();
}

function queryString(query: Record<string, string | number | undefined>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

/** Converts an API enum value such as `NO_SHOW` into Title case (`No show`). */
export function formatPortalStatus(value: string | null | undefined): string {
  if (!value) return "";
  const words = value.toLowerCase().replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Human-friendly date/time label using the browser's locale and timezone. */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, { dateStyle: "medium" });
}

// ---------------------------------------------------------------------------
// Profiles & resumes
// ---------------------------------------------------------------------------

export async function listMyProfiles(query: ListQuery = {}): Promise<PortalPage<PortalProfile>> {
  return api.get<PortalPage<PortalProfile>>(`/candidate/profiles${queryString(query)}`);
}

export async function getMyProfile(id: string): Promise<PortalProfile> {
  const data = await api.get<{ profile: PortalProfile }>(`/candidate/profiles/${encodeURIComponent(id)}`);
  return data.profile;
}

export async function updateMyProfile(id: string, input: PortalProfileUpdate): Promise<PortalProfile> {
  const data = await api.patch<{ profile: PortalProfile }>(`/candidate/profiles/${encodeURIComponent(id)}`, input);
  return data.profile;
}

export async function uploadResume(profileId: string, file: File): Promise<PortalResumeUploadResult> {
  const form = new FormData();
  form.append("resume", file);
  return api.post<PortalResumeUploadResult>(`/candidate/profiles/${encodeURIComponent(profileId)}/resumes`, form);
}

export async function downloadResume(profileId: string, resumeId: string): Promise<{ blob: Blob; filename: string | null }> {
  return api.download(
    `/candidate/profiles/${encodeURIComponent(profileId)}/resumes/${encodeURIComponent(resumeId)}/download`
  );
}

export async function createExperience(
  profileId: string,
  input: PortalExperienceInput
): Promise<PortalExperience> {
  const data = await api.post<{ experience: PortalExperience }>(
    `/candidate/profiles/${encodeURIComponent(profileId)}/experiences`,
    input
  );
  return data.experience;
}

export async function updateExperience(
  profileId: string,
  experienceId: string,
  input: Partial<PortalExperienceInput>
): Promise<PortalExperience> {
  const data = await api.patch<{ experience: PortalExperience }>(
    `/candidate/profiles/${encodeURIComponent(profileId)}/experiences/${encodeURIComponent(experienceId)}`,
    input
  );
  return data.experience;
}

export async function deleteExperience(profileId: string, experienceId: string): Promise<void> {
  await api.delete(`/candidate/profiles/${encodeURIComponent(profileId)}/experiences/${encodeURIComponent(experienceId)}`);
}

export async function createEducation(
  profileId: string,
  input: PortalEducationInput
): Promise<PortalEducation> {
  const data = await api.post<{ education: PortalEducation }>(
    `/candidate/profiles/${encodeURIComponent(profileId)}/education`,
    input
  );
  return data.education;
}

export async function updateEducation(
  profileId: string,
  educationId: string,
  input: Partial<PortalEducationInput>
): Promise<PortalEducation> {
  const data = await api.patch<{ education: PortalEducation }>(
    `/candidate/profiles/${encodeURIComponent(profileId)}/education/${encodeURIComponent(educationId)}`,
    input
  );
  return data.education;
}

export async function deleteEducation(profileId: string, educationId: string): Promise<void> {
  await api.delete(`/candidate/profiles/${encodeURIComponent(profileId)}/education/${encodeURIComponent(educationId)}`);
}

export async function applyParseDraft(
  profileId: string,
  draftId: string,
  input: ApplyParseDraftInput
): Promise<ApplyParseDraftResult> {
  return api.post<ApplyParseDraftResult>(
    `/candidate/profiles/${encodeURIComponent(profileId)}/parse-drafts/${encodeURIComponent(draftId)}/apply`,
    input
  );
}

export async function dismissParseDraft(
  profileId: string,
  draftId: string
): Promise<{ profile: PortalProfile }> {
  return api.post<{ profile: PortalProfile }>(
    `/candidate/profiles/${encodeURIComponent(profileId)}/parse-drafts/${encodeURIComponent(draftId)}/dismiss`,
    {}
  );
}

// ---------------------------------------------------------------------------
// Applications
// ---------------------------------------------------------------------------

export async function applyToJob(input: {
  jobId: string;
  coverLetter?: string;
  resumeId?: string;
}): Promise<PortalApplicationDetail> {
  const data = await api.post<{ application: PortalApplicationDetail }>("/candidate/applications", input);
  return data.application;
}

export async function listMyApplications(query: StatusQuery = {}): Promise<PortalPage<PortalApplicationListItem>> {
  return api.get<PortalPage<PortalApplicationListItem>>(`/candidate/applications${queryString(query)}`);
}

export async function getMyApplication(id: string): Promise<PortalApplicationDetail> {
  const data = await api.get<{ application: PortalApplicationDetail }>(`/candidate/applications/${encodeURIComponent(id)}`);
  return data.application;
}

export async function withdrawApplication(id: string, note?: string): Promise<PortalApplicationDetail> {
  const data = await api.post<{ application: PortalApplicationDetail }>(
    `/candidate/applications/${encodeURIComponent(id)}/withdraw`,
    note?.trim() ? { note: note.trim() } : {}
  );
  return data.application;
}

// ---------------------------------------------------------------------------
// Interviews
// ---------------------------------------------------------------------------

export async function listMyInterviews(query: StatusQuery = {}): Promise<PortalPage<PortalInterview>> {
  return api.get<PortalPage<PortalInterview>>(`/candidate/interviews${queryString(query)}`);
}

export async function respondToInterview(
  id: string,
  response: "CONFIRMED" | "DECLINED",
  note?: string
): Promise<PortalInterview> {
  const data = await api.post<{ interview: PortalInterview }>(`/candidate/interviews/${encodeURIComponent(id)}/respond`, {
    response,
    ...(note?.trim() ? { note: note.trim() } : {}),
  });
  return data.interview;
}

export async function requestReschedule(
  interviewId: string,
  input: { proposedAt: string; durationMinutes?: number; reason?: string }
): Promise<PortalRescheduleRequest> {
  const data = await api.post<{ rescheduleRequest: PortalRescheduleRequest }>(
    `/candidate/interviews/${encodeURIComponent(interviewId)}/reschedule-requests`,
    input
  );
  return data.rescheduleRequest;
}

// ---------------------------------------------------------------------------
// Offers
// ---------------------------------------------------------------------------

export async function listMyOffers(query: StatusQuery = {}): Promise<PortalPage<PortalOffer>> {
  return api.get<PortalPage<PortalOffer>>(`/candidate/offers${queryString(query)}`);
}

export async function getMyOffer(id: string): Promise<PortalOffer> {
  const data = await api.get<{ offer: PortalOffer }>(`/candidate/offers/${encodeURIComponent(id)}`);
  return data.offer;
}

export async function acceptOffer(id: string): Promise<PortalOffer> {
  await api.post<{ offer: unknown }>(`/candidate/offers/${encodeURIComponent(id)}/accept`, {});
  // The accept response is the internal offer detail; refetch for the consistent candidate view.
  return getMyOffer(id);
}

export async function declineOffer(id: string, reason?: string): Promise<PortalOffer> {
  await api.post<{ offer: unknown }>(
    `/candidate/offers/${encodeURIComponent(id)}/decline`,
    reason?.trim() ? { reason: reason.trim() } : {}
  );
  // The decline response is the internal offer detail; refetch for the consistent candidate view.
  return getMyOffer(id);
}

// ---------------------------------------------------------------------------
// Presentation helpers
// ---------------------------------------------------------------------------

export function formatOfferSalary(offer: Pick<PortalOfferSummary, "salary" | "currency" | "salaryPeriod">): string {
  const amount = Number(offer.salary);
  if (!Number.isFinite(amount)) return "—";
  let formatted: string;
  try {
    formatted = new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: offer.currency || "USD",
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    formatted = `${offer.currency || ""} ${amount.toLocaleString()}`.trim();
  }
  const period = offer.salaryPeriod?.toLowerCase();
  return period ? `${formatted} / ${period}` : formatted;
}

export function formatLocation(city?: string | null, country?: string | null): string {
  return [city, country].filter(Boolean).join(", ") || "Remote";
}

/** Formats a stored YYYY-MM month string as e.g. "Jan 2021" without timezone drift. */
export function formatMonth(value: string | null | undefined): string {
  if (!value) return "";
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) return value;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  if (month < 0 || month > 11) return value;
  return new Date(Date.UTC(year, month, 1)).toLocaleDateString(undefined, {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Human-readable date range from YYYY-MM month strings. */
export function formatMonthRange(
  startDate: string | null | undefined,
  endDate: string | null | undefined,
  isCurrent?: boolean
): string {
  const start = formatMonth(startDate);
  if (isCurrent) return start ? `${start} – Present` : "Present";
  const end = formatMonth(endDate);
  if (start && end) return `${start} – ${end}`;
  if (start) return `${start} – Present`;
  if (end) return `Until ${end}`;
  return "";
}
