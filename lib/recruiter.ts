import { api } from "./http";

export type Pagination = { page: number; limit: number; total: number; totalPages: number };
export type ApiPage<T> = { items: T[]; pagination: Pagination };

export const EMPLOYMENT_TYPES = ["FULL_TIME", "PART_TIME", "CONTRACT", "INTERNSHIP", "TEMPORARY"] as const;
export const WORKPLACE_TYPES = ["ONSITE", "REMOTE", "HYBRID"] as const;
export const EXPERIENCE_LEVELS = ["ENTRY", "JUNIOR", "MID", "SENIOR", "LEAD", "EXECUTIVE"] as const;
export const SALARY_PERIODS = ["YEAR", "MONTH", "WEEK", "HOUR"] as const;

export const EMPLOYMENT_LABEL: Record<string, string> = {
  FULL_TIME: "Full time",
  PART_TIME: "Part time",
  CONTRACT: "Contract",
  INTERNSHIP: "Internship",
  TEMPORARY: "Temporary",
};
export const WORKPLACE_LABEL: Record<string, string> = {
  ONSITE: "On-site",
  REMOTE: "Remote",
  HYBRID: "Hybrid",
};
export const EXPERIENCE_LABEL: Record<string, string> = {
  ENTRY: "Entry level",
  JUNIOR: "Junior",
  MID: "Mid level",
  SENIOR: "Senior",
  LEAD: "Lead",
  EXECUTIVE: "Executive",
};

export type JobStatus = "DRAFT" | "PUBLISHED" | "PAUSED" | "EXPIRED" | "CLOSED" | "ARCHIVED";
export const JOB_STATUSES: JobStatus[] = ["DRAFT", "PUBLISHED", "PAUSED", "EXPIRED", "CLOSED", "ARCHIVED"];
export const JOB_STATUS_LABEL: Record<JobStatus, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  PAUSED: "Paused",
  EXPIRED: "Expired",
  CLOSED: "Closed",
  ARCHIVED: "Archived",
};

export type ApplicationStatus =
  | "APPLIED"
  | "SCREENING"
  | "SHORTLISTED"
  | "INTERVIEW"
  | "OFFER"
  | "HIRED"
  | "REJECTED"
  | "WITHDRAWN";
export const APPLICATION_STATUSES: ApplicationStatus[] = [
  "APPLIED",
  "SCREENING",
  "SHORTLISTED",
  "INTERVIEW",
  "OFFER",
  "HIRED",
  "REJECTED",
  "WITHDRAWN",
];
export const APPLICATION_STATUS_LABEL: Record<ApplicationStatus, string> = {
  APPLIED: "Applied",
  SCREENING: "Screening",
  SHORTLISTED: "Shortlisted",
  INTERVIEW: "Interview",
  OFFER: "Offer",
  HIRED: "Hired",
  REJECTED: "Rejected",
  WITHDRAWN: "Withdrawn",
};

/** Mirrors backend `nextStages` in application.service.ts. Terminal stages have no next moves. */
export const NEXT_STAGES: Record<ApplicationStatus, ApplicationStatus[]> = {
  APPLIED: ["SCREENING", "SHORTLISTED", "REJECTED", "WITHDRAWN"],
  SCREENING: ["SHORTLISTED", "REJECTED", "WITHDRAWN"],
  SHORTLISTED: ["INTERVIEW", "OFFER", "HIRED", "REJECTED", "WITHDRAWN"],
  INTERVIEW: ["OFFER", "HIRED", "REJECTED", "WITHDRAWN"],
  OFFER: ["HIRED", "REJECTED", "WITHDRAWN"],
  HIRED: [],
  REJECTED: [],
  WITHDRAWN: [],
};

