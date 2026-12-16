"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { login, type Role } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default function Login() {
  const router = useRouter(); const [role, setRole] = useState<Role>("candidate");
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    login({ name: String(f.get("name")), email: String(f.get("email")).toLowerCase(), role });
    router.push(role === "recruiter" ? "/recruiter" : "/jobs");
  }
  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <Card>
        <CardHeader><CardTitle>Welcome to JobHub</CardTitle><CardDescription>Demo login — no password needed.</CardDescription></CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {(["candidate", "recruiter"] as Role[]).map((r) => (
                <Button key={r} type="button" variant={role === r ? "default" : "outline"} onClick={() => setRole(r)} className="capitalize">{r}</Button>
              ))}
            </div>
            <Input name="name" placeholder="Your name" required />
            <Input name="email" type="email" placeholder="Email" required />
            <Button className="w-full">Continue as {role}</Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
