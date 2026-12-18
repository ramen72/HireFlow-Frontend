"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { authApi, extractUser } from "@/features/auth/services/auth.api";
import { loginSchema } from "@/features/auth/schemas/auth";
import { useAuth } from "@/providers/auth-provider";
import { getDefaultDashboardRoute } from "@/lib/permissions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ApiError } from "@/lib/api/client";

type LoginValues = { email: string; password: string; remember?: boolean };

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { setUser } = useAuth();
  const router = useRouter();
  const form = useForm<LoginValues>({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "", remember: false } });

  const onSubmit = async (values: LoginValues) => {
    setSubmitting(true);
    try {
      const payload = await authApi.login({ email: values.email, password: values.password });
      let user = extractUser(payload);
      if (!user) user = extractUser(await authApi.getMe());
      if (!user) throw new Error("The login response did not include a recognizable user profile.");
      setUser(user);
      toast.success("Welcome back");
      router.replace(getDefaultDashboardRoute(user.role));
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Unable to sign in");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Welcome back</CardTitle>
          <CardDescription>Sign in to your HireFlow workspace</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-5" onSubmit={form.handleSubmit(onSubmit)} noValidate>
            <FormField label="Email" htmlFor="email" error={form.formState.errors.email?.message}>
              <Input id="email" type="email" autoComplete="email" {...form.register("email")} />
            </FormField>
            <FormField label="Password" htmlFor="password" error={form.formState.errors.password?.message}>
              <div className="relative">
                <Input id="password" type={showPassword ? "text" : "password"} autoComplete="current-password" className="pr-10" {...form.register("password")} />
                <button type="button" className="absolute right-3 top-3 text-muted-foreground" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </FormField>
            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" {...form.register("remember")} />Remember me</label>
              <Link className="text-primary hover:underline" href="/forgot-password">Forgot password?</Link>
            </div>
            <Button className="w-full" type="submit" disabled={submitting}>{submitting ? "Signing in..." : "Sign in"}</Button>
            <p className="text-center text-sm text-muted-foreground">New to HireFlow? <Link className="text-primary hover:underline" href="/register">Create an account</Link></p>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
