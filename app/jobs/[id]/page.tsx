import type { Metadata } from "next";
import { getJob, getJobs } from "@/lib/api";
import { JobDetail } from "@/components/job-detail";

export const revalidate = 3600; // ISR: ১ ঘণ্টা পর পেজ নতুন করে তৈরি হবে

// SSG: build এর সময় প্রথম ২০টা job এর পেজ আগেই বানিয়ে রাখে
export async function generateStaticParams() {
  const jobs = await getJobs("", { revalidate: 3600 });
  return jobs.slice(0, 20).map((j) => ({ id: j.id }));
}
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const job = await getJob((await params).id);
  return { title: job ? `${job.title} at ${job.company} | JobHub` : "Job | JobHub" };
}
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <JobDetail id={id} initialJob={await getJob(id)} />;
}
