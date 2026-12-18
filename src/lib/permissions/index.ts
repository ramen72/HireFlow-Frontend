import { rolePermissions } from "@/lib/permissions/config";
import type { AuthUser, Permission, Role } from "@/lib/auth/types";

export function getUserPermissions(user: AuthUser | null | undefined): Permission[] {
  if (!user) return [];
  return user.permissions?.length ? user.permissions : rolePermissions[user.role] ?? [];
}

export function hasPermission(user: AuthUser | null | undefined, permission: Permission) {
  return getUserPermissions(user).includes(permission);
}

export function hasAnyPermission(user: AuthUser | null | undefined, permissions: Permission[]) {
  return permissions.some((permission) => hasPermission(user, permission));
}

export function hasAllPermissions(user: AuthUser | null | undefined, permissions: Permission[]) {
  return permissions.every((permission) => hasPermission(user, permission));
}

export function hasRole(user: AuthUser | null | undefined, roles: Role | Role[]) {
  if (!user) return false;
  return Array.isArray(roles) ? roles.includes(user.role) : user.role === roles;
}

export function getDefaultDashboardRoute(role: Role) {
  const routes: Record<Role, string> = {
    SUPER_ADMIN: "/super-admin/dashboard",
    ORGANIZATION_ADMIN: "/organization/dashboard",
    RECRUITER: "/recruiter/dashboard",
    HIRING_MANAGER: "/hiring-manager/dashboard",
    INTERVIEWER: "/interviewer/dashboard",
    CANDIDATE: "/candidate/dashboard",
  };
  return routes[role];
}

export function canAccessRoute(user: AuthUser | null | undefined, allowedRoles?: Role[]) {
  if (!user) return false;
  return !allowedRoles || hasRole(user, allowedRoles);
}
