"use client";
import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, Loader2, MailCheck, Send } from "lucide-react";
import { AuthLayout } from "@/components/auth/auth-layout";
import { AuthSuccess, Field, FormAlert } from "@/components/auth/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getErrorMessage, getFieldErrors } from "@/lib/http";
import { forgotPassword } from "@/lib/auth";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_RE.test(cleanEmail)) {
      setFieldErrors({ email: "Enter a valid email address." });
      return;
    }
    setFieldErrors({});
    setSubmitting(true);
    try {
      await forgotPassword(cleanEmail);
      setSubmitted(cleanEmail);
      toast.success("Reset link requested.");
    } catch (err) {
      setFieldErrors(getFieldErrors(err));
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="Enter the email address linked to your account and we'll send you a link to choose a new password. The link expires after one hour."
    >
      {submitted ? (
        <div className="space-y-6">
          <AuthSuccess icon={<MailCheck className="h-6 w-6" />} title="Check your inbox">
            If an account exists for <span className="font-medium text-foreground">{submitted}</span>, we&apos;ve sent a
            password reset link. It expires in one hour.
          </AuthSuccess>
          <div className="flex flex-col gap-2">
            <Button asChild size="lg" className="w-full">
              <Link href="/login">Back to sign in</Link>
            </Button>
            <Button type="button" variant="ghost" onClick={() => setSubmitted("")}>
              Send to a different email
            </Button>
          </div>
        </div>
      ) : (
        <>
          <form onSubmit={onSubmit} noValidate className="space-y-4">
            {error ? <FormAlert>{error}</FormAlert> : null}
            <Field id="email" label="Email address" error={fieldErrors.email}>
              <Input
                id="email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                  if (fieldErrors.email) setFieldErrors({});
                }}
                className="h-11"
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? "email-error" : undefined}
              />
            </Field>
            <Button type="submit" size="lg" className="w-full" disabled={submitting}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {submitting ? "Sending link..." : "Send reset link"}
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
        </>
      )}
    </AuthLayout>
  );
}
