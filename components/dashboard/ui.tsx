import type { LucideIcon } from "lucide-react";
import { Loader2, RefreshCw } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ROLE_LABEL, type Role } from "@/lib/auth";

export const th = "px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground";
export const td = "px-4 py-3 align-middle";

const tone: Record<string, string> = {
  Applied: "bg-blue-500/10 text-blue-600", Shortlisted: "bg-purple-500/10 text-purple-600", Interview: "bg-amber-500/10 text-amber-600",
  Offer: "bg-cyan-500/10 text-cyan-600", Hired: "bg-green-500/10 text-green-600", Rejected: "bg-red-500/10 text-red-600",
  pending: "bg-amber-500/10 text-amber-600", approved: "bg-green-500/10 text-green-600", rejected: "bg-red-500/10 text-red-600",
  active: "bg-green-500/10 text-green-600", Active: "bg-green-500/10 text-green-600", banned: "bg-red-500/10 text-red-600",
  blocked: "bg-red-500/10 text-red-600", deleted: "bg-muted text-muted-foreground",
  Screening: "bg-sky-500/10 text-sky-600", Withdrawn: "bg-muted text-muted-foreground",
  Scheduled: "bg-amber-500/10 text-amber-600", Completed: "bg-muted text-muted-foreground", Cancelled: "bg-red-500/10 text-red-600",
  "No show": "bg-red-500/10 text-red-600", "No Show": "bg-red-500/10 text-red-600", Confirmed: "bg-green-500/10 text-green-600",
  Declined: "bg-red-500/10 text-red-600", Pending: "bg-amber-500/10 text-amber-600", Sent: "bg-blue-500/10 text-blue-600",
  Accepted: "bg-green-500/10 text-green-600", Expired: "bg-muted text-muted-foreground", Draft: "bg-muted text-muted-foreground",
  Approved: "bg-green-500/10 text-green-600", Published: "bg-green-500/10 text-green-600", Paused: "bg-amber-500/10 text-amber-600",
  Closed: "bg-red-500/10 text-red-600", Archived: "bg-muted text-muted-foreground",
  "Strong hire": "bg-green-500/10 text-green-600", Hire: "bg-green-500/10 text-green-600", Maybe: "bg-amber-500/10 text-amber-600",
  "No hire": "bg-red-500/10 text-red-600", "Strong no hire": "bg-red-500/10 text-red-600",
};
export const Pill = ({ text }: { text: string }) => <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${tone[text] ?? "bg-muted text-muted-foreground"}`}>{text}</span>;

const roleTone: Record<Role, string> = {
  candidate: "bg-slate-500/10 text-slate-600 dark:text-slate-300", recruiter: "bg-blue-500/10 text-blue-600", moderator: "bg-amber-500/10 text-amber-600",
  admin: "bg-purple-500/10 text-purple-600", superadmin: "bg-red-500/10 text-red-600",
};
export const RoleBadge = ({ role, label }: { role: Role; label?: string }) => <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${roleTone[role]}`}>{label ?? ROLE_LABEL[role]}</span>;

export function PageHeader({ title, desc, children }: { title: string; desc?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-2xl font-bold">{title}</h1>{desc && <p className="mt-1 text-sm text-muted-foreground">{desc}</p>}</div>
      {children}
    </div>
  );
}
export function Stat({ icon: Icon, label, value, color = "text-primary bg-primary/10" }: { icon: LucideIcon; label: string; value: number; color?: string }) {
  return (
    <Card><CardContent className="flex items-center gap-4 p-5">
      <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${color}`}><Icon className="h-6 w-6" /></div>
      <div><p className="text-2xl font-bold">{value.toLocaleString()}</p><p className="text-sm text-muted-foreground">{label}</p></div>
    </CardContent></Card>
  );
}
export const TableWrap = ({ children }: { children: React.ReactNode }) => <div className="overflow-x-auto rounded-xl border bg-card"><table className="w-full min-w-[640px] text-sm">{children}</table></div>;
export const Empty = ({ text }: { text: string }) => <p className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">{text}</p>;
export function Loading({ text = "Loading..." }: { text?: string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border bg-card p-10 text-sm text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin" /> {text}
    </div>
  );
}
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/25 bg-destructive/5 p-5 text-sm text-destructive">
      <span>{message}</span>
      {onRetry && (
        <Button size="sm" variant="outline" onClick={onRetry}>
          <RefreshCw className="h-3.5 w-3.5" /> Retry
        </Button>
      )}
    </div>
  );
}
export const selectCls = "h-9 rounded-md border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";