"use client";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  BadgeCheck,
  KeyRound,
  Loader2,
  LogOut,
  MailWarning,
  Monitor,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { RequireRole } from "@/components/require-role";
import { Field, FormAlert, FormNotice, PasswordRequirements } from "@/components/auth/form";
import { PasswordInput } from "@/components/auth/password-input";
import { PageHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  BACKEND_ROLE_LABEL,
  changePassword,
  getErrorMessage,
  getSessions,
  logoutAll,
  resendVerification,
  revokeSession,
  useUser,
  type AuthSession,
  type Role,
} from "@/lib/auth";
import { getFieldErrors } from "@/lib/http";
import { isStrongPassword } from "@/lib/password";

const ALL_ROLES: Role[] = ["candidate", "recruiter", "moderator", "admin", "superadmin"];

function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "U"
  );
}

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function describeDevice(session: AuthSession): { label: string; mobile: boolean } {
  const ua = session.userAgent ?? "";
  const mobile = /mobile|iphone|android/i.test(ua);
  let browser = "";
  if (/edg\//i.test(ua)) browser = "Edge";
  else if (/opr\//i.test(ua)) browser = "Opera";
  else if (/chrome\//i.test(ua)) browser = "Chrome";
  else if (/firefox\//i.test(ua)) browser = "Firefox";
  else if (/safari\//i.test(ua)) browser = "Safari";

  let os = "";
  if (/windows/i.test(ua)) os = "Windows";
  else if (/mac os x|macintosh/i.test(ua)) os = "macOS";
  else if (/android/i.test(ua)) os = "Android";
  else if (/iphone|ipad|ios/i.test(ua)) os = "iOS";
  else if (/linux/i.test(ua)) os = "Linux";

  const label = session.deviceName || [browser, os].filter(Boolean).join(" on ") || "Unknown device";
  return { label, mobile };
}

function Security() {
  const { user } = useUser();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changing, setChanging] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordFieldErrors, setPasswordFieldErrors] = useState<Record<string, string>>({});
  const [sendingVerification, setSendingVerification] = useState(false);

  const [sessions, setSessions] = useState<AuthSession[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [sessionsError, setSessionsError] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [signingOutAll, setSigningOutAll] = useState(false);

  const loadSessions = useCallback(async () => {
    setSessionsError(null);
    try {
      setSessions(await getSessions());
    } catch (err) {
      setSessionsError(getErrorMessage(err));
    } finally {
      setSessionsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    void loadSessions();
  }, [user, loadSessions]);

  function clearPasswordErrors() {
    if (passwordError) setPasswordError(null);
    if (Object.keys(passwordFieldErrors).length > 0) setPasswordFieldErrors({});
  }

  async function onChangePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (changing) return;
    setPasswordError(null);

    const clientErrors: Record<string, string> = {};
    if (!currentPassword) clientErrors.currentPassword = "Enter your current password.";
    if (!isStrongPassword(newPassword)) clientErrors.newPassword = "New password does not meet all requirements.";
    else if (newPassword === currentPassword) clientErrors.newPassword = "New password must be different from your current password.";
    if (confirmPassword !== newPassword) clientErrors.confirmPassword = "Passwords do not match.";
    if (Object.keys(clientErrors).length > 0) {
      setPasswordFieldErrors(clientErrors);
      return;
    }

    setChanging(true);
    try {
      await changePassword(currentPassword, newPassword);
      toast.success("Password changed. Sign in again with your new password.");
      window.location.replace("/login?notice=password-changed");
    } catch (err) {
      setPasswordFieldErrors(getFieldErrors(err));
      setPasswordError(getErrorMessage(err));
      setChanging(false);
    }
  }

  async function onResendVerification() {
    if (!user || sendingVerification) return;
    setSendingVerification(true);
    try {
      await resendVerification(user.email);
      toast.success("Verification email sent. Check your inbox.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSendingVerification(false);
    }
  }

  async function onRevokeSession(sessionId: string) {
    if (revokingId) return;
    setRevokingId(sessionId);
    try {
      await revokeSession(sessionId);
      setSessions((prev) => prev.filter((session) => session.id !== sessionId));
      toast.success("Session revoked.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setRevokingId(null);
    }
  }

  async function onSignOutEverywhere() {
    if (signingOutAll) return;
    setSigningOutAll(true);
    try {
      await logoutAll();
      toast.success("Signed out of all sessions.");
      window.location.replace("/login?notice=signed-out");
    } catch (err) {
      toast.error(getErrorMessage(err));
      setSigningOutAll(false);
    }
  }

  if (!user) return null;

  const verified = Boolean(user.emailVerifiedAt);

  return (
    <>
      <PageHeader title="Security" desc="Manage how you sign in and where your account is active." />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-card p-5">
        <div className="flex min-w-0 items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
            {initials(user.name)}
          </div>
          <div className="min-w-0">
            <p className="truncate font-semibold">{user.name}</p>
            <p className="truncate text-sm text-muted-foreground">{user.email}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
            {BACKEND_ROLE_LABEL[user.backendRole]}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
              verified ? "bg-green-500/10 text-green-600" : "bg-amber-500/10 text-amber-600"
            }`}
          >
            {verified ? <BadgeCheck className="h-3.5 w-3.5" /> : <MailWarning className="h-3.5 w-3.5" />}
            {verified ? "Email verified" : "Email not verified"}
          </span>
          {!verified ? (
            <Button size="sm" variant="outline" onClick={onResendVerification} disabled={sendingVerification}>
              {sendingVerification ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {sendingVerification ? "Sending..." : "Resend verification"}
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <KeyRound className="h-5 w-5" />
            </div>
            <CardTitle className="text-base">Password</CardTitle>
            <CardDescription>Changing your password signs out your other sessions.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onChangePassword} noValidate className="space-y-4">
              {passwordError ? <FormAlert>{passwordError}</FormAlert> : null}

              <Field id="current-password" label="Current password" error={passwordFieldErrors.currentPassword}>
                <PasswordInput
                  id="current-password"
                  name="current-password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value);
                    clearPasswordErrors();
                  }}
                  aria-invalid={Boolean(passwordFieldErrors.currentPassword)}
                />
              </Field>

              <Field id="new-password" label="New password" error={passwordFieldErrors.newPassword}>
                <PasswordInput
                  id="new-password"
                  name="new-password"
                  autoComplete="new-password"
                  placeholder="At least 12 characters"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    clearPasswordErrors();
                  }}
                  aria-invalid={Boolean(passwordFieldErrors.newPassword)}
                />
              </Field>

              <PasswordRequirements password={newPassword} className="grid-cols-1 sm:grid-cols-2" />

              <Field id="confirm-password" label="Confirm new password" error={passwordFieldErrors.confirmPassword}>
                <PasswordInput
                  id="confirm-password"
                  name="confirm-password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    clearPasswordErrors();
                  }}
                  aria-invalid={Boolean(passwordFieldErrors.confirmPassword)}
                />
              </Field>

              <Button type="submit" className="w-full" disabled={changing}>
                {changing ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {changing ? "Updating password..." : "Update password"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="sm:flex-row sm:items-start sm:justify-between sm:space-y-0 sm:gap-4">
            <div>
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <CardTitle className="text-base">Active sessions</CardTitle>
              <CardDescription>Devices that can renew access to your account. Revoke any you don&apos;t recognize.</CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="w-fit shrink-0"
              onClick={onSignOutEverywhere}
              disabled={signingOutAll}
            >
              {signingOutAll ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LogOut className="h-3.5 w-3.5" />}
              {signingOutAll ? "Signing out..." : "Sign out everywhere"}
            </Button>
          </CardHeader>
          <CardContent>
            {sessionsLoading ? (
              <div className="flex items-center gap-2 rounded-lg border border-dashed px-4 py-6 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading sessions...
              </div>
            ) : sessionsError ? (
              <div className="space-y-3">
                <FormAlert>{sessionsError}</FormAlert>
                <Button variant="outline" size="sm" onClick={() => void loadSessions()}>
                  <RefreshCw className="h-3.5 w-3.5" /> Try again
                </Button>
              </div>
            ) : sessions.length === 0 ? (
              <FormNotice>No active sessions were found for this account.</FormNotice>
            ) : (
              <ul className="divide-y rounded-lg border">
                {sessions.map((session) => {
                  const device = describeDevice(session);
                  const DeviceIcon = device.mobile ? Smartphone : Monitor;
                  return (
                    <li key={session.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                          <DeviceIcon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{device.label}</p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            Started {formatDateTime(session.createdAt)}
                            {session.ipAddress ? ` · ${session.ipAddress}` : ""}
                          </p>
                          <p className="text-xs text-muted-foreground">Expires {formatDateTime(session.expiresAt)}</p>
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onRevokeSession(session.id)}
                        disabled={revokingId === session.id}
                      >
                        {revokingId === session.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                        {revokingId === session.id ? "Revoking..." : "Revoke"}
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

export default function SecurityPage() {
  return (
    <RequireRole roles={ALL_ROLES}>
      <Security />
    </RequireRole>
  );
}
