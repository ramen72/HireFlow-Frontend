"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  CalendarDays,
  Clock,
  FileText,
  Handshake,
  UserCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useUser } from "@/lib/auth";
import { getErrorMessage } from "@/lib/http";
import { useActiveOrganization } from "@/lib/organizations";
import { isTerminalApplicationStatus, listMyApplications, listMyInterviews, listMyOffers } from "@/lib/candidate-portal";
import { getDashboardOverview, type DashboardOverview } from "@/lib/recruiter";
import { getUserStats, type UserStats } from "@/lib/users";
import { Empty, ErrorState, Loading, PageHeader, RoleBadge, Stat } from "@/components/dashboard/ui";
import { OrganizationSwitcher } from "@/components/recruiter/organization-switcher";
import { Button } from "@/components/ui/button";

type S = { label: string; value: number; icon: LucideIcon; color?: string };

const candidateLinks: [string, string][] = [
  ["Browse jobs", "/jobs"],
  ["My applications", "/dashboard/applications"],
  ["Interviews", "/dashboard/interviews"],
  ["Offers", "/dashboard/offers"],
  ["My profile", "/dashboard/profile"],
];

const staffLinks: Record<string, [string, string][]> = {
  recruiter: [
    ["Recruiting workspace", "/recruiter"],
    ["Interviews", "/recruiter/interviews"],
    ["Scorecards", "/recruiter/scorecards"],
    ["Post a job", "/recruiter/new"],
    ["Security", "/dashboard/security"],
  ],
  moderator: [["Jobs", "/dashboard/jobs"], ["Security", "/dashboard/security"]],
  admin: [
    ["Recruiting workspace", "/recruiter"],
    ["Interviews", "/recruiter/interviews"],
    ["Scorecards", "/recruiter/scorecards"],
    ["Jobs", "/dashboard/jobs"],
    ["Manage users", "/dashboard/users"],
    ["Security", "/dashboard/security"],
  ],
  superadmin: [
    ["Recruiting workspace", "/recruiter"],
    ["Interviews", "/recruiter/interviews"],
    ["Scorecards", "/recruiter/scorecards"],
    ["Jobs", "/dashboard/jobs"],
    ["Manage users", "/dashboard/users"],
    ["Security", "/dashboard/security"],
    ["Settings", "/dashboard/settings"],
  ],
};

function CandidateOverview({ userId }: { userId: string }) {
  const [stats, setStats] = useState<S[]>([
    { label: "Applications", value: 0, icon: FileText },
    { label: "In progress", value: 0, icon: Clock, color: "text-amber-600 bg-amber-500/10" },
    { label: "Upcoming interviews", value: 0, icon: CalendarDays, color: "text-purple-600 bg-purple-500/10" },
    { label: "Offers", value: 0, icon: Handshake, color: "text-green-600 bg-green-500/10" },
  ]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    const now = Date.now();
    Promise.all([listMyApplications({ limit: 100 }), listMyInterviews({ limit: 100 }), listMyOffers({ limit: 100 })])
      .then(([apps, interviews, offers]) => {
        if (!active) return;
        setStats([
          { label: "Applications", value: apps.pagination.total, icon: FileText },
          {
            label: "In progress",
            value: apps.items.filter((a) => !isTerminalApplicationStatus(a.status)).length,
            icon: Clock,
            color: "text-amber-600 bg-amber-500/10",
          },
          {
            label: "Upcoming interviews",
            value: interviews.items.filter(
              (i) => i.status === "SCHEDULED" && new Date(i.scheduledAt).getTime() >= now
            ).length,
            icon: CalendarDays,
            color: "text-purple-600 bg-purple-500/10",
          },
          { label: "Offers", value: offers.pagination.total, icon: Handshake, color: "text-green-600 bg-green-500/10" },
        ]);
      })
      .catch((err: unknown) => {
        if (active) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId, reloadKey]);

  return (
    <>
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-hidden>
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="h-[88px] animate-pulse rounded-xl border bg-card" />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <Stat key={stat.label} {...stat} />
          ))}
        </div>
      )}
      <div className="mt-8 rounded-xl border bg-card p-6">
        <h2 className="mb-3 font-semibold">Quick actions</h2>
        <div className="flex flex-wrap gap-2">
          {candidateLinks.map(([label, href]) => (
            <Button key={href} variant="outline" asChild>
              <Link href={href}>{label}</Link>
            </Button>
          ))}
        </div>
      </div>
    </>
  );
}

