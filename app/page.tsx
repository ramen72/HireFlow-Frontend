"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { RequireRole } from "@/components/require-role";
import { useUser } from "@/lib/auth";
import { getApplications, getMyJobs, updateStatus } from "@/lib/local";
import type { Application, Job, Status } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const flow: Status[] = ["Shortlisted", "Interview", "Offer", "Hired", "Rejected"];
export default function Dashboard() {
  const { user } = useUser();
  const [jobs, setJobs] = useState<Job[]>([]); const [apps, setApps] = useState<Application[]>([]);
  const load = () => {
    const mine = getMyJobs().filter((j) => j.ownerEmail === user?.email);
    setJobs(mine); setApps(getApplications().filter((a) => mine.some((j) => j.id === a.job.id)));
  };
  useEffect(load, [user]);
  return (
    <RequireRole role="recruiter">
      <main className="mx-auto max-w-5xl space-y-8 px-4 py-10">
        <div className="grid gap-4 sm:grid-cols-3">
          {[["Jobs posted", jobs.length], ["Applications", apps.length], ["Hired", apps.filter((a) => a.status === "Hired").length]].map(([t, n]) => (
            <Card key={t as string}><CardHeader><CardTitle className="text-sm text-muted-foreground">{t}</CardTitle></CardHeader><CardContent className="text-3xl font-bold">{n}</CardContent></Card>
          ))}
        </div>
        <section>
          <div className="mb-3 flex items-center justify-between"><h2 className="text-2xl font-bold">Applicants</h2><Button asChild><Link href="/recruiter/new">Post a Job</Link></Button></div>
          {apps.length === 0 && <p className="text-muted-foreground">No applicants yet.</p>}
          <div className="space-y-3">
            {apps.map((a) => (
              <Card key={a.id}>
                <CardHeader className="flex-row items-center justify-between">
                  <CardTitle className="text-base">{a.name} <span className="text-sm font-normal text-muted-foreground">· {a.email} · {a.job.title}</span></CardTitle>
                  <Badge>{a.status}</Badge>
                </CardHeader>
                <CardContent>
                  <p className="mb-2 text-sm">{a.resume}</p>
                  <div className="flex flex-wrap gap-2">
                    {flow.map((s) => <Button key={s} size="sm" variant={a.status === s ? "default" : "outline"} onClick={() => { updateStatus(a.id, s); load(); }}>{s}</Button>)}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </main>
    </RequireRole>
  );
}
