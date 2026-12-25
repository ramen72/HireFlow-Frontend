"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowRight,
  BriefcaseBusiness,
  Building,
  ClipboardList,
  Loader2,
  MessagesSquare,
  ShieldCheck,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import { AuthLayout } from "@/components/auth/auth-layout";
import { Field, FormAlert, FormNotice, PasswordRequirements } from "@/components/auth/form";
import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getErrorMessage, getFieldErrors } from "@/lib/http";
import { isStrongPassword } from "@/lib/password";
import { login, register, useUser, type BackendRole } from "@/lib/auth";
import { SEED_ACCOUNTS, SEED_PASSWORD, type SeedAccount } from "@/lib/seed-accounts";

type Mode = "login" | "register";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Seed accounts are a local-dev shortcut and are never rendered in production builds.
const SHOW_SEED_ACCOUNTS = process.env.NODE_ENV !== "production";

const SEED_ICON: Record<BackendRole, LucideIcon> = {
  SUPER_ADMIN: ShieldCheck,
  ORGANIZATION_ADMIN: Building,
  RECRUITER: BriefcaseBusiness,
  HR: Users,
  HIRING_MANAGER: ClipboardList,
  INTERVIEWER: MessagesSquare,
  CANDIDATE: UserRound,
};

function sanitizeNext(value: string | null): string | null {
  if (!value) return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  if (value.includes("\\") || /[\u0000-\u001f]/.test(value)) return null;
  if (value.startsWith("/login")) return null;
  return value;
}

