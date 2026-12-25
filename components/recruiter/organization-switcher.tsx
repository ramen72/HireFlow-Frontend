"use client";

import { Building2 } from "lucide-react";
import type { ActiveOrganization } from "@/lib/organizations";
import { selectCls } from "@/components/dashboard/ui";

export function OrganizationSwitcher({
  organizations,
  active,
  onSelect,
  className,
}: {
  organizations: ActiveOrganization[];
  active: ActiveOrganization | null;
  onSelect: (id: string) => void;
  className?: string;
}) {
  if (organizations.length === 0) return null;

  if (organizations.length === 1) {
    return (
      <span
        className={`inline-flex h-9 items-center gap-1.5 rounded-md border bg-card px-3 text-sm ${className ?? ""}`}
      >
        <Building2 className="h-4 w-4 text-muted-foreground" />
        <span className="max-w-[220px] truncate">{active?.name ?? organizations[0].name}</span>
      </span>
    );
  }

  return (
    <label className={`inline-flex items-center gap-2 text-sm ${className ?? ""}`}>
      <Building2 className="h-4 w-4 text-muted-foreground" />
      <span className="sr-only">Active organization</span>
      <select
        className={selectCls}
        value={active?.id ?? ""}
        onChange={(event) => onSelect(event.target.value)}
      >
        {organizations.map((org) => (
          <option key={org.id} value={org.id}>
            {org.name}
          </option>
        ))}
      </select>
    </label>
  );
}
