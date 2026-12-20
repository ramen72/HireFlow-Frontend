"use client";
import { motion } from "framer-motion";

// Hero-র মতো নীল + বেগুনি blur বল। যেকোনো সেকশনের ভিতরে বসান।
// সেকশনে লাগবে: className="relative isolate overflow-hidden"
export function Glow({ flip = false }: { flip?: boolean }) {
  return (
    <>
      <motion.div
        className={`pointer-events-none absolute -top-24 -z-10 h-80 w-80 rounded-full bg-primary/25 blur-3xl ${flip ? "-right-24" : "-left-24"}`}
        animate={{ scale: [1, 1.25, 1], x: [0, flip ? -40 : 40, 0] }}
        transition={{ duration: 9, repeat: Infinity }}
      />
      <motion.div
        className={`pointer-events-none absolute top-20 -z-10 h-96 w-96 rounded-full bg-purple-300/20 blur-3xl ${flip ? "-left-24" : "-right-24"}`}
        animate={{ scale: [1.2, 1, 1.2], y: [0, 50, 0] }}
        transition={{ duration: 11, repeat: Infinity }}
      />
    </>
  );
}