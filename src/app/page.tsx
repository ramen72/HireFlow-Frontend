import Link from "next/link";
import { ArrowRight, BriefcaseBusiness, CheckCircle2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <main className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Link href="/" className="flex items-center gap-2 font-bold text-xl">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-primary-foreground">H</span>
          HireFlow
        </Link>
        <div className="flex gap-2">
          <Button variant="ghost" asChild><Link href="/login">Sign in</Link></Button>
          <Button asChild><Link href="/register">Get started</Link></Button>
        </div>
      </header>
      <section className="mx-auto grid max-w-6xl gap-10 px-6 pb-20 pt-16 lg:grid-cols-2 lg:items-center">
        <div>
          <div className="mb-5 inline-flex items-center rounded-full border px-3 py-1 text-sm text-muted-foreground">
            Multi-tenant recruitment workspace
          </div>
          <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">Hire the right people, with less friction.</h1>
          <p className="mt-6 max-w-xl text-lg text-muted-foreground">
            Manage organizations, recruiting teams, candidates, interviews, and hiring decisions from one secure platform.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" asChild><Link href="/register">Create workspace <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
            <Button size="lg" variant="outline" asChild><Link href="/login">Sign in</Link></Button>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {[["Organizations", Users], ["Recruitment", BriefcaseBusiness], ["Secure roles", CheckCircle2], ["Hiring clarity", ArrowRight]].map(([label, Icon]) => (
            <div key={String(label)} className="rounded-xl border bg-card p-6 shadow-sm">
              {typeof Icon !== "string" && <Icon className="h-5 w-5 text-primary" />}
              <p className="mt-6 font-semibold">{String(label)}</p>
              <p className="mt-1 text-sm text-muted-foreground">Built for collaborative, multi-tenant hiring.</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
