"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, KeyRound, Loader2 } from "lucide-react";
import { AuthLayout } from "@/components/auth/auth-layout";
import { AuthSuccess, Field, FormAlert, PasswordRequirements } from "@/components/auth/form";
import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { getErrorMessage, getFieldErrors } from "@/lib/http";
import { isStrongPassword } from "@/lib/password";
import { logout, resetPassword } from "@/lib/auth";

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function clearError() {
    if (error) setError(null);
    if (Object.keys(fieldErrors).length > 0) setFieldErrors({});
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    const clientErrors: Record<string, string> = {};
    if (!isStrongPassword(password)) clientErrors.password = "Password does not meet all requirements.";
    if (confirm !== password) clientErrors.confirm = "Passwords do not match.";
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setSubmitting(true);
    try {
      await resetPassword(token, password);
      // Resetting revokes refresh sessions on the backend; clear any cookies left in this browser too.
      await logout();
      setDone(true);
      toast.success("Password updated.");
    } catch (err) {
      setFieldErrors(getFieldErrors(err));
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (!token) {
    return (
      <AuthLayout title="Reset your password" subtitle="Password reset links include a unique token from your email.">
        <AuthSuccess icon={<KeyRound className="h-6 w-6" />} title="Reset link missing">
          This page needs a reset token. Open the link from your password reset email, or request a new one.
        </AuthSuccess>
        <div className="mt-6 flex flex-col gap-2">
          <Button asChild size="lg" className="w-full">
            <Link href="/forgot-password">Request a new link</Link>
          </Button>
          <Button asChild variant="ghost" className="w-full">
            <Link href="/login">Back to sign in</Link>
          </Button>
        </div>
      </AuthLayout>
    );
  }

  if (done) {
    return (
      <AuthLayout title="Password updated" subtitle="Your new password is ready to use.">
        <AuthSuccess title="All set">
          Your password has been reset and existing sessions have been signed out. Sign in again with your new password.
        </AuthSuccess>
        <Button asChild size="lg" className="mt-6 w-full">
          <Link href="/login">Sign in</Link>
        </Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle="Pick a strong password you haven't used before. Resetting your password signs out all other devices."
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {error ? (
          <FormAlert>
            {error}{" "}
            <Link href="/forgot-password" className="font-medium underline underline-offset-4">
              Request a new link
            </Link>
          </FormAlert>
        ) : null}

        <Field id="password" label="New password" error={fieldErrors.password}>
          <PasswordInput
            id="password"
            name="new-password"
            autoComplete="new-password"
            placeholder="At least 12 characters"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              clearError();
            }}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? "password-error" : undefined}
          />
        </Field>

        <PasswordRequirements password={password} className="grid-cols-1 sm:grid-cols-2" />

        <Field id="confirm" label="Confirm new password" error={fieldErrors.confirm}>
          <PasswordInput
            id="confirm"
            name="confirm-password"
            autoComplete="new-password"
            placeholder="Re-enter your new password"
            value={confirm}
            onChange={(e) => {
              setConfirm(e.target.value);
              clearError();
            }}
            aria-invalid={Boolean(fieldErrors.confirm)}
            aria-describedby={fieldErrors.confirm ? "confirm-error" : undefined}
          />
        </Field>

        <Button type="submit" size="lg" className="mt-2 w-full" disabled={submitting}>
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {submitting ? "Updating password..." : "Update password"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 font-medium text-foreground underline-offset-4 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
        </Link>
      </p>
    </AuthLayout>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-12">
          <div className="h-[520px] animate-pulse rounded-2xl border bg-card lg:h-[640px]" />
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
