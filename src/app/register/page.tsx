"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { authApi } from "@/features/auth/services/auth.api";
import { registerSchema } from "@/features/auth/schemas/auth";
import { ApiError } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type RegisterValues = { name: string; email: string; password: string; confirmPassword: string; terms: boolean };

export default function RegisterPage() {
  const router = useRouter();
  const form = useForm<RegisterValues>({ resolver: zodResolver(registerSchema), defaultValues: { name: "", email: "", password: "", confirmPassword: "", terms: false } });

  const onSubmit = async (values: RegisterValues) => {
    try {
      await authApi.register({ name: values.name, email: values.email, password: values.password });
      toast.success("Account created. Check your email for a verification code.");
      router.push(`/verify-email?email=${encodeURIComponent(values.email)}`);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Unable to create account");
    }
  };

  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <Card className="w-full max-w-md">
        <CardHeader><CardTitle className="text-2xl">Create your account</CardTitle><CardDescription>Start your HireFlow workspace</CardDescription></CardHeader>
        <CardContent>
          <form className="space-y-5" onSubmit={form.handleSubmit(onSubmit)} noValidate>
            <FormField label="Full name" htmlFor="name" error={form.formState.errors.name?.message}><Input id="name" autoComplete="name" {...form.register("name")} /></FormField>
            <FormField label="Email" htmlFor="email" error={form.formState.errors.email?.message}><Input id="email" type="email" autoComplete="email" {...form.register("email")} /></FormField>
            <FormField label="Password" htmlFor="password" error={form.formState.errors.password?.message}><Input id="password" type="password" autoComplete="new-password" {...form.register("password")} /></FormField>
            <FormField label="Confirm password" htmlFor="confirmPassword" error={form.formState.errors.confirmPassword?.message}><Input id="confirmPassword" type="password" autoComplete="new-password" {...form.register("confirmPassword")} /></FormField>
            <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" {...form.register("terms")} /><span>I agree to the Terms of Service and Privacy Policy.</span></label>
            {form.formState.errors.terms && <p className="text-sm text-destructive">{form.formState.errors.terms.message}</p>}
            <Button className="w-full" type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? "Creating account..." : "Create account"}</Button>
            <p className="text-center text-sm text-muted-foreground">Already have an account? <Link className="text-primary hover:underline" href="/login">Sign in</Link></p>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
