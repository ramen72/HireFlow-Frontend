"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ROLE_LABEL, useUser, type Role } from "@/lib/auth";
import { assignableRoles, canManage, getUsers, removeUser, updateUser, type AppUser } from "@/lib/users";
import { logAction } from "@/lib/activity";
import { RequireRole } from "@/components/require-role";
import { Empty, PageHeader, Pill, RoleBadge, TableWrap, selectCls, td, th } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function Users() {
  const { user: me } = useUser();
  const [users, setUsers] = useState<AppUser[]>([]); const [q, setQ] = useState("");
  const load = () => setUsers(getUsers());
  useEffect(load, []);
  if (!me) return null;
  const list = users.filter((u) => (u.name + u.email).toLowerCase().includes(q.toLowerCase()));
  const editable = (u: AppUser) => u.email !== me.email && canManage(me.role, u.role);

  function changeRole(u: AppUser, role: Role) {
    updateUser(u.id, { role }); logAction(me!.email, `Changed role of ${u.email}: ${ROLE_LABEL[u.role]} → ${ROLE_LABEL[role]}`);
    toast.success("Role updated"); load();
  }
  function toggleBan(u: AppUser) {
    const status = u.status === "active" ? "banned" : "active";
    updateUser(u.id, { status }); logAction(me!.email, `${status === "banned" ? "Suspended" : "Reactivated"} ${u.email}`);
    toast.success(status === "banned" ? "User suspended" : "User reactivated"); load();
  }
  function remove(u: AppUser) {
    if (!window.confirm(`Delete ${u.email}?`)) return;
    removeUser(u.id); logAction(me!.email, `Deleted user ${u.email}`); toast.success("User deleted"); load();
  }
  return (
    <>
      <PageHeader title="Users" desc={me.role === "admin" ? "Admins can manage users, recruiters and moderators." : "Super admins can manage every account."}>
        <Input placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} className="w-64" />
      </PageHeader>
      {list.length === 0 ? <Empty text="No users found." /> : (
        <TableWrap>
          <thead className="border-b bg-muted/40"><tr><th className={th}>User</th><th className={th}>Role</th><th className={th}>Status</th><th className={th}>Joined</th><th className={th}>Actions</th></tr></thead>
          <tbody className="divide-y">
            {list.map((u) => (
              <tr key={u.id}>
                <td className={td}><p className="font-medium">{u.name}</p><p className="text-xs text-muted-foreground">{u.email}</p></td>
                <td className={td}>
                  {editable(u) ? (
                    <select className={selectCls} value={u.role} onChange={(e) => changeRole(u, e.target.value as Role)}>
                      {assignableRoles(me.role).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                    </select>
                  ) : <RoleBadge role={u.role} />}
                </td>
                <td className={td}><Pill text={u.status} /></td>
                <td className={td + " text-muted-foreground"}>{new Date(u.createdAt).toLocaleDateString()}</td>
                <td className={td}>
                  {editable(u) ? (
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => toggleBan(u)}>{u.status === "active" ? "Suspend" : "Reactivate"}</Button>
                      {me.role === "superadmin" && <Button size="sm" variant="destructive" onClick={() => remove(u)}>Delete</Button>}
                    </div>
                  ) : <span className="text-xs text-muted-foreground">{u.email === me.email ? "You" : "Protected"}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
    </>
  );
}
export default function Page() { return <RequireRole roles={["admin", "superadmin"]}><Users /></RequireRole>; }