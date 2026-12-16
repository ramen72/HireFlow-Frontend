import type { Application, Job, Status } from "./types";
const read = <T,>(k: string): T[] => (typeof window === "undefined" ? [] : JSON.parse(localStorage.getItem(k) ?? "[]"));
const write = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v));
// Backend পেলে এই function গুলোর ভিতরে fetch(POST/PATCH) বসান
export const getMyJobs = () => read<Job>("my-jobs");
export const createJob = (j: Job) => write("my-jobs", [j, ...getMyJobs()]);
export const getApplications = () => read<Application>("apps");
export function apply(a: Omit<Application, "id" | "status" | "history">) {
  const now = new Date().toISOString();
  write("apps", [{ ...a, id: crypto.randomUUID(), status: "Applied", history: [{ status: "Applied", at: now }] }, ...getApplications()]);
}
export function updateStatus(id: string, status: Status) {
  write("apps", getApplications().map((a) => a.id === id ? { ...a, status, history: [...a.history, { status, at: new Date().toISOString() }] } : a));
}
