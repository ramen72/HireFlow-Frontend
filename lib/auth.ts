"use client";
import { useEffect, useState } from "react";

export type Role = "candidate" | "recruiter" | "moderator" | "admin" | "superadmin";
export type User = { name: string; email: string; role: Role };
export const ROLE_LABEL: Record<Role, string> = { candidate: "User", recruiter: "Recruiter", moderator: "Moderator", admin: "Admin", superadmin: "Super Admin" };

const KEY = "user";
export const getUser = (): User | null => {
  if (typeof window === "undefined") return null;
  const v = localStorage.getItem(KEY);
  return v ? JSON.parse(v) : null;
};
// Real backend পেলে login/logout এর ভিতরে API call বসান (token/cookie সহ)
export const login = (u: User) => { localStorage.setItem(KEY, JSON.stringify(u)); window.dispatchEvent(new Event("auth")); };
export const logout = () => { localStorage.removeItem(KEY); window.dispatchEvent(new Event("auth")); };
export function useUser() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const sync = () => { setUser(getUser()); setReady(true); };
    sync(); window.addEventListener("auth", sync);
    return () => window.removeEventListener("auth", sync);
  }, []);
  return { user, ready };
}