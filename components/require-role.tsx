"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUser, type Role } from "@/lib/auth";
export function RequireRole({ role, children }: { role: Role; children: React.ReactNode }) {
  const { user, ready } = useUser(); const router = useRouter();
  useEffect(() => { if (ready && (!user || user.role !== role)) router.replace("/login"); }, [ready, user, role, router]);
  if (!ready || !user || user.role !== role) return <p className="p-10 text-muted-foreground">Loading...</p>;
  return <>{children}</>;
}