export const REJECTION_REASONS = [
  { value: "NOT_QUALIFIED", label: "Not qualified" },
  { value: "SKILL_MISMATCH", label: "Skill mismatch" },
  { value: "EXPERIENCE_MISMATCH", label: "Experience mismatch" },
  { value: "SALARY_MISMATCH", label: "Salary expectations" },
  { value: "LOCATION_MISMATCH", label: "Location mismatch" },
  { value: "POSITION_FILLED", label: "Position filled" },
  { value: "OTHER", label: "Other" },
] as const;

export type JobAction = "publish" | "unpublish" | "pause" | "close" | "archive";

export type RecruiterJob = {
  id: string;
  organizationId: string;
  departmentId: string | null;
  hiringManagerId: string | null;
  createdById: string;
  title: string;
  slug: string;
  jobCode: string;
  description: string | null;
  responsibilities: string | null;
  requirements: string | null;
  qualifications: string | null;
  /** Skill lists used by AI shortlisting; empty when none were set. */
  requiredSkills: string[];
  preferredSkills: string[];
  employmentType: string;
  workplaceType: string;
  experienceLevel: string;
  experienceMin: number;
  experienceMax: number | null;
  educationLevel: string | null;
  vacancies: number;
  country: string | null;
  city: string | null;
  address: string | null;
  salaryMin: string | number | null;
  salaryMax: string | number | null;
  salaryCurrency: string;
  salaryPeriod: string;
  isSalaryDisclosed: boolean;
  status: JobStatus;
  applicationDeadline: string | null;
  publishedAt: string | null;
  expiresAt: string | null;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
  department: { id: string; name: string; code?: string | null } | null;
  hiringManager: { id: string; name: string; email?: string } | null;
  createdBy?: { id: string; name: string } | null;
};

/** Create/update payload; skill lists are sent as string arrays (possibly empty to clear). */
export type JobInput = Record<string, unknown> & {
  requiredSkills?: string[];
  preferredSkills?: string[];
};

export type JobHistoryRow = {
  id: string;
  previousStatus: JobStatus;
  newStatus: JobStatus;
  changedById: string;
  reason: string | null;
  createdAt: string;
  changedBy?: { id: string; name: string; email: string } | null;
};

export type RecruiterResume = {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  checksumSha256: string;
  createdAt: string;
};

