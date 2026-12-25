"use client";
import { useRef } from "react";
import Link from "next/link";
import { motion, useScroll } from "framer-motion";
import { ArrowRight, BadgeCheck, CalendarCheck, Check, FileText, Search, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

const steps: { icon: LucideIcon; title: string; desc: string; points: string[] }[] = [
  { icon: Search, title: "Search jobs", desc: "Browse thousands of openings from top companies.", points: ["Filter by role or keyword", "See full job details"] },
  { icon: FileText, title: "Apply in a minute", desc: "Send your details with one simple form.", points: ["Add your resume link", "Your info is pre-filled"] },
  { icon: CalendarCheck, title: "Get interviewed", desc: "Recruiters shortlist you and schedule interviews.", points: ["Get shortlisted fast", "Track interview stages"] },
  { icon: BadgeCheck, title: "Get hired", desc: "Receive your offer and follow every update.", points: ["See your status history", "Accept the offer"] },
];

export function HowItWorks() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 55%"] });

  return (
    <section className="mx-auto max-w-5xl px-4 py-16">
      <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mb-14 text-center">
        <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">Simple process</span>
        <h2 className="mt-3 text-3xl font-bold sm:text-4xl">How HireFlow works</h2>
        <p className="mt-2 text-muted-foreground">From search to offer in four easy steps.</p>
      </motion.div>

      <div ref={ref} className="relative">
        {/* উল্লম্ব রেখা: স্ক্রলের সঙ্গে উপর থেকে নিচে ভরে যায় */}
        <div className="absolute bottom-0 left-6 top-0 w-0.5 -translate-x-1/2 bg-border md:left-1/2">
          <motion.div className="h-full origin-top bg-primary" style={{ scaleY: scrollYProgress }} />
        </div>

        {steps.map(({ icon: Icon, title, desc, points }, i) => {
          const right = i % 2 === 1;
          return (
            <div key={title} className="relative mb-12 last:mb-0 md:mb-16">
              {/* রেখার উপরের গোল আইকন */}
              <motion.div initial={{ scale: 0 }} whileInView={{ scale: 1 }} viewport={{ once: true, margin: "-80px" }}
                transition={{ type: "spring", stiffness: 260, damping: 18 }}
                className="absolute left-6 top-6 z-10 flex h-12 w-12 -translate-x-1/2 items-center justify-center rounded-full border-4 border-background bg-primary text-primary-foreground shadow-lg md:left-1/2">
                <Icon className="h-5 w-5" />
              </motion.div>

              {/* আইকন থেকে কার্ড পর্যন্ত বাম/ডান সংযোগ রেখা */}
              <motion.div initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.5, delay: 0.25 }}
                className={`absolute left-12 top-[calc(3rem-1px)] h-0.5 w-4 origin-left bg-primary md:w-12 ${right ? "md:left-[calc(50%+1.5rem)] md:origin-left" : "md:left-auto md:right-[calc(50%+1.5rem)] md:origin-right"}`}>
                <span className={`absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-primary ${right ? "right-0 translate-x-1/2" : "right-0 translate-x-1/2 md:left-0 md:right-auto md:-translate-x-1/2"}`} />
              </motion.div>

              <motion.div initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.55 }} whileHover={{ y: -4 }}
                className={`ml-16 rounded-2xl border bg-card p-6 shadow-sm transition-shadow hover:shadow-lg md:ml-0 md:w-[calc(50%-4.5rem)] ${right ? "md:ml-auto" : ""}`}>
                <span className="text-xs font-bold uppercase tracking-widest text-primary">Step 0{i + 1}</span>
                <h3 className="mt-1 text-xl font-semibold">{title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{desc}</p>
                <ul className="mt-4 space-y-2 text-sm">
                  {points.map((p) => (
                    <li key={p} className="flex items-center gap-2"><Check className="h-4 w-4 text-green-600" />{p}</li>
                  ))}
                </ul>
              </motion.div>
            </div>
          );
        })}
      </div>

      <div className="mt-14 text-center">
        <Button size="lg" asChild><Link href="/jobs">Start searching<ArrowRight className="h-4 w-4" /></Link></Button>
      </div>
    </section>
  );
}