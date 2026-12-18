import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema, resetPasswordSchema } from "@/features/auth/schemas/auth";

describe("auth validation", () => {
  it("requires a valid login", () => {
    expect(loginSchema.safeParse({ email: "bad", password: "" }).success).toBe(false);
  });

  it("requires matching registration passwords", () => {
    const result = registerSchema.safeParse({
      name: "Test User",
      email: "test@example.com",
      password: "StrongPass1",
      confirmPassword: "DifferentPass1",
      terms: true,
    });
    expect(result.success).toBe(false);
  });

  it("validates reset password fields", () => {
    expect(resetPasswordSchema.safeParse({
      email: "test@example.com",
      otp: "123456",
      password: "StrongPass1",
      confirmPassword: "StrongPass1",
    }).success).toBe(true);
  });
});
