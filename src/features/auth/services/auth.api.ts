import { apiRequest } from "@/lib/api/client";
import type { AuthUser } from "@/lib/auth/types";

export type AuthPayload = {
  user?: AuthUser;
  data?: AuthUser | { user?: AuthUser };
  [key: string]: unknown;
};

export function extractUser(payload: AuthPayload | AuthUser | null): AuthUser | null {
  if (!payload) return null;
  if ("email" in payload && "role" in payload) return payload as AuthUser;
  const record = payload as AuthPayload;
  if (record.user) return record.user;
  if (record.data && "email" in record.data) return record.data as AuthUser;
  if (record.data && "user" in record.data) return record.data.user ?? null;
  return null;
}

export const authApi = {
  register: (body: { name: string; email: string; password: string }) =>
    apiRequest<unknown>("/api/v1/auth/register", { method: "POST", body }),

  verifyEmail: (body: { email: string; otp: string }) =>
    apiRequest<unknown>("/api/v1/auth/verifyEmail", { method: "POST", body }),

  login: (body: { email: string; password: string }) =>
    apiRequest<AuthPayload>("/api/v1/auth/login", { method: "POST", body }),

  google: (body: { credential: string }) =>
    apiRequest<AuthPayload>("/api/v1/auth/google", { method: "POST", body }),

  forgotPassword: (body: { email: string }) =>
    apiRequest<unknown>("/api/v1/auth/forgotPassword", { method: "POST", body }),

  resetPassword: (body: { email: string; otp: string; password: string }) =>
    apiRequest<unknown>("/api/v1/auth/resetPassword", { method: "POST", body }),

  logout: () => apiRequest<unknown>("/api/v1/auth/logout", { method: "POST" }),

  logoutAllDevices: () => apiRequest<unknown>("/api/v1/auth/logoutAllDevices", { method: "POST" }),
  
  getMe: () => apiRequest<AuthPayload | AuthUser>("/api/v1/auth/getMe", { skipRefresh: false }),
};
