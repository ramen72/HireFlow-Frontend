export type Role =
  | "SUPER_ADMIN"
  | "ORGANIZATION_ADMIN"
  | "RECRUITER"
  | "HIRING_MANAGER"
  | "INTERVIEWER"
  | "CANDIDATE";

export type Permission =
  | "organizations:read"
  | "organizations:create"
  | "organizations:update"
  | "organizations:delete"
  | "users:read"
  | "users:create"
  | "users:update"
  | "users:delete"
  | "users:invite"
  | "roles:read"
  | "roles:assign"
  | "roles:manage"
  | "jobs:read"
  | "jobs:create"
  | "jobs:update"
  | "jobs:publish"
  | "jobs:delete"
  | "candidates:read"
  | "candidates:create"
  | "candidates:update"
  | "applications:read"
  | "applications:update"
  | "applications:evaluate"
  | "interviews:read"
  | "interviews:schedule"
  | "interviews:feedback"
  | "reports:read";

export type OrganizationMembership = {
  id: string;
  name: string;
  slug: string;
  role: Role;
  status?: "ACTIVE" | "BLOCKED";
};

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatarUrl?: string;
  emailVerified?: boolean;
  permissions?: Permission[];
  organizations?: OrganizationMembership[];
};
