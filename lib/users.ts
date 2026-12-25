import { api } from "./http";
import type { BackendRole } from "./auth";

/** Account status as stored on the backend `User` row. */
export type AccountStatus = "ACTIVE" | "BLOCKED" | "DELETED";

/** User row returned by the backend admin API (never includes credentials). */
export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: BackendRole;
  status: AccountStatus;
  emailVerifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type UsersPage = {
  items: AdminUser[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
};

export type UserStats = { total: number; staff: number; suspended: number };

export type UsersQuery = {
  page?: number;
  limit?: number;
  search?: string;
  role?: BackendRole;
  status?: AccountStatus;
};

// Admin Users API (/api/v1/users). SUPER_ADMIN sees every user and can mutate;
// ORGANIZATION_ADMIN gets a read-only list scoped to organizations they administer.
export async function listUsers(query: UsersQuery = {}): Promise<UsersPage> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const qs = params.toString();
  return api.get<UsersPage>(`/users${qs ? `?${qs}` : ""}`);
}

export async function getUserStats(): Promise<UserStats> {
  return api.get<UserStats>("/users/stats");
}

export async function updateUserRole(id: string, role: BackendRole): Promise<AdminUser> {
  const data = await api.patch<{ user: AdminUser }>(`/users/${encodeURIComponent(id)}/role`, { role });
  return data.user;
}

export async function updateUserStatus(id: string, status: "ACTIVE" | "BLOCKED"): Promise<AdminUser> {
  const data = await api.patch<{ user: AdminUser }>(`/users/${encodeURIComponent(id)}/status`, { status });
  return data.user;
}

export async function deleteUser(id: string): Promise<void> {
  await api.delete(`/users/${encodeURIComponent(id)}`);
}
