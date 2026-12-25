"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import { animate, motion, useInView } from "framer-motion";
import { Button } from "@/components/ui/button";

function Counter({ to, suffix = "" }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null); const inView = useInView(ref, { once: true });
  useEffect(() => {
    if (!inView) return;
    const c = animate(0, to, { duration: 1.8, ease: "easeOut", onUpdate: (v) => { if (ref.current) ref.current.textContent = Math.round(v).toLocaleString() + suffix; } });
    return () => c.stop();
  }, [inView, to, suffix]);
  return <span ref={ref}>0{suffix}</span>;
}

const stats: [number, string, string][] = [[10000, "Active jobs", "+"], [2000, "Companies", "+"], [50000, "Candidates", "+"], [8000, "Hires made", "+"]];
export function StatsBanner() {
  return (
    <section className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-4 py-12 text-center md:grid-cols-4">
      {stats.map(([n, l, s]) => (
        <div key={l}><p className="text-4xl font-extrabold text-primary"><Counter to={n} suffix={s} /></p><p className="text-sm text-muted-foreground">{l}</p></div>
      ))}
    </section>
  );
}

const items = ["Software", "Design", "Marketing", "Customer Support", "Sales", "Finance", "Data", "Product", "HR", "DevOps"];
export function Marquee() {
  return (
    <div className="overflow-hidden border-y bg-muted/40 py-4">
      <motion.div className="flex w-max gap-4" animate={{ x: ["0%", "-50%"] }} transition={{ duration: 25, repeat: Infinity, ease: "linear" }}>
        {[...items, ...items].map((t, i) => <span key={i} className="rounded-full border bg-background px-5 py-1.5 text-sm font-medium">{t}</span>)}
      </motion.div>
    </div>
  );
}

export function PromoBanner() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-12">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-primary to-purple-600 px-8 py-16 text-center text-primary-foreground">
        <motion.div className="absolute -left-10 -top-10 h-48 w-48 rounded-full bg-white/10" animate={{ scale: [1, 1.3, 1] }} transition={{ duration: 6, repeat: Infinity }} />
        <motion.div className="absolute -bottom-12 -right-8 h-56 w-56 rounded-full bg-white/10" animate={{ scale: [1.3, 1, 1.3] }} transition={{ duration: 7, repeat: Infinity }} />
        <h2 className="relative text-3xl font-bold sm:text-4xl">Hiring? Reach thousands of talented people</h2>
        <p className="relative mx-auto mt-3 max-w-xl opacity-90">Post a job in minutes and manage every applicant from one dashboard.</p>
        <div className="relative mt-8 flex flex-wrap justify-center gap-3">
          <Button size="lg" variant="secondary" asChild><Link href="/recruiter/new">Post a Job</Link></Button>
          <Button size="lg" variant="outline" className="border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white" asChild><Link href="/login">Create account</Link></Button>
        </div>
      </div>
    </section>
  );
}
