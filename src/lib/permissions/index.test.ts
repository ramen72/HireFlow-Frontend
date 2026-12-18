import { describe, expect, it } from "vitest";
import { canAccessRoute, getDefaultDashboardRoute, hasPermission, hasRole } from "@/lib/permissions";
import type { AuthUser } from "@/lib/auth/types";

const user = (role: AuthUser["role"]): AuthUser => ({
  id: "1",
  name: "Test User",
  email: "test@example.com",
  role,
});

describe("authorization utilities", () => {
  it("maps each role to its default dashboard", () => {
    expect(getDefaultDashboardRoute("SUPER_ADMIN")).toBe("/super-admin/dashboard");
    expect(getDefaultDashboardRoute("ORGANIZATION_ADMIN")).toBe("/organization/dashboard");
    expect(getDefaultDashboardRoute("CANDIDATE")).toBe("/candidate/dashboard");
  });

  it("checks role membership safely", () => {
    expect(hasRole(user("RECRUITER"), ["RECRUITER", "ORGANIZATION_ADMIN"])).toBe(true);
    expect(hasRole(user("INTERVIEWER"), "RECRUITER")).toBe(false);
  });

  it("protects routes without assuming an unauthenticated session", () => {
    expect(canAccessRoute(null, ["SUPER_ADMIN"])).toBe(false);
    expect(canAccessRoute(user("SUPER_ADMIN"), ["SUPER_ADMIN"])).toBe(true);
    expect(canAccessRoute(user("CANDIDATE"), ["SUPER_ADMIN"])).toBe(false);
  });

  it("uses role permissions while allowing backend permission overrides", () => {
    expect(hasPermission(user("RECRUITER"), "jobs:create")).toBe(true);
    expect(hasPermission(user("INTERVIEWER"), "jobs:create")).toBe(false);
    expect(hasPermission({ ...user("CANDIDATE"), permissions: ["jobs:create"] }, "jobs:create")).toBe(true);
  });
});
