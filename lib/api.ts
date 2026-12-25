const BASE = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1").replace(/\/+$/, "");

export type PublicJobOrganization = {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
};

type ApiPublicJob = {
  id: string;
  title: string;
  slug: string;
  jobCode?: string | null;
  description?: string | null;
  responsibilities?: string | null;
  requirements?: string | null;
  qualifications?: string | null;
  employmentType: string;
  workplaceType: string;
  experienceLevel: string;
  experienceMin?: number | null;
  experienceMax?: number | null;
  educationLevel?: string | null;
  vacancies?: number | null;
  country?: string | null;
  city?: string | null;
  address?: string | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
  salaryCurrency?: string | null;
  salaryPeriod?: string | null;
  isSalaryDisclosed?: boolean | null;
  publishedAt?: string | null;
  expiresAt?: string | null;
  applicationDeadline?: string | null;
  organization?: PublicJobOrganization | null;
  department?: { id: string; name: string; code?: string | null } | null;
};

export type JobListing = {
  id: string;
  slug: string;
  title: string;
  jobCode: string | null;
  /** Display fields shared with the job card. */
  company: string;
  location: string;
  type: string;
  category: string;
  /** Raw hiring details for the job detail page. */
  description: string;
  responsibilities: string | null;
  requirements: string | null;
  qualifications: string | null;
  employmentType: string;
  workplaceType: string;
  experienceLevel: string;
  experienceMin: number | null;
  experienceMax: number | null;
  educationLevel: string | null;
  vacancies: number | null;
  country: string | null;
  city: string | null;
  address: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  salaryPeriod: string | null;
  isSalaryDisclosed: boolean;
  salaryText: string;
  publishedAt: string | null;
  expiresAt: string | null;
  applicationDeadline: string | null;
  organization: PublicJobOrganization;
  department: { id: string; name: string; code?: string | null } | null;
};

export type PublicJobsPage = {
  items: JobListing[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
};

function formatEnum(value: string | null | undefined): string {
  if (!value) return "";
  const text = value.toLowerCase().replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function formatSalary(raw: ApiPublicJob): string {
  if (raw.isSalaryDisclosed === false) return "Salary not disclosed";
  const min = raw.salaryMin ?? null;
  const max = raw.salaryMax ?? null;
  if (min == null && max == null) return "Salary not disclosed";
  const currency = raw.salaryCurrency || "USD";
  const money = (value: number) => {
    try {
      return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(value);
    } catch {
      return `${currency} ${Math.round(value).toLocaleString("en-US")}`;
    }
  };
  const range = min != null && max != null ? (min === max ? money(min) : `${money(min)} – ${money(max)}`) : money((min ?? max) as number);
  const period = raw.salaryPeriod ? ` / ${raw.salaryPeriod.toLowerCase()}` : "";
  return `${range}${period}`;
}

function normalizeJob(raw: ApiPublicJob): JobListing {
  const organization: PublicJobOrganization = {
    id: raw.organization?.id ?? "",
    name: raw.organization?.name ?? "Company",
    slug: raw.organization?.slug ?? "",
    logo: raw.organization?.logo ?? null,
  };
  const location = [raw.city, raw.country].filter(Boolean).join(", ") || "Remote";
  return {
    id: raw.id,
    slug: raw.slug,
    title: raw.title,
    jobCode: raw.jobCode ?? null,
    company: organization.name,
    location,
    type: formatEnum(raw.employmentType) || "Full time",
    category: raw.department?.name || formatEnum(raw.workplaceType) || "General",
    description: raw.description ?? "",
    responsibilities: raw.responsibilities ?? null,
    requirements: raw.requirements ?? null,
    qualifications: raw.qualifications ?? null,
    employmentType: raw.employmentType,
    workplaceType: raw.workplaceType,
    experienceLevel: raw.experienceLevel,
    experienceMin: raw.experienceMin ?? null,
    experienceMax: raw.experienceMax ?? null,
    educationLevel: raw.educationLevel ?? null,
    vacancies: raw.vacancies ?? null,
    country: raw.country ?? null,
    city: raw.city ?? null,
    address: raw.address ?? null,
    salaryMin: raw.salaryMin ?? null,
    salaryMax: raw.salaryMax ?? null,
    salaryCurrency: raw.salaryCurrency || "USD",
    salaryPeriod: raw.salaryPeriod ?? null,
    isSalaryDisclosed: raw.isSalaryDisclosed !== false,
    salaryText: formatSalary(raw),
    publishedAt: raw.publishedAt ?? null,
    expiresAt: raw.expiresAt ?? null,
    applicationDeadline: raw.applicationDeadline ?? null,
    organization,
    department: raw.department ?? null,
  };
}

async function fetchPublic<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${BASE}${path}`, {
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    const payload = (await res.json()) as { success?: boolean; data?: T };
    return payload.success && payload.data !== undefined ? payload.data : null;
  } catch (error) {
    console.error("Public jobs request failed:", error);
    return null;
  }
}

/** Public published jobs from the HireFlow backend (`GET /public/jobs`). */
export async function getPublicJobs(params: { search?: string; page?: number; limit?: number } = {}): Promise<PublicJobsPage> {
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(Math.max(1, params.limit ?? 12), 100);
  const qs = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (params.search?.trim()) qs.set("search", params.search.trim());
  const data = await fetchPublic<{ items: ApiPublicJob[]; pagination: PublicJobsPage["pagination"] }>(`/public/jobs?${qs.toString()}`);
  if (!data) {
    return { items: [], pagination: { page, limit, total: 0, totalPages: 0 } };
  }
  return {
    items: (data.items ?? []).map(normalizeJob),
    pagination: data.pagination ?? { page, limit, total: 0, totalPages: 0 },
  };
}

/** One published job by slug (`GET /public/jobs/:slug`); returns null when hidden/missing. */
export async function getPublicJob(slug: string): Promise<JobListing | null> {
  const data = await fetchPublic<{ job: ApiPublicJob }>(`/public/jobs/${encodeURIComponent(slug)}`);
  return data?.job ? normalizeJob(data.job) : null;
}
