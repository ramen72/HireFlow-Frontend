"use client";

import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { authApi } from "@/features/auth/services/auth.api";
import { resetPasswordSchema } from "@/features/auth/schemas/auth";
import { ApiError } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Suspense } from "react";

type ResetValues = { email: string; otp: string; password: string; confirmPassword: string };

function ResetPasswordForm() {
  const params = useSearchParams();
  const router = useRouter();
  const form = useForm<ResetValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { email: params.get("email") ?? "", otp: "", password: "", confirmPassword: "" },
  });
  const password = form.watch("password");
  const passwordScore = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[a-z]/.test(password),
    /\d/.test(password),
  ].filter(Boolean).length;
  const strengthLabels = ["Too weak", "Weak", "Fair", "Good", "Strong"];
  const onSubmit = async (values: ResetValues) => {
    try {
      await authApi.resetPassword({ email: values.email, otp: values.otp, password: values.password });
      toast.success("Password updated");
      router.push("/login");
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Unable to reset password");
    }
  };
  return (
    <main className="grid min-h-screen place-items-center px-4">
      <Card className="w-full max-w-md"><CardHeader><CardTitle>Choose a new password</CardTitle><CardDescription>Enter the code and your new password</CardDescription></CardHeader>
        <CardContent><form className="space-y-5" onSubmit={form.handleSubmit(onSubmit)}>
          <FormField label="Email" htmlFor="email" error={form.formState.errors.email?.message}><Input id="email" type="email" {...form.register("email")} /></FormField>
          <FormField label="Reset code" htmlFor="otp" error={form.formState.errors.otp?.message}><Input id="otp" inputMode="numeric" {...form.register("otp")} /></FormField>
          <FormField label="New password" htmlFor="password" error={form.formState.errors.password?.message}><Input id="password" type="password" {...form.register("password")} /></FormField>
          {password && (
            <div className="space-y-1" aria-live="polite">
              <div className="grid grid-cols-4 gap-1">
                {[1, 2, 3, 4].map((level) => (
                  <span key={level} className={`h-1 rounded ${level <= passwordScore ? "bg-primary" : "bg-muted"}`} />
                ))}
              </div>
              <p className="text-xs text-muted-foreground">{strengthLabels[passwordScore]}</p>
            </div>
          )}
          <FormField label="Confirm password" htmlFor="confirmPassword" error={form.formState.errors.confirmPassword?.message}><Input id="confirmPassword" type="password" {...form.register("confirmPassword")} /></FormField>
          <Button className="w-full" type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? "Updating..." : "Update password"}</Button>
          <p className="text-center text-sm"><Link className="text-primary hover:underline" href="/login">Back to sign in</Link></p>
        </form></CardContent>
      </Card>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<main className="grid min-h-screen place-items-center text-sm text-muted-foreground">Loading reset form...</main>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
