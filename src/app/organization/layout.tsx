"use client";
import type { ReactNode } from "react";
import { ProtectedRoute } from "@/components/auth/role-guards";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
export default function OrganizationLayout({ children }: { children: ReactNode }) {
  return <ProtectedRoute allowedRoles={["ORGANIZATION_ADMIN"]}><DashboardLayout>{children}</DashboardLayout></ProtectedRoute>;
}
