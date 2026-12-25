"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useUser } from "@/lib/auth";
import { apply, getMyJobs } from "@/lib/local";
import type { Job } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function JobDetail({ id, initialJob }: { id: string; initialJob: Job | null }) {
  const { user } = useUser(); const router = useRouter();
  const [job, setJob] = useState<Job | null>(initialJob); const [checked, setChecked] = useState(!!initialJob);
  useEffect(() => { // server এ না পেলে recruiter-এর local job খুঁজি
    if (!initialJob) { setJob(getMyJobs().find((j) => j.id === id) ?? null); setChecked(true); }
  }, [id, initialJob]);
  if (!checked) return <p className="p-10 text-muted-foreground">Loading...</p>;
  if (!job) return <p className="p-10">Job not found.</p>;
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    apply({ job: { id: job!.id, title: job!.title, company: job!.company }, name: String(f.get("name")), email: String(f.get("email")), resume: String(f.get("resume")) });
    toast.success("Application submitted!"); router.push("/applications");
  }
  return (
    <main className="mx-auto grid max-w-6xl gap-8 px-4 py-10 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <h1 className="text-3xl font-bold">{job.title}</h1>
        <p className="mt-1 text-muted-foreground">{job.company} · {job.location}</p>
        <div className="my-3 flex gap-2"><Badge>{job.type}</Badge><Badge variant="secondary">{job.salary}</Badge></div>
        <div className="prose max-w-none dark:prose-invert" dangerouslySetInnerHTML={{ __html: job.description }} />
      </div>
      <Card className="h-fit"><CardHeader><CardTitle>Apply now</CardTitle></CardHeader>
        <CardContent>{user?.role !== "candidate" ? (
          <div className="space-y-3 text-sm"><p className="text-muted-foreground">Please log in as a candidate to apply.</p><Button asChild className="w-full"><Link href="/login">Log in</Link></Button></div>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <Input name="name" defaultValue={user.name} placeholder="Full name" required />
            <Input name="email" type="email" defaultValue={user.email} placeholder="Email" required />
            <Textarea name="resume" placeholder="Resume link or short summary" required />
            <Button className="w-full">Submit Application</Button>
          </form>)}
        </CardContent></Card>
    </main>
  );
}
