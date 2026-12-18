"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { authApi, extractUser } from "@/features/auth/services/auth.api";
import type { AuthUser } from "@/lib/auth/types";

type AuthContextValue = {
  user: AuthUser | null;
  isLoading: boolean;
  setUser: (user: AuthUser | null) => void;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  const refreshUser = async () => {
    setIsLoading(true);
    try {
      const payload = await authApi.getMe();
      setUser(extractUser(payload));
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void refreshUser();
  }, []);

  useEffect(() => {
    const handleSessionInvalid = () => {
      setUser(null);
      setIsLoading(false);
      window.localStorage.removeItem("hireflow.activeOrganization");
      router.replace("/login");
    };
    window.addEventListener("hireflow:session-invalid", handleSessionInvalid);
    return () => window.removeEventListener("hireflow:session-invalid", handleSessionInvalid);
  }, [router]);

  useEffect(() => {
    if (isLoading) return;
    const publicRoutes = ["/", "/login", "/register", "/forgot-password", "/reset-password", "/verify-email"];
    const isPublic = publicRoutes.includes(pathname) || pathname.startsWith("/_next");
    if (!user && !isPublic) router.replace("/login");
  }, [isLoading, pathname, router, user]);

  const logout = async () => {
    try { await authApi.logout(); } catch { /* Session cleanup still must proceed. */ }
    setUser(null);
    if (typeof window !== "undefined") window.localStorage.removeItem("hireflow.activeOrganization");
    router.replace("/login");
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, setUser, refreshUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
