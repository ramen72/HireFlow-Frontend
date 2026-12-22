import type { Application, Job, JobStatus, Status } from "./types";
import { getSettings } from "./settings";
const read = <T,>(k: string): T[] => (typeof window === "undefined" ? [] : JSON.parse(localStorage.getItem(k) ?? "[]"));
const write = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v));
// Backend পেলে এই function গুলোর ভিতরে fetch(POST/PATCH) বসান
export const getMyJobs = () => read<Job>("my-jobs"); // সব recruiter-এর পোস্ট করা job
export function createJob(j: Job): JobStatus {
  const status: JobStatus = getSettings().requireApproval ? "pending" : "approved";
  write("my-jobs", [{ ...j, status }, ...getMyJobs()]); return status;
}
export const setJobStatus = (id: string, status: JobStatus) => write("my-jobs", getMyJobs().map((j) => (j.id === id ? { ...j, status } : j)));
export const deleteJob = (id: string) => write("my-jobs", getMyJobs().filter((j) => j.id !== id));
export const getApplications = () => read<Application>("apps");
export function apply(a: Omit<Application, "id" | "status" | "history">) {
  const now = new Date().toISOString();
  write("apps", [{ ...a, id: crypto.randomUUID(), status: "Applied", history: [{ status: "Applied", at: now }] }, ...getApplications()]);
}
export function updateStatus(id: string, status: Status) {
  write("apps", getApplications().map((a) => a.id === id ? { ...a, status, history: [...a.history, { status, at: new Date().toISOString() }] } : a));
}