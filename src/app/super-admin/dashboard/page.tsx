"use client";

import { Building2, CircleDollarSign, Users, ShieldCheck } from "lucide-react";
import { StatCard } from "@/components/dashboard/stat-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function SuperAdminDashboard() {
  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold">Platform overview</h1><p className="text-sm text-muted-foreground">Monitor organizations and platform-wide activity</p></div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Organizations" value="—" detail="Live platform data" icon={Building2} />
        <StatCard label="Registered users" value="—" detail="Live platform data" icon={Users} />
        <StatCard label="Active organizations" value="—" detail="Live platform data" icon={ShieldCheck} />
        <StatCard label="Growth" value="—" detail="Live analytics data" icon={CircleDollarSign} />
      </div>
      <Card><CardHeader><CardTitle>Recent organizations</CardTitle><CardDescription>Organization registrations will appear here</CardDescription></CardHeader><CardContent><div className="grid min-h-48 place-items-center rounded-lg border border-dashed text-sm text-muted-foreground">No organization data source configured</div></CardContent></Card>
    </div>
  );
}
