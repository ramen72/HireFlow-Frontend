import type { Permission, Role } from "@/lib/auth/types";

export const rolePermissions: Record<Role, Permission[]> = {
  SUPER_ADMIN: [
    "organizations:read", "organizations:create", "organizations:update", "organizations:delete",
    "users:read", "users:create", "users:update", "users:delete", "users:invite",
    "roles:read", "roles:assign", "roles:manage", "jobs:read", "jobs:create", "jobs:update",
    "jobs:publish", "jobs:delete", "candidates:read", "candidates:create", "candidates:update",
    "applications:read", "applications:update", "applications:evaluate", "interviews:read",
    "interviews:schedule", "interviews:feedback", "reports:read",
  ],
  ORGANIZATION_ADMIN: [
    "organizations:read", "organizations:update", "users:read", "users:create", "users:update",
    "users:invite", "roles:read", "roles:assign", "jobs:read", "jobs:create", "jobs:update",
    "jobs:publish", "jobs:delete", "candidates:read", "candidates:create", "candidates:update",
    "applications:read", "applications:update", "applications:evaluate", "interviews:read",
    "interviews:schedule", "interviews:feedback", "reports:read",
  ],
  RECRUITER: [
    "organizations:read", "users:read", "jobs:read", "jobs:create", "jobs:update", "jobs:publish",
    "candidates:read", "candidates:create", "candidates:update", "applications:read",
    "applications:update", "interviews:read", "interviews:schedule", "reports:read",
  ],
  HIRING_MANAGER: [
    "organizations:read", "jobs:read", "candidates:read", "applications:read",
    "applications:evaluate", "interviews:read", "interviews:feedback",
  ],
  INTERVIEWER: [
    "organizations:read", "candidates:read", "applications:read", "interviews:read",
    "interviews:feedback",
  ],
  CANDIDATE: [
    "organizations:read", "jobs:read", "candidates:read", "candidates:update",
    "applications:read", "applications:update", "interviews:read",
  ],
};
