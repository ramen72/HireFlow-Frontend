"use client";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Mail, MapPin, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

// contact info-র তালিকা, যাতে map করে animate করা যায়
const info = [
  { icon: Mail, text: "support@hireflow.test" },
  { icon: Phone, text: "+880 1234 567890" },
  { icon: MapPin, text: "Dhaka, Bangladesh" },
];

export default function Contact() {
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); // Backend পেলে এখানে POST /contact বসান
    toast.success("Message sent! We'll reply soon.");
    e.currentTarget.reset();
  }

  return (
    <main className="mx-auto grid max-w-5xl gap-8 px-4 py-14 md:grid-cols-2">
      {/* বাম পাশ: বাম দিক থেকে স্লাইড হয়ে আসবে */}
      <motion.div
        initial={{ opacity: 0, x: -40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6 }}
      >
        <h1 className="text-4xl font-extrabold">Contact us</h1>
        <p className="mt-3 text-muted-foreground">
          Questions about a listing or your account? Send us a message.
        </p>

        <ul className="mt-6 space-y-4 text-sm">
          {info.map((item, i) => (
            // প্রতিটা item একটু দেরিতে আসবে (delay: i * 0.15)
            <motion.li
              key={item.text}
              className="flex items-center gap-3"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 + i * 0.15 }}
            >
              <item.icon className="h-5 w-5 text-primary" />
              {item.text}
            </motion.li>
          ))}
        </ul>
      </motion.div>

      {/* ডান পাশ: ডান দিক থেকে স্লাইড হয়ে আসবে */}
      <motion.div
        initial={{ opacity: 0, x: 40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
      >
        <Card>
          <CardHeader>
            <CardTitle>Send a message</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={submit} className="space-y-3">
              <Input placeholder="Your name" required />
              <Input type="email" placeholder="Email" required />
              <Textarea placeholder="Your message" rows={5} required />
              {/* button-এ hover করলে একটু বড় হবে, click করলে ছোট */}
              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Button className="w-full">Send</Button>
              </motion.div>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </main>
  );
}