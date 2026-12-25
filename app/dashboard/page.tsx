"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { BadgeCheck, Ban, Briefcase, CalendarDays, CheckCircle2, Clock, FileText, Handshake, ShieldCheck, Users, XCircle, type LucideIcon } from "lucide-react";
import { useUser } from "@/lib/auth";
import { getApplications, getMyJobs } from "@/lib/local";
import { isTerminalApplicationStatus, listMyApplications, listMyInterviews, listMyOffers } from "@/lib/candidate-portal";
import { getUserStats, type UserStats } from "@/lib/users";
import { PageHeader, RoleBadge, Stat } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";

type S = { label: string; value: number; icon: LucideIcon; color?: string };
const links: Record<string, [string, string][]> = {
  candidate: [["Browse jobs", "/jobs"], ["My applications", "/dashboard/applications"], ["Interviews", "/dashboard/interviews"], ["Offers", "/dashboard/offers"], ["My profile", "/dashboard/profile"]],
  recruiter: [["Post a job", "/recruiter/new"], ["Review applicants", "/recruiter"]],
  moderator: [["Review pending jobs", "/dashboard/jobs"]],
  admin: [["Manage users", "/dashboard/users"], ["Job moderation", "/dashboard/jobs"], ["Activity log", "/dashboard/logs"]],
  superadmin: [["Manage users", "/dashboard/users"], ["Job moderation", "/dashboard/jobs"], ["Settings", "/dashboard/settings"]],
};

export default function Overview() {
  const { user } = useUser(); const [stats, setStats] = useState<S[]>([]);
  const [userStats, setUserStats] = useState<UserStats>({ total: 0, staff: 0, suspended: 0 });
  useEffect(() => {
    if (!user || (user.role !== "admin" && user.role !== "superadmin")) return;
    let active = true;
    getUserStats()
      .then((data) => { if (active) setUserStats(data); })
      .catch(() => { if (active) setUserStats({ total: 0, staff: 0, suspended: 0 }); });
    return () => { active = false; };
  }, [user]);
  useEffect(() => {
    if (!user) return;
    if (user.role === "candidate") {
      let active = true;
      const build = (applications: number, inProgress: number, interviews: number, offers: number): S[] => [
        { label: "Applications", value: applications, icon: FileText },
        { label: "In progress", value: inProgress, icon: Clock, color: "text-amber-600 bg-amber-500/10" },
        { label: "Upcoming interviews", value: interviews, icon: CalendarDays, color: "text-purple-600 bg-purple-500/10" },
        { label: "Offers", value: offers, icon: Handshake, color: "text-green-600 bg-green-500/10" },
      ];
      setStats(build(0, 0, 0, 0));
      const now = Date.now();
      Promise.all([
        listMyApplications({ limit: 100 }),
        listMyInterviews({ limit: 100 }),
        listMyOffers({ limit: 100 }),
      ])
        .then(([apps, interviews, offers]) => {
          if (!active) return;
          setStats(
            build(
              apps.pagination.total,
              apps.items.filter((a) => !isTerminalApplicationStatus(a.status)).length,
              interviews.items.filter((i) => i.status === "SCHEDULED" && new Date(i.scheduledAt).getTime() >= now).length,
              offers.pagination.total
            )
          );
        })
        .catch(() => { if (active) setStats(build(0, 0, 0, 0)); });
      return () => { active = false; };
    }
    const apps = getApplications(), jobs = getMyJobs();
    const st = (s?: string) => s ?? "approved";
    const count = (f: (x: (typeof jobs)[number]) => boolean) => jobs.filter(f).length;
    const myJobs = jobs.filter((j) => j.ownerEmail === user.email);
    const map: Record<string, S[]> = {
      recruiter: [
        { label: "Jobs posted", value: myJobs.length, icon: Briefcase },
        { label: "Pending review", value: myJobs.filter((j) => st(j.status) === "pending").length, icon: Clock, color: "text-amber-600 bg-amber-500/10" },
        { label: "Applicants", value: apps.filter((a) => myJobs.some((j) => j.id === a.job.id)).length, icon: Users, color: "text-purple-600 bg-purple-500/10" },
        { label: "Hired", value: apps.filter((a) => a.status === "Hired" && myJobs.some((j) => j.id === a.job.id)).length, icon: BadgeCheck, color: "text-green-600 bg-green-500/10" },
      ],
      moderator: [
        { label: "Pending jobs", value: count((j) => st(j.status) === "pending"), icon: Clock, color: "text-amber-600 bg-amber-500/10" },
        { label: "Approved", value: count((j) => st(j.status) === "approved"), icon: CheckCircle2, color: "text-green-600 bg-green-500/10" },
        { label: "Rejected", value: count((j) => st(j.status) === "rejected"), icon: XCircle, color: "text-red-600 bg-red-500/10" },
        { label: "Total jobs", value: jobs.length, icon: Briefcase },
      ],
      admin: [
        { label: "Users", value: userStats.total, icon: Users },
        { label: "Jobs", value: jobs.length, icon: Briefcase, color: "text-blue-600 bg-blue-500/10" },
        { label: "Applications", value: apps.length, icon: FileText, color: "text-purple-600 bg-purple-500/10" },
        { label: "Pending jobs", value: count((j) => st(j.status) === "pending"), icon: Clock, color: "text-amber-600 bg-amber-500/10" },
      ],
      superadmin: [
        { label: "Total users", value: userStats.total, icon: Users },
        { label: "Staff accounts", value: userStats.staff, icon: ShieldCheck, color: "text-purple-600 bg-purple-500/10" },
        { label: "Suspended", value: userStats.suspended, icon: Ban, color: "text-red-600 bg-red-500/10" },
        { label: "Pending jobs", value: count((j) => st(j.status) === "pending"), icon: Clock, color: "text-amber-600 bg-amber-500/10" },
      ],
    };
    setStats(map[user.role] ?? []);
  }, [user, userStats]);
  if (!user) return null;
  return (
    <>
      <PageHeader title={`Welcome back, ${user.name}`} desc="Here is what is happening on JobHub."><RoleBadge role={user.role} /></PageHeader>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map((s) => <Stat key={s.label} {...s} />)}</div>
      <div className="mt-8 rounded-xl border bg-card p-6">
        <h2 className="mb-3 font-semibold">Quick actions</h2>
        <div className="flex flex-wrap gap-2">{links[user.role].map(([l, h]) => <Button key={h} variant="outline" asChild><Link href={h}>{l}</Link></Button>)}</div>
      </div>
    </>
  );
}