export type RecruiterExperience = {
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

export type RecruiterEducation = {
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

export type RecruiterCandidate = {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
  location?: string | null;
  headline: string | null;
  summary?: string | null;
  skills: string[];
  experienceYears: number | null;
  linkedinUrl?: string | null;
  portfolioUrl?: string | null;
  status: string;
  experiences?: RecruiterExperience[];
  education?: RecruiterEducation[];
};

export type RecruiterApplication = {
  id: string;
  organizationId: string;
  jobId: string;
  candidateId: string;
  resumeId: string | null;
  createdById: string;
  status: ApplicationStatus;
  source: string | null;
  coverLetter: string | null;
  notes: string | null;
  tags: string[];
  screeningVerdict: "ADVANCE" | "HOLD" | "REJECT" | null;
  screeningRating: number | null;
  rejectionReason: string | null;
  rejectionNote: string | null;
  hiredAt: string | null;
  rejectedAt: string | null;
  withdrawnAt: string | null;
  createdAt: string;
  updatedAt: string;
  job: {
    id: string;
    title: string;
    slug: string;
    jobCode?: string | null;
    status?: JobStatus;
    department?: { id: string; name: string; code?: string | null } | null;
  };
  candidate: RecruiterCandidate;
  resume: RecruiterResume | null;
};

export type RecruiterInterviewSummary = {
  id: string;
  title: string;
  mode: "ONSITE" | "VIDEO" | "PHONE";
  scheduledAt: string;
  durationMinutes: number;
  status: "SCHEDULED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";
  interviewerId: string;
  candidateResponse: "PENDING" | "CONFIRMED" | "DECLINED";
  panelists: { userId: string; user: { id: string; name: string; email: string } }[];
  rescheduleRequests: {
    id: string;
    proposedAt: string;
    durationMinutes: number | null;
    reason: string | null;
    status: "PENDING" | "APPROVED" | "REJECTED";
    responseNote: string | null;
    createdAt: string;
    respondedAt: string | null;
  }[];
};

export type RecruiterScreeningReview = {
  id: string;
  verdict: "ADVANCE" | "HOLD" | "REJECT";
  rating: number | null;
  notes: string | null;
  tags: string[];
  createdAt: string;
  reviewer: { id: string; name: string; email: string };
};

export type RecruiterApplicationDetail = RecruiterApplication & {
  statusHistory: {
    id: string;
    fromStatus: ApplicationStatus | null;
    toStatus: ApplicationStatus;
    changedById: string | null;
    note: string | null;
    createdAt: string;
  }[];
  interviews: RecruiterInterviewSummary[];
  screeningReviews: RecruiterScreeningReview[];
};

export type DashboardOverview = {
  organizationId: string;
  generatedAt: string;
  jobs: {
    total: number;
    draft: number;
    published: number;
    paused: number;
    expired: number;
    closed: number;
    archived: number;
    activeVacancies: number;
  };
  candidates: { total: number; active: number; archived: number };
  applications: { total: number; active: number; byStatus: Record<ApplicationStatus, number> };
  interviews: { total: number; scheduled: number; completed: number; cancelled: number; noShow: number };
  evaluations: { total: number };
  evaluationForms: { total: number; active: number; archived: number };
};

export type JobQuery = {
  page?: number;
  limit?: number;
  search?: string;
  status?: JobStatus;
  sortBy?: "createdAt" | "updatedAt" | "publishedAt" | "title" | "salaryMax";
  sortOrder?: "asc" | "desc";
};

export type ApplicationQuery = {
  page?: number;
  limit?: number;
  status?: ApplicationStatus;
  jobId?: string;
};

function buildQuery(query: Record<string, string | number | undefined>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === "") continue;
    params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

// ---------------------------------------------------------------------------
// Jobs
// ---------------------------------------------------------------------------

export async function listJobs(query: JobQuery = {}): Promise<ApiPage<RecruiterJob>> {
  const qs = buildQuery({
    page: query.page ?? 1,
    limit: query.limit ?? 10,
    search: query.search?.trim() || undefined,
    status: query.status,
    sortBy: query.sortBy,
    sortOrder: query.sortOrder,
  });
  return api.get<ApiPage<RecruiterJob>>(`/jobs${qs}`);
}

export async function getJob(id: string): Promise<RecruiterJob> {
  const data = await api.get<{ job: RecruiterJob }>(`/jobs/${encodeURIComponent(id)}`);
  return data.job;
}

export async function createJob(input: JobInput): Promise<RecruiterJob> {
  const data = await api.post<{ job: RecruiterJob }>("/jobs", input);
  return data.job;
}

export async function updateJob(id: string, input: JobInput): Promise<RecruiterJob> {
  const data = await api.patch<{ job: RecruiterJob }>(`/jobs/${encodeURIComponent(id)}`, input);
  return data.job;
}

export async function deleteJob(id: string): Promise<void> {
  await api.delete(`/jobs/${encodeURIComponent(id)}`);
}

export async function jobAction(id: string, action: JobAction, body: { reason?: string; expiresAt?: string } = {}): Promise<RecruiterJob> {
  const payload: { reason?: string; expiresAt?: string } = {};
  if (body.reason?.trim()) payload.reason = body.reason.trim();
  if (body.expiresAt) payload.expiresAt = body.expiresAt;
  const data = await api.post<{ job: RecruiterJob }>(`/jobs/${encodeURIComponent(id)}/${action}`, payload);
  return data.job;
}

export async function getJobHistory(id: string): Promise<JobHistoryRow[]> {
  const data = await api.get<{ history: JobHistoryRow[] }>(`/jobs/${encodeURIComponent(id)}/history`);
  return data.history;
}

// ---------------------------------------------------------------------------
// Applications
// ---------------------------------------------------------------------------

export async function listApplications(query: ApplicationQuery = {}): Promise<ApiPage<RecruiterApplication>> {
  const qs = buildQuery({
    page: query.page ?? 1,
    limit: query.limit ?? 10,
    status: query.status,
    jobId: query.jobId,
  });
  return api.get<ApiPage<RecruiterApplication>>(`/applications${qs}`);
}

export async function getApplication(id: string): Promise<RecruiterApplicationDetail> {
  const data = await api.get<{ application: RecruiterApplicationDetail }>(`/applications/${encodeURIComponent(id)}`);
  return data.application;
}

export type StageChangeInput = {
  status: ApplicationStatus;
  note?: string;
  rejectionReason?: string;
  rejectionNote?: string;
};

export async function changeApplicationStage(id: string, input: StageChangeInput): Promise<RecruiterApplication> {
  const payload: StageChangeInput = { status: input.status };
  if (input.note?.trim()) payload.note = input.note.trim();
  if (input.status === "REJECTED") {
    if (input.rejectionReason) payload.rejectionReason = input.rejectionReason;
    if (input.rejectionNote?.trim()) payload.rejectionNote = input.rejectionNote.trim();
  }
  const data = await api.post<{ application: RecruiterApplication }>(
    `/applications/${encodeURIComponent(id)}/stage`,
    payload
  );
  return data.application;
}

export async function downloadCandidateResume(candidateId: string, resumeId: string): Promise<{ blob: Blob; filename: string | null }> {
  return api.download(
    `/candidates/${encodeURIComponent(candidateId)}/resumes/${encodeURIComponent(resumeId)}/download`
  );
}

// ---------------------------------------------------------------------------
// Dashboard analytics
// ---------------------------------------------------------------------------

export async function getDashboardOverview(): Promise<DashboardOverview> {
  return api.get<DashboardOverview>("/dashboard/overview");
}

// ---------------------------------------------------------------------------
// Presentation helpers
// ---------------------------------------------------------------------------

export function jobStatusLabel(status: JobStatus | string | null | undefined): string {
  if (!status) return "—";
  return JOB_STATUS_LABEL[status as JobStatus] ?? status;
}

export function applicationStatusLabel(status: ApplicationStatus | string | null | undefined): string {
  if (!status) return "—";
  return APPLICATION_STATUS_LABEL[status as ApplicationStatus] ?? status;
}

export function formatJobSalary(job: Pick<RecruiterJob, "isSalaryDisclosed" | "salaryMin" | "salaryMax" | "salaryCurrency" | "salaryPeriod">): string {
  if (!job.isSalaryDisclosed) return "Salary not disclosed";
  const min = job.salaryMin == null || job.salaryMin === "" ? null : Number(job.salaryMin);
  const max = job.salaryMax == null || job.salaryMax === "" ? null : Number(job.salaryMax);
  if ((min == null || !Number.isFinite(min)) && (max == null || !Number.isFinite(max))) return "Salary not disclosed";
  const currency = job.salaryCurrency || "USD";
  const money = (value: number) => {
    try {
      return new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 0 }).format(value);
    } catch {
      return `${currency} ${Math.round(value).toLocaleString()}`;
    }
  };
  const range =
    min != null && max != null
      ? min === max
        ? money(min)
        : `${money(min)} – ${money(max)}`
      : money((min ?? max) as number);
  return `${range} / ${(job.salaryPeriod || "YEAR").toLowerCase()}`;
}

export function jobLocation(job: Pick<RecruiterJob, "city" | "country" | "workplaceType">): string {
  const place = [job.city, job.country].filter(Boolean).join(", ");
  if (place) return place;
  return WORKPLACE_LABEL[job.workplaceType] ?? "Location not set";
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "?";
}
