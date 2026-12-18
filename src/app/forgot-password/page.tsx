"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { authApi } from "@/features/auth/services/auth.api";
import { forgotPasswordSchema } from "@/features/auth/schemas/auth";
import { ApiError } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const form = useForm<{ email: string }>({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: "" } });
  const onSubmit = async (values: { email: string }) => {
    try {
      await authApi.forgotPassword(values);
      toast.success("If an account exists, a reset code has been sent.");
      router.push(`/reset-password?email=${encodeURIComponent(values.email)}`);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Unable to send reset code");
    }
  };
  return (
    <main className="grid min-h-screen place-items-center px-4">
      <Card className="w-full max-w-md"><CardHeader><CardTitle>Reset your password</CardTitle><CardDescription>We will send a password reset code to your email</CardDescription></CardHeader>
        <CardContent><form className="space-y-5" onSubmit={form.handleSubmit(onSubmit)}>
          <FormField label="Email" htmlFor="email" error={form.formState.errors.email?.message}><Input id="email" type="email" {...form.register("email")} /></FormField>
          <Button className="w-full" type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? "Sending..." : "Send reset code"}</Button>
          <p className="text-center text-sm"><Link className="text-primary hover:underline" href="/login">Back to sign in</Link></p>
        </form></CardContent>
      </Card>
    </main>
  );
}
