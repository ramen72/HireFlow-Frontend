"use client";

import type { ReactNode } from "react";
import { ProtectedRoute } from "@/components/auth/role-guards";
import { DashboardLayout } from "@/components/layout/dashboard-layout";

export default function SuperAdminLayout({ children }: { children: ReactNode }) {
  return <ProtectedRoute allowedRoles={["SUPER_ADMIN"]}><DashboardLayout>{children}</DashboardLayout></ProtectedRoute>;
}
