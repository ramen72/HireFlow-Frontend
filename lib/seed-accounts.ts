import type { BackendRole } from "./auth";

export const SEED_PASSWORD = "HireFlow@2026";

export type SeedAccount = {
  role: BackendRole;
  /** Short label shown on the quick sign-in button. */
  label: string;
  name: string;
  email: string;
  password: string;
};

// Dev-only accounts. Keep in sync with HireFlow-Backend/prisma/seed.ts.
// `role` is the backend role from the JWT/user payload; it is mapped to the UI Role by lib/auth.ts.
export const SEED_ACCOUNTS: SeedAccount[] = [
  { role: "SUPER_ADMIN", label: "Super Admin", name: "Super Admin", email: "superadmin@hireflow.test", password: SEED_PASSWORD },
  // Peer super admin used to test super-admin-to-super-admin actions (e.g. demoting another super admin).
  { role: "SUPER_ADMIN", label: "Super Admin 2", name: "Super Admin 2", email: "superadmin2@hireflow.test", password: SEED_PASSWORD },
  { role: "ORGANIZATION_ADMIN", label: "Organization Admin", name: "Organization Admin", email: "orgadmin@hireflow.test", password: SEED_PASSWORD },
  { role: "RECRUITER", label: "Recruiter", name: "Recruiter", email: "recruiter@hireflow.test", password: SEED_PASSWORD },
  { role: "HR", label: "HR Manager", name: "HR Manager", email: "hr@hireflow.test", password: SEED_PASSWORD },
  { role: "HIRING_MANAGER", label: "Hiring Manager", name: "Hiring Manager", email: "hiringmanager@hireflow.test", password: SEED_PASSWORD },
  { role: "INTERVIEWER", label: "Interviewer", name: "Interviewer", email: "interviewer@hireflow.test", password: SEED_PASSWORD },
  { role: "CANDIDATE", label: "Candidate", name: "Candidate", email: "candidate@hireflow.test", password: SEED_PASSWORD },
];
