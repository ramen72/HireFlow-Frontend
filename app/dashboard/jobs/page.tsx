"use client";

import { RequireRole } from "@/components/require-role";
import { useActiveOrganization } from "@/lib/organizations";
import { Empty, ErrorState, Loading, PageHeader } from "@/components/dashboard/ui";
import { OrganizationSwitcher } from "@/components/recruiter/organization-switcher";
import { JobsPanel } from "@/components/recruiter/jobs-panel";

function OrganizationJobs() {
  const org = useActiveOrganization();

  if (org.loading) return <Loading text="Loading organization..." />;
  if (org.error) return <ErrorState message={org.error} onRetry={org.reload} />;
  if (!org.active) return <Empty text="No active organization is available for your account." />;

  return (
    <>
      <PageHeader
        title="Jobs"
        desc="Every opening in the selected organization. Publish, pause, close and archive postings from one place."
      >
        <OrganizationSwitcher
          organizations={org.organizations}
          active={org.active}
          onSelect={org.selectOrganization}
        />
      </PageHeader>
      <JobsPanel
        key={`jobs-${org.active.id}`}
        canManage
        canAdminister
        showCreate
      />
    </>
  );
}

export default function Page() {
  return (
    <RequireRole roles={["moderator", "admin", "superadmin"]}>
      <OrganizationJobs />
    </RequireRole>
  );
}
