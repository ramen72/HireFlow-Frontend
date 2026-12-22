"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useUser } from "@/lib/auth";
import { deleteJob, getMyJobs, setJobStatus } from "@/lib/local";
import { logAction } from "@/lib/activity";
import type { Job, JobStatus } from "@/lib/types";
import { RequireRole } from "@/components/require-role";
import { Empty, PageHeader, Pill, TableWrap, td, th } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";

const tabs: ("all" | JobStatus)[] = ["pending", "approved", "rejected", "all"];
function Moderation() {
  const { user } = useUser();
  const [jobs, setJobs] = useState<Job[]>([]); const [tab, setTab] = useState<"all" | JobStatus>("pending");
  const load = () => setJobs(getMyJobs());
  useEffect(load, []);
  if (!user) return null;
  const st = (j: Job) => j.status ?? "approved";
  const list = jobs.filter((j) => tab === "all" || st(j) === tab);
  const count = (t: string) => (t === "all" ? jobs.length : jobs.filter((j) => st(j) === t).length);
  function act(j: Job, s: JobStatus) { setJobStatus(j.id, s); logAction(user!.email, `${s === "approved" ? "Approved" : "Rejected"} job "${j.title}"`); toast.success(`Job ${s}`); load(); }
  function del(j: Job) { if (!window.confirm(`Delete "${j.title}"?`)) return; deleteJob(j.id); logAction(user!.email, `Deleted job "${j.title}"`); toast.success("Job deleted"); load(); }
  return (
    <>
      <PageHeader title="Job moderation" desc="Review jobs posted by recruiters before they go live. (Jobs from the demo API are not moderated.)" />
      <div className="mb-4 flex flex-wrap gap-2">
        {tabs.map((t) => <Button key={t} size="sm" variant={tab === t ? "default" : "outline"} onClick={() => setTab(t)} className="capitalize">{t} ({count(t)})</Button>)}
      </div>
      {list.length === 0 ? <Empty text="No jobs in this list." /> : (
        <TableWrap>
          <thead className="border-b bg-muted/40"><tr><th className={th}>Job</th><th className={th}>Posted by</th><th className={th}>Status</th><th className={th}>Actions</th></tr></thead>
          <tbody className="divide-y">
            {list.map((j) => (
              <tr key={j.id}>
                <td className={td}><p className="font-medium">{j.title}</p><p className="text-xs text-muted-foreground">{j.company} · {j.location}</p></td>
                <td className={td + " text-muted-foreground"}>{j.ownerEmail ?? "—"}</td>
                <td className={td}><Pill text={st(j)} /></td>
                <td className={td}>
                  <div className="flex flex-wrap gap-2">
                    {st(j) !== "approved" && <Button size="sm" onClick={() => act(j, "approved")}>Approve</Button>}
                    {st(j) !== "rejected" && <Button size="sm" variant="outline" onClick={() => act(j, "rejected")}>Reject</Button>}
                    {user.role !== "moderator" && <Button size="sm" variant="destructive" onClick={() => del(j)}>Delete</Button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
    </>
  );
}
export default function Page() { return <RequireRole roles={["moderator", "admin", "superadmin"]}><Moderation /></RequireRole>; }