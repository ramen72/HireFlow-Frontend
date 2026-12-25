"use client";
import { useEffect, useState } from "react";
import { api, getErrorMessage, setAccessToken, setSessionExpiredHandler } from "./http";

// Legacy UI roles used by the dashboard chrome / route guards.
export type Role = "candidate" | "recruiter" | "moderator" | "admin" | "superadmin";
export type BackendRole =
  | "CANDIDATE"
  | "RECRUITER"
  | "HR"
  | "HIRING_MANAGER"
  | "INTERVIEWER"
  | "ORGANIZATION_ADMIN"
  | "SUPER_ADMIN";

export type User = {
  id: string;
  name: string;
  email: string;
  /** Mapped UI role consumed by existing dashboard pages. */
  role: Role;
  /** Authoritative role from the backend. */
  backendRole: BackendRole;
  status: "ACTIVE" | "BLOCKED" | "DELETED";
  emailVerifiedAt: string | null;
  createdAt: string;
};

export type AuthSession = {
  id: string;
  deviceName: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  expiresAt: string;
};

type ApiUser = {
  id: string;
  name: string;
  email: string;
  role: BackendRole;
  status: User["status"];
  emailVerifiedAt: string | null;
  createdAt: string;
  updatedAt?: string;
};

export const ROLE_LABEL: Record<Role, string> = {
  candidate: "User",
  recruiter: "Recruiter",
  moderator: "Moderator",
  admin: "Admin",
  superadmin: "Super Admin",
};

export const BACKEND_ROLE_LABEL: Record<BackendRole, string> = {
  CANDIDATE: "Candidate",
  RECRUITER: "Recruiter",
  HR: "HR",
  HIRING_MANAGER: "Hiring Manager",
  INTERVIEWER: "Interviewer",
  ORGANIZATION_ADMIN: "Organization Admin",
  SUPER_ADMIN: "Super Admin",
};

const ROLE_MAP: Record<BackendRole, Role> = {
  CANDIDATE: "candidate",
  RECRUITER: "recruiter",
  HR: "recruiter",
  HIRING_MANAGER: "recruiter",
  INTERVIEWER: "recruiter",
  ORGANIZATION_ADMIN: "admin",
  SUPER_ADMIN: "superadmin",
};

/** Maps an authoritative backend role to the legacy UI role used by dashboard chrome. */
export function toUiRole(role: BackendRole): Role {
  return ROLE_MAP[role] ?? "candidate";
}

function mapUser(user: ApiUser): User {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: toUiRole(user.role),
    backendRole: user.role,
    status: user.status,
    emailVerifiedAt: user.emailVerifiedAt,
    createdAt: user.createdAt,
  };
}

let currentUser: User | null = null;
let ready = false;
let generation = 0;
let bootstrapPromise: Promise<void> | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function setUser(user: User | null) {
  currentUser = user;
  emit();
}

setSessionExpiredHandler(() => {
  if (currentUser) setUser(null);
});

function bootstrap(): Promise<void> {
  if (ready) return Promise.resolve();
  if (!bootstrapPromise) {
    const gen = generation;
    bootstrapPromise = (async () => {
      try {
        const data = await api.get<{ user: ApiUser }>("/auth/me");
        if (gen === generation) currentUser = mapUser(data.user);
      } catch {
        if (gen === generation) currentUser = null;
      } finally {
        ready = true;
        bootstrapPromise = null;
        emit();
      }
    })();
  }
  return bootstrapPromise;
}

export function useUser() {
  const [state, setState] = useState<{ user: User | null; ready: boolean }>({ user: currentUser, ready });

  useEffect(() => {
    const sync = () => setState({ user: currentUser, ready });
    listeners.add(sync);
    sync();
    void bootstrap();
    return () => {
      listeners.delete(sync);
    };
  }, []);

  return state;
}

export async function login(input: { email: string; password: string }): Promise<User> {
  const data = await api.post<{ user: ApiUser; accessToken: string }>("/auth/login", {
    email: input.email.trim().toLowerCase(),
    password: input.password,
  });
  generation += 1;
  setAccessToken(data.accessToken);
  ready = true;
  currentUser = mapUser(data.user);
  emit();
  return currentUser;
}

export async function register(input: { name: string; email: string; password: string }): Promise<User> {
  await api.post<{ user: ApiUser }>("/auth/register", {
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    password: input.password,
  });
  try {
    return await login({ email: input.email, password: input.password });
  } catch {
    throw new Error("Your account was created, but we couldn't sign you in automatically. Please sign in.");
  }
}

export async function logout(): Promise<void> {
  await api.post("/auth/logout").catch(() => undefined);
  generation += 1;
  setAccessToken(null);
  ready = true;
  currentUser = null;
  emit();
}

export async function logoutAll(): Promise<void> {
  await api.post("/auth/logout-all");
  generation += 1;
  setAccessToken(null);
  ready = true;
  currentUser = null;
  emit();
}

export async function refreshUser(): Promise<User | null> {
  const gen = generation;
  try {
    const data = await api.get<{ user: ApiUser }>("/auth/me");
    // Skip if a login/logout happened while this request was in flight.
    if (gen !== generation) return currentUser;
    currentUser = mapUser(data.user);
    ready = true;
    emit();
    return currentUser;
  } catch (error) {
    if (gen !== generation || !currentUser) return null;
    throw error;
  }
}

export async function forgotPassword(email: string): Promise<void> {
  await api.post("/auth/forgot-password", { email: email.trim().toLowerCase() });
}

export async function resetPassword(token: string, password: string): Promise<void> {
  await api.post("/auth/reset-password", { token, password });
}

export async function verifyEmail(token: string): Promise<void> {
  await api.post("/auth/verify-email", { token });
}

export async function resendVerification(email: string): Promise<void> {
  await api.post("/auth/resend-verification", { email: email.trim().toLowerCase() });
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  await api.post("/auth/change-password", { currentPassword, newPassword });
  // The backend clears auth cookies after a password change.
  generation += 1;
  setAccessToken(null);
  ready = true;
  currentUser = null;
  emit();
}

export async function getSessions(): Promise<AuthSession[]> {
  const data = await api.get<{ sessions: AuthSession[] }>("/auth/sessions");
  return data.sessions;
}

export async function revokeSession(sessionId: string): Promise<void> {
  await api.delete(`/auth/sessions/${encodeURIComponent(sessionId)}`);
}

export { getErrorMessage };
