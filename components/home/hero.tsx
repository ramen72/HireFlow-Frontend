"use client";
import { motion } from "framer-motion";
import { Search, MapPin, Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const words = ["Find", "the", "job", "you", "were", "meant", "to", "do"];
const float = (d: number) => ({ animate: { y: [0, -14, 0] }, transition: { duration: 4, repeat: Infinity, ease: "easeInOut" as const, delay: d } });

export function Hero() {
  return (
    <section className="relative overflow-hidden py-24 lg:py-32">
      <motion.div className="absolute -left-24 -top-24 -z-10 h-80 w-80 rounded-full bg-primary/25 blur-3xl" animate={{ scale: [1, 1.25, 1], x: [0, 40, 0] }} transition={{ duration: 9, repeat: Infinity }} />
      <motion.div className="absolute -right-24 top-20 -z-10 h-96 w-96 rounded-full bg-purple-500/20 blur-3xl" animate={{ scale: [1.2, 1, 1.2], y: [0, 50, 0] }} transition={{ duration: 11, repeat: Infinity }} />
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 lg:grid-cols-2">
        <div>
          <motion.span initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="inline-block rounded-full border bg-background/60 px-3 py-1 text-xs font-medium text-primary">🚀 10,000+ jobs updated daily</motion.span>
         <i>
           <h1 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-6xl">
            {words.map((w, i) => (
              <motion.span key={i} className={`mr-3 inline-block ${w === "meant" ? "text-primary" : ""}`} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.07, duration: 0.5 }}>{w}</motion.span>
            ))}
          </h1>
         </i>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }} className="mt-5 max-w-lg text-lg text-muted-foreground">Search thousands of openings, apply in a minute and track every stage of your application.</motion.p>
          <motion.form action="/jobs" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1 }} className="mt-8 flex max-w-lg gap-2 rounded-xl border bg-background p-2 shadow-lg">
            <div className="relative flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input name="q" placeholder="Job title or keyword" className="border-0 pl-9 focus-visible:ring-0" /></div>
            <Button type="submit">Search</Button>
          </motion.form>
        </div>
        <div className="relative hidden h-80 lg:block">
          {[["Frontend Developer", "Remote · $4k–6k", "left-0 top-4", 0], ["UI/UX Designer", "Dhaka · Full time", "right-0 top-24", 0.8], ["Product Manager", "Hybrid · Senior", "left-16 bottom-0", 1.6]].map(([t, s, pos, d]) => (
            <motion.div key={t as string} {...float(d as number)} className={`absolute ${pos} flex w-64 items-center gap-3 rounded-xl border bg-card p-4 shadow-xl`}>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary"><Briefcase className="h-5 w-5" /></div>
              <div><p className="text-sm font-semibold">{t}</p><p className="flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="h-3 w-3" />{s}</p></div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
