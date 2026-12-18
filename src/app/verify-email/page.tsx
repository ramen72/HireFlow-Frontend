"use client";

import { Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { authApi } from "@/features/auth/services/auth.api";
import { otpSchema } from "@/features/auth/schemas/auth";
import { ApiError } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

function VerifyEmailForm() {
  const params = useSearchParams();
  const router = useRouter();
  const form = useForm<{ email: string; otp: string }>({
    resolver: zodResolver(otpSchema),
    defaultValues: { email: params.get("email") ?? "", otp: "" },
  });
  const onSubmit = async (values: { email: string; otp: string }) => {
    try {
      await authApi.verifyEmail(values);
      toast.success("Email verified");
      router.push("/login");
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Verification failed");
    }
  };
  return (
    <main className="grid min-h-screen place-items-center px-4">
      <Card className="w-full max-w-md"><CardHeader><CardTitle>Verify your email</CardTitle><CardDescription>Enter the verification code sent to your email</CardDescription></CardHeader>
        <CardContent><form className="space-y-5" onSubmit={form.handleSubmit(onSubmit)}>
          <FormField label="Email" htmlFor="email" error={form.formState.errors.email?.message}><Input id="email" type="email" {...form.register("email")} /></FormField>
          <FormField label="Verification code" htmlFor="otp" error={form.formState.errors.otp?.message}><Input id="otp" inputMode="numeric" {...form.register("otp")} /></FormField>
          <Button className="w-full" type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? "Verifying..." : "Verify email"}</Button>
        </form></CardContent>
      </Card>
    </main>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<main className="grid min-h-screen place-items-center text-sm text-muted-foreground">Loading verification form...</main>}>
      <VerifyEmailForm />
    </Suspense>
  );
}
