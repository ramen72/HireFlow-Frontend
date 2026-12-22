"use client";
import { useEffect, useState } from "react";
import { clearLogs, getLogs, type Log } from "@/lib/activity";
import { useUser } from "@/lib/auth";
import { RequireRole } from "@/components/require-role";
import { Empty, PageHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";

function Logs() {
  const { user } = useUser(); const [logs, setLogs] = useState<Log[]>([]);
  useEffect(() => setLogs(getLogs()), []);
  return (
    <>
      <PageHeader title="Activity log" desc="Every important staff action is recorded here.">
        {user?.role === "superadmin" && logs.length > 0 && <Button variant="outline" onClick={() => { clearLogs(); setLogs([]); }}>Clear log</Button>}
      </PageHeader>
      {logs.length === 0 ? <Empty text="No activity recorded yet." /> : (
        <ul className="divide-y rounded-xl border bg-card">
          {logs.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
              <span><span className="font-medium">{l.actor}</span> <span className="text-muted-foreground">{l.text}</span></span>
              <span className="text-xs text-muted-foreground">{new Date(l.at).toLocaleString()}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
export default function Page() { return <RequireRole roles={["admin", "superadmin"]}><Logs /></RequireRole>; }