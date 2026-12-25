"use client";
import { motion } from "framer-motion";

// পুরো সাইটের একটাই ব্যাকগ্রাউন্ড: Hero-র নীল + বেগুনি আলো, স্ক্রল করলেও স্থির থাকে
export function PageBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <motion.div
        className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-primary/25 blur-3xl"
        animate={{ scale: [1, 1.25, 1], x: [0, 40, 0] }}
        transition={{ duration: 9, repeat: Infinity }}
      />
      <motion.div
        className="absolute -right-24 top-20 h-96 w-96 rounded-full bg-purple-300/20 blur-3xl"
        animate={{ scale: [1.2, 1, 1.2], y: [0, 50, 0] }}
        transition={{ duration: 11, repeat: Infinity }}
      />
      <motion.div
        className="absolute -bottom-24 left-1/3 h-96 w-96 rounded-full bg-primary/15 blur-3xl"
        animate={{ scale: [1, 1.2, 1], x: [0, -50, 0] }}
        transition={{ duration: 13, repeat: Infinity }}
      />
    </div>
  );
}