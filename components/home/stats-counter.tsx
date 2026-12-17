"use client";
import { useEffect, useRef } from "react";
import { animate, motion, useInView } from "framer-motion";
import { Briefcase, Building2, UserCheck, Users, type LucideIcon } from "lucide-react";

function Counter({ to, suffix = "" }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  useEffect(() => {
    if (!inView) return;
    const c = animate(0, to, {
      duration: 2, ease: "easeOut",
      onUpdate: (v) => { if (ref.current) ref.current.textContent = Math.round(v).toLocaleString() + suffix; },
    });
    return () => c.stop();
  }, [inView, to, suffix]);
  return <span ref={ref}>0{suffix}</span>;
}

const stats: { icon: LucideIcon; value: number; label: string; color: string }[] = [
  { icon: Briefcase, value: 10000, label: "Active Jobs", color: "text-blue-600 bg-blue-500/10" },
  { icon: Building2, value: 2000, label: "Companies", color: "text-purple-600 bg-purple-500/10" },
  { icon: Users, value: 50000, label: "Candidates", color: "text-emerald-600 bg-emerald-500/10" },
  { icon: UserCheck, value: 8000, label: "Hires Made", color: "text-orange-600 bg-orange-500/10" },
];

export function StatsCounter() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-12">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(({ icon: Icon, value, label, color }, i) => (
          <motion.div key={label}
            initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }} transition={{ duration: 0.5, delay: i * 0.1 }}
            whileHover={{ y: -6 }}
            className="rounded-2xl border bg-card p-6 text-center shadow-sm transition-shadow hover:shadow-lg">
            <div className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl ${color}`}>
              <Icon className="h-7 w-7" />
            </div>
            <p className="text-3xl font-extrabold tracking-tight sm:text-4xl"><Counter to={value} suffix="+" /></p>
            <p className="mt-1 text-sm text-muted-foreground">{label}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}