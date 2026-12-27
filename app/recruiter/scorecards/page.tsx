"use client";

import Link from "next/link";
import { CalendarClock } from "lucide-react";
import { RequireRole } from "@/components/require-role";
import { useUser } from "@/lib/auth";
import { useActiveOrganization } from "@/lib/organizations";
import { canManageEvaluationForms } from "@/lib/interviews";
import { Empty, ErrorState, Loading, PageHeader } from "@/components/dashboard/ui";
import { OrganizationSwitcher } from "@/components/recruiter/organization-switcher";
import { EvaluationFormsPanel } from "@/components/recruiter/evaluation-forms-panel";
import { Button } from "@/components/ui/button";

function ScorecardsWorkspace() {
  const { user } = useUser();
  const org = useActiveOrganization();
  const canManage = canManageEvaluationForms(user?.backendRole ?? "CANDIDATE");

  if (org.loading) return <Loading text="Loading organization..." />;
  if (org.error) return <ErrorState message={org.error} onRetry={org.reload} />;
  if (!org.active) return <Empty text="No active organization is available for your account." />;

  return (
    <>
      <PageHeader
        title="Scorecards"
        desc="Build structured evaluation forms that panelists complete after interviews."
      >
        <div className="flex flex-wrap items-center gap-2">
          <OrganizationSwitcher
            organizations={org.organizations}
            active={org.active}
            onSelect={org.selectOrganization}
          />
          <Button asChild variant="outline">
            <Link href="/recruiter/interviews">
              <CalendarClock className="h-4 w-4" /> Interviews
            </Link>
          </Button>
        </div>
      </PageHeader>

      {!canManage ? (
        <div className="mb-5 rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
          You can view the scorecard forms your organization uses. Managers and admins can create or edit
          forms, and assigned panelists submit scorecards from an interview page.
        </div>
      ) : null}

      <EvaluationFormsPanel key={`forms-${org.active.id}`} canManage={canManage} />
    </>
  );
}

export default function RecruiterScorecardsPage() {
  return (
    <RequireRole roles={["recruiter", "admin", "superadmin"]}>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <ScorecardsWorkspace />
      </main>
    </RequireRole>
  );
}
