"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { login, ROLE_LABEL, type Role } from "@/lib/auth";
import { DEMO_ACCOUNTS, findUser, registerOrGet } from "@/lib/users";
import { getSettings } from "@/lib/settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default function Login() {
  const router = useRouter(); const [role, setRole] = useState<Role>("candidate");

  function enter(name: string, email: string, r: Role) {
    if (!findUser(email) && !getSettings().allowSignup) return toast.error("Registration is currently closed");
    const u = registerOrGet(name, email, r); // আগে থেকে থাকলে আগের role-ই থাকে
    if (u.status === "banned") return toast.error("This account is suspended");
    login({ name: u.name, email: u.email, role: u.role });
    router.push("/dashboard");
  }
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    enter(String(f.get("name")), String(f.get("email")), role);
  }
  return (
    <main className="mx-auto max-w-md space-y-4 px-4 py-12">
      <Card>
        <CardHeader><CardTitle>Welcome to JobHub</CardTitle><CardDescription>Demo login — no password needed.</CardDescription></CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {(["candidate", "recruiter"] as Role[]).map((r) => (
                <Button key={r} type="button" variant={role === r ? "default" : "outline"} onClick={() => setRole(r)}>{r === "candidate" ? "I'm looking for a job" : "I'm hiring"}</Button>
              ))}
            </div>
            <Input name="name" placeholder="Your name" required />
            <Input name="email" type="email" placeholder="Email" required />
            <Button className="w-full">Continue</Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="text-base">Try a demo account</CardTitle><CardDescription>Staff roles cannot be self-assigned. Use these to explore each dashboard.</CardDescription></CardHeader>
        <CardContent className="grid grid-cols-2 gap-2">
          {DEMO_ACCOUNTS.map((a) => <Button key={a.id} variant="outline" size="sm" onClick={() => enter(a.name, a.email, a.role)}>{ROLE_LABEL[a.role]}</Button>)}
        </CardContent>
      </Card>
    </main>
  );
}