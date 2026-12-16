export type Job = { id: string; title: string; company: string; location: string; type: string; salary: string; category: string; description: string; logo?: string; postedAt: string; ownerEmail?: string };
export type Status = "Applied" | "Shortlisted" | "Interview" | "Offer" | "Hired" | "Rejected";
export type Application = { id: string; job: Pick<Job, "id" | "title" | "company">; name: string; email: string; resume: string; status: Status; history: { status: Status; at: string }[] };
