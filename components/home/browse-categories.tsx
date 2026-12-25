"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, Briefcase, Code, Headphones, HeartPulse, LineChart, Megaphone, Palette, GraduationCap, type LucideIcon } from "lucide-react";

type Cat = { name: string; query: string; icon: LucideIcon; jobs: number; color: string };

// jobs = নমুনা সংখ্যা। আসল সংখ্যা দিতে counts prop পাঠান (নিচে দেখুন)
const categories: Cat[] = [
  { name: "Software", query: "developer", icon: Code, jobs: 2400, color: "text-blue-600 bg-blue-500/10" },
  { name: "Design", query: "design", icon: Palette, jobs: 820, color: "text-pink-600 bg-pink-500/10" },
  { name: "Marketing", query: "marketing", icon: Megaphone, jobs: 960, color: "text-orange-600 bg-orange-500/10" },
  { name: "Customer Support", query: "support", icon: Headphones, jobs: 700, color: "text-emerald-600 bg-emerald-500/10" },
  { name: "Sales", query: "sales", icon: LineChart, jobs: 1100, color: "text-purple-600 bg-purple-500/10" },
  { name: "Business", query: "business", icon: Briefcase, jobs: 1300, color: "text-sky-600 bg-sky-500/10" },
  { name: "Healthcare", query: "health", icon: HeartPulse, jobs: 540, color: "text-red-600 bg-red-500/10" },
  { name: "Education", query: "teacher", icon: GraduationCap, jobs: 430, color: "text-yellow-600 bg-yellow-500/10" },
];

export function BrowseCategories({ counts }: { counts?: Record<string, number> }) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-14 mb-32">
      <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mb-8 text-center">
        <h2 className="text-3xl font-bold sm:text-4xl">Browse by category</h2>
        <p className="mt-2 text-muted-foreground">Explore openings in the fields that match your skills.</p>
      </motion.div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {categories.map((c, i) => {
          const Icon = c.icon; const n = counts?.[c.name] ?? c.jobs;
          return (
            <motion.div key={c.name} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }} transition={{ duration: 0.45, delay: i * 0.06 }} whileHover={{ y: -6 }}>
              <Link href={`/jobs?q=${encodeURIComponent(c.query)}`}
                className="group flex items-center gap-4 rounded-2xl border bg-card p-5 shadow-sm transition-shadow hover:border-primary/50 hover:shadow-lg">
                <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-110 ${c.color}`}>
                  <Icon className="h-7 w-7" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-semibold">{c.name}</h3>
                  <p className="text-sm text-muted-foreground">{n.toLocaleString()} jobs</p>
                </div>
                <ArrowUpRight className="h-5 w-5 text-muted-foreground opacity-0 transition group-hover:opacity-100" />
              </Link>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}