import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Target, Users, ShieldCheck, Zap } from "lucide-react";

const values = [
  { icon: Target, t: "Clarity", d: "Clear job details and a transparent hiring process." },
  { icon: Users, t: "People first", d: "Every candidate deserves a fair and timely response." },
  { icon: ShieldCheck, t: "Trust", d: "Verified listings and respect for your data." },
  { icon: Zap, t: "Speed", d: "From search to offer, with as few steps as possible." },
];
const team = [["Aisha Rahman", "Founder & CEO"], ["Imran Khan", "Head of Product"], ["Sadia Islam", "Lead Engineer"], ["Farhan Ahmed", "Head of Community"]];
export default function About() {
  return (
    <main>
      <section className="bg-gradient-to-b from-primary/10 to-background py-20 text-center">
        <div className="mx-auto max-w-3xl px-4">
          <h1 className="text-4xl font-extrabold">About <span className="text-primary">HireFlow</span></h1>
          <p className="mt-4 text-lg text-muted-foreground">We help people find meaningful work and help companies hire with confidence.</p>
        </div>
      </section>
      <section className="mx-auto max-w-4xl px-4 py-12">
        <h2 className="mb-3 text-2xl font-bold">Our story</h2>
        <p className="text-muted-foreground">HireFlow started with a simple idea: applying for a job should not feel like sending a message into a void. We built a platform where candidates can see exactly where their application stands, and recruiters can manage every stage from posting to hiring in one place.</p>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-8">
        <h2 className="mb-6 text-center text-2xl font-bold">Our values</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {values.map(({ icon: I, t, d }) => <Card key={t}><CardContent className="pt-6"><I className="mb-3 h-7 w-7 text-primary" /><h3 className="font-semibold">{t}</h3><p className="text-sm text-muted-foreground">{d}</p></CardContent></Card>)}
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="mb-6 text-center text-2xl font-bold">Meet the team</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {team.map(([n, r]) => (
            <Card key={n}><CardContent className="flex flex-col items-center pt-6">
              <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-xl font-bold text-primary">{n[0]}</div>
              <p className="font-semibold">{n}</p><p className="text-sm text-muted-foreground">{r}</p>
            </CardContent></Card>
          ))}
        </div>
      </section>
      <div className="text-center"><Button asChild><Link href="/contact">Get in touch</Link></Button></div>
    </main>
  );
}
