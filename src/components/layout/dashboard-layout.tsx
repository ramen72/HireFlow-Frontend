"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useTheme } from "next-themes";
import {
  Bell, Building2, BriefcaseBusiness, ChevronDown, LayoutDashboard, Menu, Moon, Settings,
  Sun, Users, UserRound, CalendarDays, ClipboardCheck, LogOut, X,
} from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import type { Role } from "@/lib/auth/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type NavItem = { label: string; href: string; icon: typeof LayoutDashboard };

const navByRole: Record<Role, NavItem[]> = {
  SUPER_ADMIN: [
    { label: "Dashboard", href: "/super-admin/dashboard", icon: LayoutDashboard },
    { label: "Organizations", href: "/super-admin/organizations", icon: Building2 },
    { label: "Users", href: "/super-admin/users", icon: Users },
    { label: "Roles", href: "/super-admin/roles", icon: UserRound },
    { label: "Settings", href: "/super-admin/settings", icon: Settings },
  ],
  ORGANIZATION_ADMIN: [
    { label: "Dashboard", href: "/organization/dashboard", icon: LayoutDashboard },
    { label: "Departments", href: "/organization/departments", icon: Building2 },
    { label: "Teams", href: "/organization/teams", icon: Users },
    { label: "Members", href: "/organization/members", icon: UserRound },
    { label: "Settings", href: "/organization/settings", icon: Settings },
  ],
  RECRUITER: [
    { label: "Dashboard", href: "/recruiter/dashboard", icon: LayoutDashboard },
    { label: "Jobs", href: "/recruiter/jobs", icon: BriefcaseBusiness },
    { label: "Candidates", href: "/recruiter/candidates", icon: Users },
  ],
  HIRING_MANAGER: [
    { label: "Dashboard", href: "/hiring-manager/dashboard", icon: LayoutDashboard },
    { label: "Assigned jobs", href: "/hiring-manager/jobs", icon: BriefcaseBusiness },
    { label: "Evaluations", href: "/hiring-manager/evaluations", icon: ClipboardCheck },
  ],
  INTERVIEWER: [
    { label: "Dashboard", href: "/interviewer/dashboard", icon: LayoutDashboard },
    { label: "Interviews", href: "/interviewer/interviews", icon: CalendarDays },
  ],
  CANDIDATE: [
    { label: "Dashboard", href: "/candidate/dashboard", icon: LayoutDashboard },
    { label: "Find jobs", href: "/candidate/jobs", icon: BriefcaseBusiness },
    { label: "Applications", href: "/candidate/applications", icon: ClipboardCheck },
    { label: "Profile", href: "/candidate/profile", icon: UserRound },
  ],
};

export function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  if (!user) return null;
  const navItems = navByRole[user.role] ?? [];

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between px-5">
        <Link href="/" className="flex items-center gap-2 font-bold"><span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground">H</span>HireFlow</Link>
        <button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close navigation"><X className="h-5 w-5" /></button>
      </div>
      <nav className="flex-1 space-y-1 px-3 py-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className={cn("flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground", active && "bg-accent text-accent-foreground")}>
              <Icon className="h-4 w-4" />{item.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t p-3">
        <button onClick={() => void logout()} className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent"><LogOut className="h-4 w-4" />Sign out</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r bg-card lg:block">{sidebar}</aside>
      {open && <><button className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setOpen(false)} aria-label="Close overlay" /><aside className="fixed inset-y-0 left-0 z-50 w-72 border-r bg-card lg:hidden">{sidebar}</aside></>}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-background/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open navigation"><Menu className="h-5 w-5" /></Button>
            {user.organizations?.length ? (
              <label className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm">
                <Building2 className="h-4 w-4" />
                <span className="sr-only">Organization</span>
                <select
                  className="max-w-44 bg-transparent outline-none"
                  defaultValue={typeof window !== "undefined" ? window.localStorage.getItem("hireflow.activeOrganization") ?? user.organizations[0].id : user.organizations[0].id}
                  onChange={(event) => {
                    window.localStorage.setItem("hireflow.activeOrganization", event.target.value);
                    window.location.reload();
                  }}
                >
                  {user.organizations.map((organization) => (
                    <option key={organization.id} value={organization.id}>{organization.name}</option>
                  ))}
                </select>
              </label>
            ) : null}
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" aria-label="Notifications"><Bell className="h-5 w-5" /></Button>
            <Button variant="ghost" size="icon" aria-label="Toggle theme" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>{theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}</Button>
            <div className="ml-2 hidden text-right sm:block"><p className="text-sm font-medium">{user.name}</p><p className="text-xs text-muted-foreground">{user.role.replaceAll("_", " ")}</p></div>
          </div>
        </header>
        <main className="p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
