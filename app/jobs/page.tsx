import { Search } from "lucide-react";
import { getJobs } from "@/lib/api";
import { JobCard } from "@/components/job-card";
import { LocalJobs } from "@/components/local-jobs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const metadata = { title: "Jobs | JobHub" };

// SSR: প্রতি request-এ server এ data আনে (searchParams ব্যবহার করলে page dynamic হয়)
export default async function Jobs({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const jobs = await getJobs(q); // revalidate নেই = SSR
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-4 text-3xl font-bold">Open Positions</h1>
      <form action="/jobs" className="mb-6 flex max-w-md gap-2">
        <Input name="q" defaultValue={q} placeholder="Search jobs..." />
        <Button type="submit"><Search className="h-4 w-4" />Search</Button>
      </form>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <LocalJobs q={q} />
        {jobs.map((j) => <JobCard key={j.id} j={j} />)}
      </div>
      {jobs.length === 0 && <p className="mt-6 text-muted-foreground">No jobs found (or the API is unavailable).</p>}
    </main>
  );
}
