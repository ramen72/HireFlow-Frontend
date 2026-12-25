"use client";
import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ROLE_LABEL, useUser, type Role } from "@/lib/auth";
import { Button } from "@/components/ui/button";

export function RequireRole({ role, roles, children }: { role?: Role; roles?: Role[]; children: React.ReactNode }) {
  const allowed = roles ?? (role ? [role] : []);
  const { user, ready } = useUser(); const router = useRouter(); const pathname = usePathname();
  useEffect(() => { if (ready && !user) router.replace(`/login?next=${encodeURIComponent(pathname)}`); }, [ready, user, router, pathname]);
  if (!ready || !user) return <p className="p-10 text-muted-foreground">Loading...</p>;
  if (!allowed.includes(user.role))
    return (
      <div className="p-10 text-center">
        <p className="text-lg font-semibold">No access</p>
        <p className="mt-1 text-sm text-muted-foreground">Your role ({ROLE_LABEL[user.role]}) cannot open this page.</p>
        <Button asChild className="mt-4"><Link href="/dashboard">Back to dashboard</Link></Button>
      </div>
    );
  return <>{children}</>;
}