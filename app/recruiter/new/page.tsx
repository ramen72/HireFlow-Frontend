"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { RequireRole } from "@/components/require-role";
import { useUser } from "@/lib/auth";
import { useActiveOrganization } from "@/lib/organizations";
import { JobForm } from "@/components/recruiter/job-form";
import { OrganizationSwitcher } from "@/components/recruiter/organization-switcher";
import { Empty, ErrorState, Loading, PageHeader } from "@/components/dashboard/ui";

function NewJob() {
  const router = useRouter();
  const { user } = useUser();
  const org = useActiveOrganization();
  const canManage = ["ORGANIZATION_ADMIN", "SUPER_ADMIN", "RECRUITER", "HR"].includes(
    user?.backendRole ?? ""
  );

  if (org.loading) return <Loading text="Loading organization..." />;
  if (org.error) return <ErrorState message={org.error} onRetry={org.reload} />;
  if (!org.active) return <Empty text="No active organization is available for your account." />;
  if (!canManage) return <Empty text="Your role cannot create job postings." />;

  return (
    <>
      <Link
        href="/recruiter"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Back to workspace
      </Link>
      <PageHeader
        title="Post a job"
        desc="Create a new opening for your organization. Save it as a draft or publish it right away."
      >
        <OrganizationSwitcher
          organizations={org.organizations}
          active={org.active}
          onSelect={org.selectOrganization}
        />
      </PageHeader>
      <JobForm
        mode="create"
        onSaved={(job) => router.push(`/recruiter/jobs/${job.id}`)}
        onCancel={() => router.push("/recruiter")}
      />
    </>
  );
}

export default function NewJobPage() {
  return (
    <RequireRole roles={["recruiter", "admin", "superadmin"]}>
      <main className="mx-auto max-w-4xl px-4 py-8">
        <NewJob />
      </main>
    </RequireRole>
  );
}