function StaffOverview({ role }: { role: string }) {
  const org = useActiveOrganization();
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [userStats, setUserStats] = useState<UserStats | null>(null);

  const activeOrgId = org.active?.id ?? null;
  const isPlatformAdmin = role === "admin" || role === "superadmin";

  useEffect(() => {
    if (!activeOrgId) return;
    let active = true;
    setLoading(true);
    setError(null);
    getDashboardOverview()
      .then((data) => {
        if (active) setOverview(data);
      })
      .catch((err: unknown) => {
        if (active) {
          setOverview(null);
          setError(getErrorMessage(err));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeOrgId, reloadKey]);

  useEffect(() => {
    if (!isPlatformAdmin) return;
    let active = true;
    getUserStats()
      .then((data) => {
        if (active) setUserStats(data);
      })
      .catch(() => {
        if (active) setUserStats(null);
      });
    return () => {
      active = false;
    };
  }, [isPlatformAdmin]);

  const links = staffLinks[role] ?? [];

  const stats: S[] = overview
    ? [
        isPlatformAdmin
          ? { label: "Total users", value: userStats?.total ?? 0, icon: Users }
          : { label: "Jobs posted", value: overview.jobs.total, icon: Briefcase },
        {
          label: "Published jobs",
          value: overview.jobs.published,
          icon: Briefcase,
          color: "text-sky-600 bg-sky-500/10",
        },
        {
          label: "Active applications",
          value: overview.applications.active,
          icon: FileText,
          color: "text-purple-600 bg-purple-500/10",
        },
        {
          label: "Hired",
          value: overview.applications.byStatus.HIRED ?? 0,
          icon: UserCheck,
          color: "text-green-600 bg-green-500/10",
        },
      ]
    : [];

  return (
    <>
      {org.error ? (
        <ErrorState message={org.error} onRetry={org.reload} />
      ) : !org.loading && !org.active ? (
        <Empty text="No active organization is available for your account." />
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span>Organization</span>
              <OrganizationSwitcher
                organizations={org.organizations}
                active={org.active}
                onSelect={org.selectOrganization}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              {overview
                ? `${overview.jobs.published} published · ${overview.jobs.draft} drafts · ${overview.jobs.paused} paused`
                : "Live hiring metrics for the selected organization."}
            </p>
          </div>

          {org.loading || (loading && !overview) ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-hidden>
              {[0, 1, 2, 3].map((item) => (
                <div key={item} className="h-[88px] animate-pulse rounded-xl border bg-card" />
              ))}
            </div>
          ) : error ? (
            <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map((stat) => (
                <Stat key={stat.label} {...stat} />
              ))}
            </div>
          )}
        </>
      )}

      <div className="mt-8 rounded-xl border bg-card p-6">
        <h2 className="mb-3 font-semibold">Quick actions</h2>
        <div className="flex flex-wrap gap-2">
          {links.map(([label, href]) => (
            <Button key={href} variant="outline" asChild>
              <Link href={href}>{label}</Link>
            </Button>
          ))}
        </div>
      </div>
    </>
  );
}

export default function Overview() {
  const { user } = useUser();
  if (!user) return null;
  return (
    <>
      <PageHeader title={`Welcome back, ${user.name}`} desc="Here is what is happening on HireFlow.">
        <RoleBadge role={user.role} />
      </PageHeader>
      {user.role === "candidate" ? <CandidateOverview userId={user.id} /> : <StaffOverview role={user.role} />}
    </>
  );
}
