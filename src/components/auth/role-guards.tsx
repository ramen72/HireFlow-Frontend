"use client";

import type { ReactNode } from "react";
import { useAuth } from "@/providers/auth-provider";
import { hasPermission, hasRole } from "@/lib/permissions";
import type { Permission, Role } from "@/lib/auth/types";
import { LoadingSpinner } from "@/components/ui/loading";

export function ProtectedRoute({ children, allowedRoles }: { children: ReactNode; allowedRoles?: Role[] }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <div className="grid min-h-screen place-items-center"><LoadingSpinner label="Initializing session" /></div>;
  if (!user) return null;
  if (allowedRoles && !hasRole(user, allowedRoles)) return <AccessDenied />;
  return <>{children}</>;
}

export function RoleGuard({ allowedRoles, children }: { allowedRoles: Role[]; children: ReactNode }) {
  const { user } = useAuth();
  return hasRole(user, allowedRoles) ? <>{children}</> : null;
}

export function PermissionGuard({ permission, permissions, children }: {
  permission?: Permission; permissions?: Permission[]; children: ReactNode;
}) {
  const { user } = useAuth();
  if (permission) return hasPermission(user, permission) ? <>{children}</> : null;
  if (permissions) {
    const allowed = permissions.some((item) => hasPermission(user, item));
    return allowed ? <>{children}</> : null;
  }
  return null;
}

export function AccessDenied() {
  return (
    <main className="grid min-h-[70vh] place-items-center px-6 text-center">
      <div><p className="text-sm font-medium text-destructive">403 Forbidden</p><h1 className="mt-2 text-3xl font-bold">Access denied</h1><p className="mt-2 text-muted-foreground">Your account does not have permission to view this page.</p></div>
    </main>
  );
}
