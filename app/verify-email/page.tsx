"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, BadgeCheck, Link2Off, Loader2, MailCheck } from "lucide-react";
import { AuthLayout } from "@/components/auth/auth-layout";
import { AuthSuccess, Field, FormAlert, FormNotice } from "@/components/auth/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getErrorMessage, getFieldErrors } from "@/lib/http";
import { refreshUser, resendVerification, useUser, verifyEmail } from "@/lib/auth";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
type Phase = "verifying" | "verified" | "invalid" | "idle";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";
  const { user } = useUser();
  const userRef = useRef(user);
  userRef.current = user;

  const [phase, setPhase] = useState<Phase>(token ? "verifying" : "idle");
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  const [resendEmail, setResendEmail] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [resent, setResent] = useState(false);
  const [resendError, setResendError] = useState<string | null>(null);
  const [resendFieldErrors, setResendFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    setPhase("verifying");
    verifyEmail(token)
      .then(() => {
        setPhase("verified");
        toast.success("Email verified.");
        // Refresh the cached profile so the dashboard shows the verified badge.
        if (userRef.current) void refreshUser().catch(() => undefined);
      })
      .catch((err) => {
        setPhase("invalid");
        setError(getErrorMessage(err));
      });
  }, [token]);

  async function onResend(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending) return;
    setResendError(null);
    setResent(false);
    const value = (resendEmail ?? user?.email ?? "").trim().toLowerCase();
    if (!EMAIL_RE.test(value)) {
      setResendFieldErrors({ email: "Enter a valid email address." });
      return;
    }
    setResendFieldErrors({});
    setSending(true);
    try {
      await resendVerification(value);
      setResent(true);
      toast.success("Verification email requested.");
    } catch (err) {
      setResendFieldErrors(getFieldErrors(err));
      setResendError(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  }

  const title =
    phase === "verified" ? "Email verified" : phase === "verifying" ? "Verifying your email" : "Verify your email";

  const subtitle =
    phase === "verified"
      ? "Thanks for confirming your address. Your account is ready to go."
      : phase === "verifying"
        ? "This only takes a moment."
        : "Use the link from your verification email, or request a fresh one below.";

  return (
    <AuthLayout title={title} subtitle={subtitle}>
      {phase === "verifying" ? (
        <div className="flex items-center gap-3 rounded-xl border bg-muted/40 px-4 py-5 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
          Checking your verification link...
        </div>
      ) : null}

      {phase === "verified" ? (
        <div className="space-y-6">
          <AuthSuccess icon={<BadgeCheck className="h-6 w-6" />} title="You're all set">
            {user?.email ?? "Your email address"} is now verified. You can continue to your dashboard.
          </AuthSuccess>
          <Button asChild size="lg" className="w-full">
            <Link href={user ? "/dashboard" : "/login"}>{user ? "Go to dashboard" : "Sign in"}</Link>
          </Button>
        </div>
      ) : null}

      {phase === "invalid" || phase === "idle" ? (
        <div className="space-y-5">
          {phase === "invalid" ? (
            <FormAlert>
              {error ?? "This verification link is invalid or has expired."}
            </FormAlert>
          ) : null}

          {!token ? (
            <div className="flex items-start gap-3 rounded-xl border bg-muted/40 px-4 py-3.5 text-sm text-muted-foreground">
              <Link2Off className="mt-0.5 h-4 w-4 shrink-0" />
              <span>No verification token was found in this link.</span>
            </div>
          ) : null}

          <form onSubmit={onResend} noValidate className="space-y-4">
            {resent ? (
              <FormNotice>
                <span className="inline-flex items-center gap-2">
                  <MailCheck className="h-4 w-4" /> If that account needs verification, a new link is on its way.
                </span>
              </FormNotice>
            ) : null}
            {resendError ? <FormAlert>{resendError}</FormAlert> : null}

            <Field id="resend-email" label="Email address" error={resendFieldErrors.email}>
              <Input
                id="resend-email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={resendEmail ?? user?.email ?? ""}
                onChange={(e) => {
                  setResendEmail(e.target.value);
                  if (resent) setResent(false);
                  if (resendError) setResendError(null);
                  if (resendFieldErrors.email) setResendFieldErrors({});
                }}
                className="h-11"
                aria-invalid={Boolean(resendFieldErrors.email)}
                aria-describedby={resendFieldErrors.email ? "resend-email-error" : undefined}
              />
            </Field>

            <Button type="submit" size="lg" className="w-full" disabled={sending}>
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {sending ? "Sending..." : "Send verification email"}
            </Button>
          </form>
        </div>
      ) : null}

      <p className="mt-6 text-center text-sm text-muted-foreground">
        <Link
          href={user ? "/dashboard" : "/login"}
          className="inline-flex items-center gap-1.5 font-medium text-foreground underline-offset-4 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> {user ? "Back to dashboard" : "Back to sign in"}
        </Link>
      </p>
    </AuthLayout>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-12">
          <div className="h-[520px] animate-pulse rounded-2xl border bg-card lg:h-[640px]" />
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
