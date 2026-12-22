import type { Role } from "./auth";
export type AppUser = { id: string; name: string; email: string; role: Role; status: "active" | "banned"; createdAt: string };
const KEY = "users";
const now = new Date().toISOString();
// Demo account: staff role গুলো নিজে নিজে নেওয়া যায় না, তাই আগে থেকে বানানো আছে
export const DEMO_ACCOUNTS: AppUser[] = [
  { id: "d1", name: "Super Admin", email: "superadmin@jobhub.test", role: "superadmin", status: "active", createdAt: now },
  { id: "d2", name: "Admin", email: "admin@jobhub.test", role: "admin", status: "active", createdAt: now },
  { id: "d3", name: "Moderator", email: "moderator@jobhub.test", role: "moderator", status: "active", createdAt: now },
  { id: "d4", name: "Recruiter", email: "recruiter@jobhub.test", role: "recruiter", status: "active", createdAt: now },
  { id: "d5", name: "Demo User", email: "user@jobhub.test", role: "candidate", status: "active", createdAt: now },
];
const save = (u: AppUser[]) => localStorage.setItem(KEY, JSON.stringify(u));
export function getUsers(): AppUser[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem(KEY);
  if (!raw) { save(DEMO_ACCOUNTS); return DEMO_ACCOUNTS; }
  return JSON.parse(raw);
}
export const findUser = (email: string) => getUsers().find((u) => u.email === email.toLowerCase());
export function registerOrGet(name: string, email: string, role: Role): AppUser {
  const ex = findUser(email); if (ex) return ex;
  const u: AppUser = { id: crypto.randomUUID(), name, email: email.toLowerCase(), role, status: "active", createdAt: new Date().toISOString() };
  save([...getUsers(), u]); return u;
}
export const updateUser = (id: string, patch: Partial<AppUser>) => save(getUsers().map((u) => (u.id === id ? { ...u, ...patch } : u)));
export const removeUser = (id: string) => save(getUsers().filter((u) => u.id !== id));

// কে কাকে ম্যানেজ করতে পারে
export const assignableRoles = (actor: Role): Role[] =>
  actor === "superadmin" ? ["candidate", "recruiter", "moderator", "admin", "superadmin"] : actor === "admin" ? ["candidate", "recruiter", "moderator"] : [];
export const canManage = (actor: Role, target: Role) => assignableRoles(actor).includes(target);