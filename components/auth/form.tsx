import type { ReactNode } from "react";
import { AlertCircle, Check, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { PASSWORD_RULES } from "@/lib/password";

export function Field({
  id,
  label,
  error,
  hint,
  action,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        {action}
      </div>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-xs text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

export function FormAlert({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-lg border border-destructive/25 bg-destructive/5 px-3.5 py-3 text-sm text-destructive"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

export function FormNotice({ children }: { children: ReactNode }) {
  return (
    <div
      role="status"
      className="flex items-start gap-2.5 rounded-lg border border-primary/20 bg-primary/5 px-3.5 py-3 text-sm text-foreground"
    >
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
      <span>{children}</span>
    </div>
  );
}

export function PasswordRequirements({ password, className }: { password: string; className?: string }) {
  return (
    <ul className={cn("grid gap-x-4 gap-y-1.5", className)} aria-label="Password requirements">
      {PASSWORD_RULES.map((rule) => {
        const met = rule.test(password);
        return (
          <li
            key={rule.key}
            className={cn(
              "flex items-center gap-1.5 text-xs transition-colors",
              met ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"
            )}
          >
            <Check className={cn("h-3.5 w-3.5 shrink-0 transition-opacity", met ? "opacity-100" : "opacity-30")} />
            {rule.label}
          </li>
        );
      })}
    </ul>
  );
}

export function AuthSuccess({
  icon,
  title,
  children,
}: {
  icon?: ReactNode;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="space-y-5">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
        {icon ?? <CheckCircle2 className="h-6 w-6" />}
      </div>
      <div>
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        {children ? <div className="mt-2 text-sm leading-relaxed text-muted-foreground">{children}</div> : null}
      </div>
    </div>
  );
}
