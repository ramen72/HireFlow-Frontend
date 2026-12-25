"use client";
import { useEffect, useState } from "react";
import { RequireRole } from "@/components/require-role";
import { useUser } from "@/lib/auth";
import { getApplications } from "@/lib/local";
import type { Application } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Applications() {
  const { user } = useUser(); const [apps, setApps] = useState<Application[]>([]);
  useEffect(() => setApps(getApplications().filter((a) => a.email === user?.email)), [user]);
  return (
    <RequireRole role="candidate">
      <main className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="mb-6 text-3xl font-bold">My Applications</h1>
        {apps.length === 0 && <p className="text-muted-foreground">No applications yet.</p>}
        <div className="space-y-4">
          {apps.map((a) => (
            <Card key={a.id}>
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle className="text-lg">{a.job.title} <span className="text-sm font-normal text-muted-foreground">@ {a.job.company}</span></CardTitle>
                <Badge>{a.status}</Badge>
              </CardHeader>
              <CardContent><p className="text-xs text-muted-foreground">{a.history.map((h) => `${h.status} (${new Date(h.at).toLocaleDateString()})`).join(" → ")}</p></CardContent>
            </Card>
          ))}
        </div>
      </main>
    </RequireRole>
  );
}
