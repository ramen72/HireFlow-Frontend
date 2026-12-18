"use client";
import type { ReactNode } from "react";
import { ProtectedRoute } from "@/components/auth/role-guards";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
export default function HiringManagerLayout({ children }: { children: ReactNode }) { return <ProtectedRoute allowedRoles={["HIRING_MANAGER"]}><DashboardLayout>{children}</DashboardLayout></ProtectedRoute>; }
