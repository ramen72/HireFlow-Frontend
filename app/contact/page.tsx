"use client";
import { toast } from "sonner";
import { Mail, MapPin, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Contact() {
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); // Backend পেলে এখানে POST /contact বসান
    toast.success("Message sent! We'll reply soon."); e.currentTarget.reset();
  }
  return (
    <main className="mx-auto grid max-w-5xl gap-8 px-4 py-14 md:grid-cols-2">
      <div>
        <h1 className="text-4xl font-extrabold">Contact us</h1>
        <p className="mt-3 text-muted-foreground">Questions about a listing or your account? Send us a message.</p>
        <ul className="mt-6 space-y-4 text-sm">
          <li className="flex items-center gap-3"><Mail className="h-5 w-5 text-primary" />support@jobhub.example</li>
          <li className="flex items-center gap-3"><Phone className="h-5 w-5 text-primary" />+880 1234 567890</li>
          <li className="flex items-center gap-3"><MapPin className="h-5 w-5 text-primary" />Dhaka, Bangladesh</li>
        </ul>
      </div>
      <Card><CardHeader><CardTitle>Send a message</CardTitle></CardHeader>
        <CardContent><form onSubmit={submit} className="space-y-3">
          <Input placeholder="Your name" required />
          <Input type="email" placeholder="Email" required />
          <Textarea placeholder="Your message" rows={5} required />
          <Button className="w-full">Send</Button>
        </form></CardContent></Card>
    </main>
  );
}
