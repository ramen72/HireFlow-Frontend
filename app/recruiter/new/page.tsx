"use client";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createJob } from "@/lib/local";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { RequireRole } from "@/components/require-role";
import { useUser } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function NewJob() {
  const { user } = useUser();
  const router = useRouter();
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget); const g = (k: string) => String(f.get(k));
    // createJob এখন "pending" বা "approved" ফেরত দেয় (Settings-এর "Require job approval" অনুযায়ী)
    const st = createJob({ id: crypto.randomUUID(), title: g("title"), company: g("company"), location: g("location"), type: g("type"), salary: g("salary") || "Not disclosed", category: "General", description: g("description"), postedAt: new Date().toISOString(), ownerEmail: user?.email });
    toast.success(st === "pending" ? "Submitted for review. A moderator will approve it soon." : "Job published!");
    router.push("/dashboard");
  }
  return (
    <RequireRole role="recruiter"><main className="mx-auto max-w-2xl px-4 py-10">
      <Card><CardHeader><CardTitle>Post a Job</CardTitle></CardHeader>
        <CardContent><form onSubmit={submit} className="space-y-3">
          <Input name="title" placeholder="Job title" required />
          <Input name="company" placeholder="Company" required />
          <Input name="location" placeholder="Location" required />
          <Input name="type" placeholder="Full time / Part time" required />
          <Input name="salary" placeholder="Salary (optional)" />
          <Textarea name="description" placeholder="Job description" required />
          <Button className="w-full">Submit Job</Button>
        </form></CardContent></Card>
    </main></RequireRole>
  );
}