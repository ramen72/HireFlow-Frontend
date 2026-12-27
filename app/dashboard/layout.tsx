"use client";
import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Briefcase, CalendarDays, ClipboardCheck, FileText, Handshake, History, KeyRound, LayoutDashboard, PlusCircle, Settings, ShieldCheck, UserRound, CreditCard, Users, type LucideIcon } from "lucide-react";
import { useUser, type Role } from "@/lib/auth";
import { RoleBadge } from "@/components/dashboard/ui";

const ALL: Role[] = ["candidate", "recruiter", "moderator", "admin", "superadmin"];
const nav: { href: string; label: string; icon: LucideIcon; roles: Role[] }[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, roles: ALL },
  { href: "/dashboard/profile", label: "Profile", icon: UserRound, roles: ["candidate"] },
  { href: "/dashboard/applications", label: "Applications", icon: FileText, roles: ["candidate", "admin", "superadmin"] },
  { href: "/dashboard/interviews", label: "Interviews", icon: CalendarDays, roles: ["candidate"] },
  { href: "/dashboard/offers", label: "Offers", icon: Handshake, roles: ["candidate"] },
  { href: "/dashboard/security", label: "Security", icon: KeyRound, roles: ALL },
  { href: "/recruiter", label: "Recruiting workspace", icon: Briefcase, roles: ["recruiter", "admin", "superadmin"] },
  { href: "/recruiter/interviews", label: "Interviews", icon: CalendarDays, roles: ["recruiter", "admin", "superadmin"] },
  { href: "/recruiter/scorecards", label: "Scorecards", icon: ClipboardCheck, roles: ["recruiter", "admin", "superadmin"] },
  { href: "/recruiter/new", label: "Post a job", icon: PlusCircle, roles: ["recruiter", "admin", "superadmin"] },
  { href: "/dashboard/jobs", label: "Jobs", icon: ShieldCheck, roles: ["moderator", "admin", "superadmin"] },
  { href: "/dashboard/users", label: "Users", icon: Users, roles: ["admin", "superadmin"] },
  { href: "/dashboard/billing", label: "Billing", icon: CreditCard, roles: ["recruiter", "admin", "superadmin"] },
  { href: "/dashboard/logs", label: "Activity log", icon: History, roles: ["admin", "superadmin"] },
  { href: "/dashboard/settings", label: "Settings", icon: Settings, roles: ["superadmin"] },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, ready } = useUser(); const router = useRouter(); const path = usePathname();
  useEffect(() => { if (ready && !user) router.replace(`/login?next=${encodeURIComponent(path)}`); }, [ready, user, router, path]);
  if (!ready || !user) return <p className="p-10 text-muted-foreground">Loading...</p>;
  const items = nav.filter((n) => n.roles.includes(user.role));
  const active = (h: string) => {
    if (h === "/recruiter") {
      return (
        path === "/recruiter" ||
        path.startsWith("/recruiter/jobs") ||
        path.startsWith("/recruiter/applications")
      );
    }
    if (h === "/dashboard" || h === "/recruiter/new") return path === h;
    return path === h || path.startsWith(`${h}/`);
  };
  const cls = (h: string) => `flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition ${active(h) ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"}`;
  return (
    <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6">
      <aside className="hidden w-60 shrink-0 md:block">
        <div className="sticky top-20 space-y-4">
          <div className="rounded-xl border bg-card p-4">
            <p className="truncate font-semibold">{user.name}</p>
            <p className="mb-2 truncate text-xs text-muted-foreground">{user.email}</p>
            <RoleBadge role={user.role} />
          </div>
          <nav className="space-y-1">{items.map(({ href, label, icon: I }) => <Link key={href} href={href} className={cls(href)}><I className="h-4 w-4" />{label}</Link>)}</nav>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <nav className="mb-5 flex gap-2 overflow-x-auto pb-1 md:hidden">{items.map(({ href, label, icon: I }) => <Link key={href} href={href} className={cls(href)}><I className="h-4 w-4" />{label}</Link>)}</nav>
        {children}
      </div>
    </div>
  );
}