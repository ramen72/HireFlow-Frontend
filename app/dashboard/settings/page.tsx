"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useUser } from "@/lib/auth";
import { logAction } from "@/lib/activity";
import { getSettings, saveSettings, type Settings } from "@/lib/settings";
import { RequireRole } from "@/components/require-role";
import { PageHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";

function Toggle({ on, onChange }: { on: boolean; onChange: () => void }) {
  return (
    <button role="switch" aria-checked={on} onClick={onChange} className={`relative h-6 w-11 shrink-0 rounded-full transition ${on ? "bg-primary" : "bg-muted-foreground/30"}`}>
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "left-[22px]" : "left-0.5"}`} />
    </button>
  );
}
function SettingsPage() {
  const { user } = useUser(); const [s, setS] = useState<Settings>({ requireApproval: true, allowSignup: true });
  useEffect(() => setS(getSettings()), []);
  function set(patch: Partial<Settings>, label: string) {
    const n = { ...s, ...patch }; setS(n); saveSettings(n); logAction(user?.email ?? "system", `Changed setting: ${label}`); toast.success("Saved");
  }
  function reset() {
    if (!window.confirm("Delete ALL demo data (users, jobs, applications, logs)?")) return;
    Object.keys(localStorage).filter((k) => k !== "user").forEach((k) => localStorage.removeItem(k));
    toast.success("Demo data cleared"); setS(getSettings());
  }
  const rows: [string, string, boolean, () => void][] = [
    ["Require job approval", "New jobs from recruiters stay pending until a moderator approves them.", s.requireApproval, () => set({ requireApproval: !s.requireApproval }, "job approval")],
    ["Allow new registrations", "When off, only existing accounts can log in.", s.allowSignup, () => set({ allowSignup: !s.allowSignup }, "registrations")],
  ];
  return (
    <>
      <PageHeader title="Settings" desc="Site-wide options. Only Super Admins can change these." />
      <div className="divide-y rounded-xl border bg-card">
        {rows.map(([t, d, on, fn]) => (
          <div key={t} className="flex items-center justify-between gap-4 p-5"><div><p className="font-medium">{t}</p><p className="text-sm text-muted-foreground">{d}</p></div><Toggle on={on} onChange={fn} /></div>
        ))}
      </div>
      <div className="mt-6 flex items-center justify-between gap-4 rounded-xl border border-red-500/30 p-5">
        <div><p className="font-medium text-red-600">Danger zone</p><p className="text-sm text-muted-foreground">Clear all demo data stored in this browser.</p></div>
        <Button variant="destructive" onClick={reset}>Reset demo data</Button>
      </div>
    </>
  );
}
export default function Page() { return <RequireRole role="superadmin"><SettingsPage /></RequireRole>; }