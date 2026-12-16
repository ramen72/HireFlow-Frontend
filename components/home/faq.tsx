"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";

const faqs = [
  ["Is JobHub free for candidates?", "Yes. Browsing jobs and applying are completely free."],
  ["How do I apply for a job?", "Log in as a candidate, open any job and fill in the Apply form with your resume link."],
  ["How can I track my application?", "Open My Applications to see the current stage and the full status history."],
  ["How do I post a job?", "Log in as a recruiter and click Post a Job. It appears on the jobs page instantly."],
  ["Can I change my application after sending it?", "Not yet. Contact the recruiter or apply again with updated details."],
  ["Which companies are hiring here?", "Companies of all sizes, from startups to large teams, across many categories."],
];
export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="space-y-3">
      {faqs.map(([q, a], i) => (
        <div key={q} className="rounded-xl border bg-card">
          <button onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center justify-between p-4 text-left font-medium">
            {q}<motion.span animate={{ rotate: open === i ? 180 : 0 }}><ChevronDown className="h-5 w-5" /></motion.span>
          </button>
          <AnimatePresence initial={false}>
            {open === i && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <p className="px-4 pb-4 text-sm text-muted-foreground">{a}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}
