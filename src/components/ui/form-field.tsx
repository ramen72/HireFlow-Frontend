import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function FormField({ label, error, htmlFor, children, className }: {
  label: string; error?: string; htmlFor: string; children: ReactNode; className?: string;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      <label htmlFor={htmlFor} className="text-sm font-medium leading-none">{label}</label>
      {children}
      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
    </div>
  );
}
