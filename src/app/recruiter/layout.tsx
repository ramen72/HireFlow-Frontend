"use client";
import type { ReactNode } from "react";
import { ProtectedRoute } from "@/components/auth/role-guards";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
export default function RecruiterLayout({ children }: { children: ReactNode }) { return <ProtectedRoute allowedRoles={["RECRUITER"]}><DashboardLayout>{children}</DashboardLayout></ProtectedRoute>; }
