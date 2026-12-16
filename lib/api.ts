/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Job } from "./types";
const BASE = process.env.NEXT_PUBLIC_API_URL ?? "";
const PATH = process.env.NEXT_PUBLIC_JOBS_PATH ?? "/jobs";

// ⚠️ API বদলালে শুধু এই function টা বদলান: API-র field -> আমাদের Job
const normalize = (r: any): Job => ({
  id: String(r.id ?? r._id ?? r.slug),
  title: r.title ?? r.name ?? r.position ?? "Untitled",
  company: r.company_name ?? r.company ?? r.employer ?? "Unknown",
  location: r.candidate_required_location ?? r.location ?? "Remote",
  type: (r.job_type ?? r.type ?? "full_time").replace("_", " "),
  salary: r.salary || "Not disclosed",
  category: r.category ?? "General",
  description: r.description ?? "",
  logo: r.company_logo ?? r.logo,
  postedAt: r.publication_date ?? r.created_at ?? new Date().toISOString(),
});

// revalidate না দিলে = SSR (প্রতি request-এ নতুন data)
// revalidate: সেকেন্ড দিলে = SSG/ISR (cache হয়, নির্দিষ্ট সময় পর নতুন হয়)
type Opts = { revalidate?: number };
export async function getJobs(search = "", opts: Opts = {}): Promise<Job[]> {
  try {
    const url = `${BASE}${PATH}${search ? `?search=${encodeURIComponent(search)}` : ""}`;
    const res = await fetch(url, opts.revalidate === undefined ? { cache: "no-store" } : { next: { revalidate: opts.revalidate } });
    if (!res.ok) throw new Error(`API ${res.status}`);
    const data = await res.json();
    const list = Array.isArray(data) ? data : data.jobs ?? data.data ?? data.results ?? [];
    return list.slice(0, 30).map(normalize);
  } catch (e) {
    console.error("getJobs failed:", e);
    return [];
  }
}
export async function getJob(id: string, opts: Opts = { revalidate: 3600 }) {
  return (await getJobs("", opts)).find((j) => j.id === id) ?? null;
}
