"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Briefcase, FileText, Plus, UserCheck, Users } from "lucide-react";
import { RequireRole } from "@/components/require-role";
import { useUser } from "@/lib/auth";
import { useActiveOrganization } from "@/lib/organizations";
import { getErrorMessage } from "@/lib/http";
import { getDashboardOverview, type DashboardOverview } from "@/lib/recruiter";
import { Empty, ErrorState, Loading, PageHeader, Stat } from "@/components/dashboard/ui";
import { OrganizationSwitcher } from "@/components/recruiter/organization-switcher";
import { JobsPanel } from "@/components/recruiter/jobs-panel";
import { ApplicationsPanel } from "@/components/recruiter/applications-panel";
import { Button } from "@/components/ui/button";

type Tab = "jobs" | "applicants";

function Workspace() {
  const { user } = useUser();
  const org = useActiveOrganization();
  const [tab, setTab] = useState<Tab>("jobs");
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [overviewKey, setOverviewKey] = useState(0);

  const activeOrgId = org.active?.id ?? null;
  const loadOverview = useCallback(async () => {
    if (!activeOrgId) return;
    setOverviewLoading(true);
    setOverviewError(null);
    try {
      setOverview(await getDashboardOverview());
    } catch (error) {
      setOverviewError(getErrorMessage(error));
    } finally {
      setOverviewLoading(false);
    }
  }, [activeOrgId, overviewKey]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const backendRole = user?.backendRole ?? "CANDIDATE";
  const canManageJobs = ["ORGANIZATION_ADMIN", "SUPER_ADMIN", "RECRUITER", "HR"].includes(backendRole);
  const canAdministerJobs = ["ORGANIZATION_ADMIN", "SUPER_ADMIN"].includes(backendRole);
  const canManageStages = ["ORGANIZATION_ADMIN", "SUPER_ADMIN", "RECRUITER", "HR", "HIRING_MANAGER"].includes(
    backendRole
  );

  if (org.loading) return <Loading text="Loading organization..." />;
  if (org.error) return <ErrorState message={org.error} onRetry={org.reload} />;
  if (!org.active) return <Empty text="No active organization is available for your account." />;

  const stats = overview
    ? [
        { label: "Published jobs", value: overview.jobs.published, icon: Briefcase },
        { label: "Active vacancies", value: overview.jobs.activeVacancies, icon: Users, color: "text-blue-600 bg-blue-500/10" },
        { label: "Active applications", value: overview.applications.active, icon: FileText, color: "text-purple-600 bg-purple-500/10" },
        { label: "Hired", value: overview.applications.byStatus.HIRED ?? 0, icon: UserCheck, color: "text-green-600 bg-green-500/10" },
      ]
    : [];

  const tabClass = (value: Tab) =>
    `rounded-md px-3.5 py-1.5 text-sm font-medium transition ${
      tab === value ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
    }`;

  return (
    <>
      <PageHeader
        title="Recruiter workspace"
        desc="Post jobs, manage their lifecycle, and move applicants through every hiring stage."
      >
        <div className="flex flex-wrap items-center gap-2">
          <OrganizationSwitcher
            organizations={org.organizations}
            active={org.active}
            onSelect={org.selectOrganization}
          />
          {canManageJobs && (
            <Button asChild>
              <Link href="/recruiter/new">
                <Plus className="h-4 w-4" /> Post a job
              </Link>
            </Button>
          )}
        </div>
      </PageHeader>

      {overviewError ? (
        <ErrorState message={overviewError} onRetry={() => setOverviewKey((key) => key + 1)} />
      ) : overviewLoading || !overview ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-hidden>
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="h-[88px] animate-pulse rounded-xl border bg-card" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <Stat key={stat.label} {...stat} />
          ))}
        </div>
      )}

      <div className="mt-8 mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border bg-card p-1" role="tablist" aria-label="Recruiter workspace sections">
          <button type="button" role="tab" aria-selected={tab === "jobs"} className={tabClass("jobs")} onClick={() => setTab("jobs")}>
            Jobs{overview ? ` (${overview.jobs.total})` : ""}
          </button>
          <button type="button" role="tab" aria-selected={tab === "applicants"} className={tabClass("applicants")} onClick={() => setTab("applicants")}>
            Applicants{overview ? ` (${overview.applications.total})` : ""}
          </button>
        </div>
        <p className="text-xs text-muted-foreground">
          {tab === "jobs" ? "Draft, publish, pause and close openings." : "Review and advance candidates through the pipeline."}
        </p>
      </div>

      {tab === "jobs" ? (
        <JobsPanel
          key={`jobs-${org.active.id}`}
          canManage={canManageJobs}
          canAdminister={canAdministerJobs}
          onChanged={() => setOverviewKey((key) => key + 1)}
          showCreate={false}
        />
      ) : (
        <ApplicationsPanel
          key={`applicants-${org.active.id}`}
          canManageStages={canManageStages}
          onChanged={() => setOverviewKey((key) => key + 1)}
        />
      )}
    </>
  );
}

export default function RecruiterWorkspacePage() {
  return (
    <RequireRole roles={["recruiter", "admin", "superadmin"]}>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Workspace />
      </main>
    </RequireRole>
  );
}