function noticeText(notice: string | null): string | null {
  if (notice === "password-changed") return "Your password was changed. Sign in again with your new password.";
  if (notice === "signed-out") return "You have been signed out. Sign in again to continue.";
  return null;
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = sanitizeNext(searchParams.get("next"));
  const { user, ready } = useUser();

  const [mode, setMode] = useState<Mode>(searchParams.get("mode") === "register" ? "register" : "login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [quickEmail, setQuickEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const notice = noticeText(searchParams.get("notice"));
  const busy = submitting || quickEmail !== null;

  useEffect(() => {
    if (ready && user) router.replace(next ?? "/dashboard");
  }, [ready, user, next, router]);

  function switchMode(nextMode: Mode) {
    if (busy || nextMode === mode) return;
    setMode(nextMode);
    setError(null);
    setFieldErrors({});
    setPassword("");
    setConfirm("");
  }

  function clearError() {
    if (error) setError(null);
    if (Object.keys(fieldErrors).length > 0) setFieldErrors({});
  }

  async function quickLogin(account: SeedAccount) {
    if (busy) return;
    setError(null);
    setFieldErrors({});
    setQuickEmail(account.email);
    try {
      const signedIn = await login({ email: account.email, password: account.password });
      toast.success(`Signed in as ${signedIn.name}.`);
      router.replace(next ?? "/dashboard");
    } catch (err) {
      setFieldErrors(getFieldErrors(err));
      setError(getErrorMessage(err));
    } finally {
      setQuickEmail(null);
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;

    setError(null);
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();
    const clientErrors: Record<string, string> = {};

    if (!EMAIL_RE.test(cleanEmail)) clientErrors.email = "Enter a valid email address.";
    if (mode === "register") {
      if (cleanName.length < 2) clientErrors.name = "Name must be at least 2 characters.";
      if (!isStrongPassword(password)) clientErrors.password = "Password does not meet all requirements.";
      if (confirm !== password) clientErrors.confirm = "Passwords do not match.";
    } else if (!password) {
      clientErrors.password = "Enter your password.";
    }
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "login") {
        const signedIn = await login({ email: cleanEmail, password });
        toast.success(`Welcome back, ${signedIn.name.split(" ")[0]}.`);
      } else {
        const created = await register({ name: cleanName, email: cleanEmail, password });
        toast.success(`Welcome to HireFlow, ${created.name.split(" ")[0]}. Check your inbox to verify your email.`);
      }
      router.replace(next ?? "/dashboard");
    } catch (err) {
      setFieldErrors(getFieldErrors(err));
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title={mode === "login" ? "Welcome back" : "Create your account"}
      subtitle={
        mode === "login"
          ? "Sign in to track applications, manage job posts, and pick up where you left off."
          : "Start with a candidate account. You can join or create an organization once you are in."
      }
    >
      <div className="mb-6 grid grid-cols-2 rounded-lg bg-muted p-1 text-sm font-medium">
        {(["login", "register"] as Mode[]).map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={mode === item}
            onClick={() => switchMode(item)}
            className={`h-9 rounded-md transition-colors ${
              mode === item ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {item === "login" ? "Sign in" : "Create account"}
          </button>
        ))}
      </div>

      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {mode === "login" && notice ? <FormNotice>{notice}</FormNotice> : null}
        {error ? <FormAlert>{error}</FormAlert> : null}

        {mode === "register" ? (
          <Field id="name" label="Full name" error={fieldErrors.name}>
            <Input
              id="name"
              name="name"
              autoComplete="name"
              placeholder="Your name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                clearError();
              }}
              className="h-11"
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? "name-error" : undefined}
            />
          </Field>
        ) : null}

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
              clearError();
            }}
            className="h-11"
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "email-error" : undefined}
          />
        </Field>

        <Field
          id="password"
          label="Password"
          error={fieldErrors.password}
          action={
            mode === "login" ? (
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
              >
                Forgot password?
              </Link>
            ) : undefined
          }
        >
          <PasswordInput
            id="password"
            name="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            placeholder={mode === "login" ? "Enter your password" : "Create a password"}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              clearError();
            }}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? "password-error" : undefined}
          />
        </Field>

        {mode === "register" ? (
          <>
            <PasswordRequirements password={password} className="grid-cols-1 sm:grid-cols-2" />
            <Field id="confirm" label="Confirm password" error={fieldErrors.confirm}>
              <PasswordInput
                id="confirm"
                name="confirm"
                autoComplete="new-password"
                placeholder="Re-enter your password"
                value={confirm}
                onChange={(e) => {
                  setConfirm(e.target.value);
                  clearError();
                }}
                aria-invalid={Boolean(fieldErrors.confirm)}
                aria-describedby={fieldErrors.confirm ? "confirm-error" : undefined}
              />
            </Field>
          </>
        ) : null}

        <Button type="submit" size="lg" className="mt-2 w-full" disabled={busy}>
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {submitting ? (mode === "login" ? "Signing in..." : "Creating account...") : mode === "login" ? "Sign in" : "Create account"}
          {!submitting ? <ArrowRight className="h-4 w-4" /> : null}
        </Button>
      </form>

      {SHOW_SEED_ACCOUNTS && mode === "login" ? (
        <div className="mt-8 border-t pt-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-sm font-medium">Quick sign-in</p>
            <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Dev only
            </span>
          </div>
          <div className="divide-y overflow-hidden rounded-xl border bg-background/50">
            {SEED_ACCOUNTS.map((account) => {
              const Icon = SEED_ICON[account.role];
              const loading = quickEmail === account.email;
              return (
                <button
                  key={account.email}
                  type="button"
                  onClick={() => quickLogin(account)}
                  disabled={busy}
                  title={`${account.name} · ${account.email}`}
                  className="group flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-55"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Icon className="h-4 w-4" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium leading-tight">{account.label}</span>
                    <span className="mt-0.5 block truncate text-[11px] leading-tight text-muted-foreground">
                      {account.email}
                    </span>
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:text-muted-foreground" />
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            All seed accounts use the password{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground">{SEED_PASSWORD}</code>
          </p>
        </div>
      ) : null}
    </AuthLayout>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-12">
          <div className="h-[520px] animate-pulse rounded-2xl border bg-card lg:h-[640px]" />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
