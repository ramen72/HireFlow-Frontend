"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { BACKEND_ROLE_LABEL, toUiRole, useUser, type BackendRole } from "@/lib/auth";
import { deleteUser, listUsers, updateUserRole, updateUserStatus, type AdminUser } from "@/lib/users";
import { getErrorMessage } from "@/lib/http";
import { RequireRole } from "@/components/require-role";
import { Empty, PageHeader, Pill, RoleBadge, TableWrap, selectCls, td, th } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const ROLE_OPTIONS: BackendRole[] = [
  "CANDIDATE",
  "RECRUITER",
  "HR",
  "HIRING_MANAGER",
  "INTERVIEWER",
  "ORGANIZATION_ADMIN",
  "SUPER_ADMIN",
];

const STATUS_LABEL: Record<AdminUser["status"], string> = {
  ACTIVE: "active",
  BLOCKED: "blocked",
  DELETED: "deleted",
};

type Pending = { id: string; action: "role" | "status" | "delete" };

function Users() {
  const { user: me } = useUser();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await listUsers({ limit: 100 });
      setUsers(data.items);
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return users;
    return users.filter((u) =>
      `${u.name} ${u.email} ${BACKEND_ROLE_LABEL[u.role]}`.toLowerCase().includes(needle)
    );
  }, [users, q]);

  if (!me) return null;

  const isSuperAdmin = me.backendRole === "SUPER_ADMIN";
  const isSelf = (u: AdminUser) => u.id === me.id;
  // Mirrors the server rule: super admins can manage every other account (including other
  // super admins), never themselves; organization admins get a read-only view.
  const editable = (u: AdminUser) => isSuperAdmin && !isSelf(u) && u.status !== "DELETED";
  const replace = (updated: AdminUser) =>
    setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));

  async function changeRole(u: AdminUser, role: BackendRole) {
    if (pending || !editable(u) || u.role === role) return;
    setPending({ id: u.id, action: "role" });
    try {
      const updated = await updateUserRole(u.id, role);
      replace(updated);
      toast.success(`${updated.name} is now ${BACKEND_ROLE_LABEL[updated.role]}`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setPending(null);
    }
  }

  async function toggleStatus(u: AdminUser) {
    if (pending || !editable(u)) return;
    const status = u.status === "BLOCKED" ? "ACTIVE" : "BLOCKED";
    setPending({ id: u.id, action: "status" });
    try {
      const updated = await updateUserStatus(u.id, status);
      replace(updated);
      toast.success(status === "BLOCKED" ? `${updated.name} suspended` : `${updated.name} reactivated`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setPending(null);
    }
  }

  async function remove(u: AdminUser) {
    if (pending || !editable(u)) return;
    if (!window.confirm(`Delete ${u.email}? The account will be deactivated and signed out of all sessions.`)) {
      return;
    }
    setPending({ id: u.id, action: "delete" });
    try {
      await deleteUser(u.id);
      setUsers((prev) => prev.filter((x) => x.id !== u.id));
      toast.success(`${u.name} deleted`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setPending(null);
    }
  }

  return (
    <>
      <PageHeader
        title="Users"
        desc={
          isSuperAdmin
            ? "Super admins can manage every account, including other super admins — but not their own role or status."
            : "Read-only view of members of the organizations you administer. Only super admins can change roles, suspend accounts, or delete users."
        }
      >
        <Input
          placeholder="Search name, email or role"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="w-64"
        />
      </PageHeader>

      {loading ? (
        <div className="flex items-center gap-2.5 rounded-xl border bg-card p-10 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading users...
        </div>
      ) : loadError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/25 bg-destructive/5 p-5 text-sm text-destructive"
        >
          <span>{loadError}</span>
          <Button size="sm" variant="outline" onClick={() => void load()}>
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </Button>
        </div>
      ) : filtered.length === 0 ? (
        <Empty text={users.length === 0 ? "No users found." : "No users match your search."} />
      ) : (
        <TableWrap>
          <thead className="border-b bg-muted/40">
            <tr>
              <th className={th}>User</th>
              <th className={th}>Role</th>
              <th className={th}>Status</th>
              <th className={th}>Joined</th>
              <th className={th}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.map((u) => {
              const busy = pending?.id === u.id ? pending.action : null;
              return (
                <tr key={u.id}>
                  <td className={td}>
                    <p className="font-medium">{u.name}</p>
                    <p className="text-xs text-muted-foreground">{u.email}</p>
                  </td>
                  <td className={td}>
                    {editable(u) ? (
                      <select
                        aria-label={`Role for ${u.name}`}
                        className={`${selectCls} disabled:cursor-not-allowed disabled:opacity-55`}
                        value={u.role}
                        disabled={pending !== null}
                        onChange={(e) => void changeRole(u, e.target.value as BackendRole)}
                      >
                        {ROLE_OPTIONS.map((role) => (
                          <option key={role} value={role}>
                            {BACKEND_ROLE_LABEL[role]}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <RoleBadge role={toUiRole(u.role)} label={BACKEND_ROLE_LABEL[u.role]} />
                    )}
                  </td>
                  <td className={td}>
                    <Pill text={STATUS_LABEL[u.status]} />
                  </td>
                  <td className={td + " text-muted-foreground"}>{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td className={td}>
                    {editable(u) ? (
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" disabled={pending !== null} onClick={() => void toggleStatus(u)}>
                          {busy === "status" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                          {u.status === "BLOCKED" ? "Reactivate" : "Suspend"}
                        </Button>
                        <Button size="sm" variant="destructive" disabled={pending !== null} onClick={() => void remove(u)}>
                          {busy === "delete" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                          Delete
                        </Button>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        {isSelf(u) ? "You" : isSuperAdmin ? "Protected" : "View only"}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </TableWrap>
      )}
    </>
  );
}

export default function Page() {
  return (
    <RequireRole roles={["admin", "superadmin"]}>
      <Users />
    </RequireRole>
  );
}
