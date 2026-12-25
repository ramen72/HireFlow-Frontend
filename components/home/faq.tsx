"use client";
import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";

const faqs = [
  ["Is HireFlow free for candidates?", "Yes. Browsing jobs and applying are completely free."],
  ["How do I apply for a job?", "Log in as a candidate, open any job and fill in the Apply form with your resume link."],
  ["How can I track my application?", "Open My Applications to see the current stage and the full status history."],
  ["How do I post a job?", "Log in as a recruiter and click Post a Job. It appears on the jobs page instantly."],
  ["Can I change my application after sending?", "Not yet. Contact the recruiter or apply again with updated details."],
  ["Which companies are hiring here?", "Companies of all sizes, from startups to large teams, across many categories."],
];

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section className="py-12">
      <div className="mx-auto max-w-3xl px-4">
        <div className="mb-6 text-center">
          <h2 className="text-2xl font-bold sm:text-3xl">Frequently asked questions</h2>
          <p className="mt-1 text-sm text-muted-foreground">Quick answers before you start.</p>
        </div>

        <div className="space-y-3">
          {faqs.map(([q, a], i) => {
            const isOpen = open === i;
            return (
              <div key={q} className="rounded-lg border bg-card">
                <button onClick={() => setOpen(isOpen ? null : i)} aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-medium">
                  <span>{q}</span>
                  <motion.span animate={{ rotate: isOpen ? 180 : 0 }} className="shrink-0 text-muted-foreground">
                    <ChevronDown className="h-4 w-4" />
                  </motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }} className="overflow-hidden">
                      <p className="px-4 pb-3 text-sm text-muted-foreground">{a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Still have questions? <Link href="/contact" className="font-medium text-foreground underline underline-offset-4">Contact us</Link>
        </p>
      </div>
    </section>
  );
}