"use client";
import { useEffect, useState } from "react";
import { getMyJobs } from "@/lib/local";
import type { Job } from "@/lib/types";
import { JobCard } from "@/components/job-card";
// Recruiter-দের পোস্ট করা job (localStorage) — server এ থাকে না, তাই client এ দেখানো হয়
export function LocalJobs({ q = "" }: { q?: string }) {
  const [jobs, setJobs] = useState<Job[]>([]);
  useEffect(() => setJobs(getMyJobs().filter((j) => (j.status ?? "approved") === "approved" && (j.title + j.company).toLowerCase().includes(q.toLowerCase()))), [q]);
  return <>{jobs.map((j) => <JobCard key={j.id} j={j} />)}</>;
}
