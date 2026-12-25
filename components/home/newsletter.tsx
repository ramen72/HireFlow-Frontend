"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Mail, Send } from "lucide-react";
import { toast } from "sonner";

export function Newsletter() {
  const [done, setDone] = useState(false);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); // Backend পেলে এখানে POST /subscribe বসান
    setDone(true);
    toast.success("Subscribed! Check your inbox.");
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
        className="relative overflow-hidden rounded-3xl border bg-gradient-to-br from-primary/10 via-background to-purple-500/10 px-6 py-14 text-center shadow-xl"
      >
        <motion.div
          className="absolute -left-16 -top-16 h-56 w-56 rounded-full bg-primary/20 blur-3xl"
          animate={{ scale: [1, 1.3, 1], x: [0, 30, 0] }}
          transition={{ duration: 8, repeat: Infinity }}
        />
        <motion.div
          className="absolute -bottom-20 -right-10 h-64 w-64 rounded-full bg-purple-500/20 blur-3xl"
          animate={{ scale: [1.3, 1, 1.3], y: [0, -30, 0] }}
          transition={{ duration: 9, repeat: Infinity }}
        />

        <div className="relative">
          <motion.div
            animate={{ y: [0, -8, 0], rotate: [0, -6, 6, 0] }}
            transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
            className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-black text-white shadow-lg"
          >
            <Mail className="h-8 w-8" />
          </motion.div>

          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Never miss a great job</h2>
          <p className="mx-auto mt-3 max-w-md text-muted-foreground">
            Get the best new openings and career tips in your inbox every week. No spam, unsubscribe anytime.
          </p>

          <div className="mx-auto mt-8 min-h-[64px] max-w-md">
            <AnimatePresence mode="wait">
              {done ? (
                <motion.div
                  key="ok"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex items-center justify-center gap-2 rounded-full border bg-background py-4 font-medium text-green-600"
                >
                  <CheckCircle2 className="h-5 w-5" /> You&apos;re subscribed. Welcome aboard!
                </motion.div>
              ) : (
                <motion.form
                  key="form"
                  onSubmit={submit}
                  exit={{ opacity: 0, y: -10 }}
                  className="flex items-center gap-2 rounded-full border bg-background p-1.5 shadow-md transition focus-within:ring-2 focus-within:ring-primary/40"
                >
                  <input
                    type="email"
                    required
                    placeholder="Enter your email"
                    className="min-w-0 flex-1 bg-transparent px-4 text-sm outline-none placeholder:text-muted-foreground"
                  />
                  <motion.button
                    type="submit"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="inline-flex items-center gap-2 rounded-full bg-black px-6 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800 dark:border dark:border-white/20"
                  >
                    Subscribe <Send className="h-4 w-4" />
                  </motion.button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>

          <p className="mt-4 text-xs text-muted-foreground">Join 50,000+ job seekers already subscribed.</p>
        </div>
      </motion.div>
    </section>
  );
}