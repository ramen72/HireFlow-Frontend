"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useUser } from "@/lib/auth";
import { getApplications } from "@/lib/local";
import type { Application } from "@/lib/types";
import { RequireRole } from "@/components/require-role";
import { Empty, PageHeader, Pill, TableWrap, td, th } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function Apps() {
  const { user } = useUser(); const [apps, setApps] = useState<Application[]>([]); const [q, setQ] = useState("");
  useEffect(() => { if (user) setApps(getApplications().filter((a) => user.role === "candidate" ? a.email === user.email : true)); }, [user]);
  if (!user) return null;
  const mine = user.role === "candidate";
  const list = apps.filter((a) => (a.job.title + a.name + a.email).toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <PageHeader title={mine ? "My applications" : "All applications"} desc={mine ? "Track every job you applied for." : "Read-only overview of all applications."}>
        {mine ? <Button asChild><Link href="/jobs">Find more jobs</Link></Button> : <Input placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} className="w-64" />}
      </PageHeader>
      {list.length === 0 ? <Empty text="No applications yet." /> : (
        <TableWrap>
          <thead className="border-b bg-muted/40"><tr><th className={th}>Job</th>{!mine && <th className={th}>Applicant</th>}<th className={th}>Status</th><th className={th}>History</th></tr></thead>
          <tbody className="divide-y">
            {list.map((a) => (
              <tr key={a.id}>
                <td className={td}><p className="font-medium">{a.job.title}</p><p className="text-xs text-muted-foreground">{a.job.company}</p></td>
                {!mine && <td className={td}><p>{a.name}</p><p className="text-xs text-muted-foreground">{a.email}</p></td>}
                <td className={td}><Pill text={a.status} /></td>
                <td className={td + " text-xs text-muted-foreground"}>{a.history.map((h) => h.status).join(" → ")}</td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
    </>
  );
}
export default function Page() { return <RequireRole roles={["candidate", "admin", "superadmin"]}><Apps /></RequireRole>; }