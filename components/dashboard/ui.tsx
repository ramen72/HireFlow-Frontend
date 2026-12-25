import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { ROLE_LABEL, type Role } from "@/lib/auth";

export const th = "px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground";
export const td = "px-4 py-3 align-middle";

const tone: Record<string, string> = {
  Applied: "bg-blue-500/10 text-blue-600", Shortlisted: "bg-purple-500/10 text-purple-600", Interview: "bg-amber-500/10 text-amber-600",
  Offer: "bg-cyan-500/10 text-cyan-600", Hired: "bg-green-500/10 text-green-600", Rejected: "bg-red-500/10 text-red-600",
  pending: "bg-amber-500/10 text-amber-600", approved: "bg-green-500/10 text-green-600", rejected: "bg-red-500/10 text-red-600",
  active: "bg-green-500/10 text-green-600", banned: "bg-red-500/10 text-red-600",
  blocked: "bg-red-500/10 text-red-600", deleted: "bg-muted text-muted-foreground",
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
export const selectCls = "h-9 rounded-md border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";