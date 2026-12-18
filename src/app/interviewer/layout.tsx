"use client";
import type { ReactNode } from "react";
import { ProtectedRoute } from "@/components/auth/role-guards";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
export default function InterviewerLayout({ children }: { children: ReactNode }) { return <ProtectedRoute allowedRoles={["INTERVIEWER"]}><DashboardLayout>{children}</DashboardLayout></ProtectedRoute>; }
