"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

const DURATION = 6; // প্রতি slide কত সেকেন্ড থাকবে

// নিজের ছবি ব্যবহার করতে: ছবি /public/banners/ এ রাখুন, তারপর img: "/banners/1.jpg"
const slides = [
  {
    img: "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=1800&q=80", c: "from-blue-700 to-indigo-900",
    tag: "10,000+ jobs live", title: "Find the job that fits your life", desc: "Search thousands of openings from top companies and apply in one minute.",
    cta: "Browse jobs", href: "/jobs", cta2: "Remote jobs", href2: "/jobs?q=remote", stat: "🔥 1,200 new jobs this week"
  },
  {
    img: "https://images.unsplash.com/photo-1551434678-e076c223a692?auto=format&fit=crop&w=1800&q=80", c: "from-emerald-700 to-teal-900",
    tag: "Tech & Software", title: "Top tech companies are hiring", desc: "From startups to global teams, discover developer, design and data roles.",
    cta: "See tech jobs", href: "/jobs?q=developer", cta2: "Design jobs", href2: "/jobs?q=design", stat: "💻 2,400 software openings"
  },
  {
    img: "https://images.unsplash.com/photo-1600880292203-757bb62b4baf?auto=format&fit=crop&w=1800&q=80", c: "from-purple-700 to-pink-800",
    tag: "For recruiters", title: "Hiring? Post a job for free", desc: "Reach thousands of qualified candidates and manage every applicant in one dashboard.",
    cta: "Post a job", href: "/recruiter/new", cta2: "Recruiter login", href2: "/login", stat: "⚡ Average 48h to first applicant"
  },
  {
    img: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1800&q=80", c: "from-orange-600 to-rose-800",
    tag: "Track progress", title: "Know where you stand, always", desc: "Follow each application from applied to interview to hired, with full status history.",
    cta: "Get started", href: "/login", cta2: "How it works", href2: "/about", stat: "✅ 8,000+ people hired"
  },
];

const container = { hidden: {}, show: { transition: { staggerChildren: 0.12, delayChildren: 0.25 } } };
const item = { hidden: { opacity: 0, y: 28 }, show: { opacity: 1, y: 0, transition: { duration: 0.6 } } };

export function BannerSlider() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const go = useCallback((n: number) => setI((x) => (x + n + slides.length) % slides.length), []);

  useEffect(() => {
    if (paused) return;
    const t = setTimeout(() => go(1), DURATION * 1000);
    return () => clearTimeout(t);
  }, [i, paused, go]);

  const s = slides[i];
  const onDragEnd = (_: unknown, info: PanInfo) => { if (info.offset.x < -80) go(1); else if (info.offset.x > 80) go(-1); };

  return (
    <section className="mx-auto max-w-7xl px-4 py-8">
      <div
      //  onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
        className="relative h-[460px] overflow-hidden rounded-3xl bg-slate-900 shadow-2xl md:h-[580px]">
        <AnimatePresence initial={false}>
          <motion.div key={i} className="absolute inset-0 cursor-grab active:cursor-grabbing"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }}
            drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.2} onDragEnd={onDragEnd}>
            {/* gradient fallback (ছবি লোড না হলে এটা দেখাবে) */}
            <div className={`absolute inset-0 bg-gradient-to-br ${s.c}`} />
            {/* ছবি: ধীরে zoom-out হয় */}
            <motion.img src={s.img} alt={s.title} draggable={false}
              onError={(e) => { e.currentTarget.style.display = "none"; }}
              className="absolute inset-0 h-full w-full object-cover"
              initial={{ scale: 1.15 }} animate={{ scale: 1 }} transition={{ duration: DURATION + 1, ease: "easeOut" }} />
            <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-black/10" />

            {/* লেখা */}
            <motion.div variants={container} initial="hidden" animate="show"
              className="relative z-10 flex h-full max-w-2xl flex-col justify-center px-8 text-white md:px-16">
              <motion.span variants={item} className="mb-4 inline-flex w-fit items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-medium backdrop-blur">
                <Sparkles className="h-3.5 w-3.5" />{s.tag}
              </motion.span>
              <motion.h2 variants={item} className="text-4xl font-extrabold leading-tight tracking-tight md:text-6xl">{s.title}</motion.h2>
              <motion.p variants={item} className="mt-4 text-base text-white/85 md:text-lg">{s.desc}</motion.p>
              <motion.div variants={item} className="mt-8 flex flex-wrap gap-3">
                <Button size="lg" asChild><Link href={s.href}>{s.cta}<ArrowRight className="h-4 w-4" /></Link></Button>
                <Button size="lg" variant="outline" className="border-white/40 bg-white/10 text-white backdrop-blur hover:bg-white/20 hover:text-white" asChild><Link href={s.href2}>{s.cta2}</Link></Button>
              </motion.div>
            </motion.div>

            {/* floating stat card (বড় স্ক্রিনে) */}
            <motion.div initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.9, duration: 0.6 }}
              className="absolute bottom-24 right-10 z-10 hidden md:block">
              <motion.div animate={{ y: [0, -10, 0] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className="rounded-2xl border border-white/30 bg-white/15 px-5 py-3 text-sm font-semibold text-white shadow-xl backdrop-blur-md">{s.stat}</motion.div>
            </motion.div>
          </motion.div>
        </AnimatePresence>

        {/* arrows */}
        {[-1, 1].map((d) => (
          <button key={d} aria-label={d < 0 ? "Previous slide" : "Next slide"} onClick={() => go(d)}
            className={`absolute top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-white/15 text-white backdrop-blur transition hover:bg-white/30 md:flex ${d < 0 ? "left-4" : "right-4"}`}>
            {d < 0 ? <ChevronLeft /> : <ChevronRight />}
          </button>
        ))}

        {/* dots + progress bar */}
        <div className="absolute bottom-5 left-0 right-0 z-20 flex justify-center gap-2">
          {slides.map((_, k) => (
            <button key={k} aria-label={`Slide ${k + 1}`} onClick={() => setI(k)}
              className={`relative h-2 overflow-hidden rounded-full bg-white/40 transition-all ${k === i ? "w-12" : "w-2"}`}>
              {k === i && !paused && (
                <motion.span key={`${i}-${paused}`} className="absolute inset-y-0 left-0 bg-white" initial={{ width: 0 }} animate={{ width: "100%" }} transition={{ duration: DURATION, ease: "linear" }} />
              )}
              {k === i && paused && <span className="absolute inset-0 bg-white" />}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}