import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicJob } from "@/lib/api";
import { JobDetail } from "@/components/job-detail";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const job = await getPublicJob(slug);
  return { title: job ? `${job.title} at ${job.company} | HireFlow` : "Job | HireFlow" };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const job = await getPublicJob(slug);
  if (!job) notFound();
  return <JobDetail job={job} />;
}
