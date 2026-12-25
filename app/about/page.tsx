import Link from "next/link";
import { ArrowRight, Eye, Handshake, Hourglass, MessageSquareOff, ShieldCheck, Target, Users, Zap, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FadeIn } from "@/components/home/fade-in";

const stats = [["10k+", "Active jobs"], ["50k+", "Candidates"], ["2k+", "Companies"], ["8k+", "Hires made"]];

const values: { icon: LucideIcon; t: string; d: string }[] = [
  { icon: Eye, t: "Clarity over mystery", d: "Silence is the worst answer a candidate can get. Even a clear \"no\" is better than waiting in the dark." },
  { icon: Hourglass, t: "Respect for time", d: "No hour-long forms for candidates and no morning lost sorting messages for recruiters." },
  { icon: ShieldCheck, t: "Trust by design", d: "Jobs are reviewed before they go live and every role has strict permissions." },
  { icon: Handshake, t: "People before paperwork", d: "Behind every application is a person hoping for a chance. Our tools exist to bring people together." },
];

const timeline = [
  { year: "The spark", t: "A frustrating silence", d: "We watched talented friends apply to dozens of jobs and hear nothing back. The problem was never the people, it was the process." },
  { year: "The idea", t: "One shared picture", d: "What if candidates and recruiters could see the same story? One status, one history, no guessing." },
  { year: "The build", t: "Simple on purpose", d: "We built search, one-minute applications, recruiter pipelines and a review team, and cut everything that did not make hiring clearer." },
  { year: "Today", t: "A connected space", d: "Job seekers, recruiters and moderators work in one place, and every action leaves a clear trail." },
  { year: "Next", t: "A conversation, not a lottery", d: "Faster feedback, smarter job matching, better tools for hiring teams and a smoother experience on every device." },
];

const team = [["Aisha Rahman", "Founder & CEO"], ["Imran Khan", "Head of Product"], ["Sadia Islam", "Lead Engineer"], ["Farhan Ahmed", "Head of Community"]];

export default function About() {
  return (
    <main>
      {/* Hero */}
      {/* <section className="py-20 text-center">
        <div className="mx-auto max-w-3xl px-4">
          <FadeIn>
            <span className="rounded-full border bg-background/60 px-3 py-1 text-xs font-medium text-primary">About us</span>
            <h1 className="mt-4 text-4xl font-extrabold sm:text-6xl">About <span className="text-primary">HireFlow</span></h1>
            <p className="mt-4 text-lg text-muted-foreground">We help people find meaningful work and help companies hire with confidence.</p>
          </FadeIn>
        </div>
      </section> */}

      {/* Chapter 1: silence */}
      <section className="mx-auto mt-10 max-w-4xl px-4 py-12">
        <FadeIn>
          <p className="text-sm font-bold uppercase tracking-widest text-primary">Our story</p>
          <h2 className="mt-2 text-3xl font-bold sm:text-4xl">It started with silence</h2>
          <div className="mt-6 space-y-4 text-lg text-muted-foreground">
            <p>Almost everyone who has looked for a job knows the feeling. You spend an evening polishing your resume, write a cover letter you are proud of, and press &quot;Submit&quot;. Then nothing happens. No confirmation, no update, no &quot;we received it&quot;. Days turn into weeks, and you are left wondering whether anyone read it at all.</p>
            <p>Recruiters live on the other side of the same problem. Applications arrive in inboxes, spreadsheets and chat messages. Candidates get lost between stages, feedback gets stuck in someone&apos;s notes, and good people are missed simply because the process was too messy to keep track of.</p>
          </div>
        </FadeIn>
      </section>

      {/* Pull quote */}
      <section className="mx-auto max-w-5xl px-4 py-6">
        <FadeIn>
          <blockquote className="rounded-3xl border bg-card px-6 py-12 text-center shadow-sm sm:px-16">
           <i>
             <p className="text-2xl font-bold leading-snug sm:text-4xl">
              &ldquo;Applying for a job should not feel like sending a message <span className="text-primary">into a void.</span>&rdquo;
            </p>
           </i>
            <footer className="mt-4 text-sm text-muted-foreground">The idea behind HireFlow</footer>
          </blockquote>
        </FadeIn>
      </section>

      {/* Two sides of the problem */}
      <section className="mx-auto max-w-6xl px-4 py-14">
        <FadeIn><h2 className="mb-8 text-center text-3xl font-bold">Two sides of the same problem</h2></FadeIn>
        <div className="grid gap-4 md:grid-cols-2">
          <FadeIn className="h-full">
            <Card className="h-full"><CardContent className="pt-6">
              <MessageSquareOff className="mb-3 h-8 w-8 text-primary" />
              <h3 className="text-xl font-semibold">For candidates</h3>
              <p className="mt-2 text-muted-foreground">No confirmation, no updates and no idea where you stand. You keep refreshing your inbox and start doubting a resume you worked hard on.</p>
            </CardContent></Card>
          </FadeIn>
          <FadeIn delay={0.1} className="h-full">
            <Card className="h-full"><CardContent className="pt-6">
              <Users className="mb-3 h-8 w-8 text-primary" />
              <h3 className="text-xl font-semibold">For recruiters</h3>
              <p className="mt-2 text-muted-foreground">Applicants scattered across inboxes and spreadsheets. Feedback gets lost, replies are late and the right person slips through the cracks.</p>
            </CardContent></Card>
          </FadeIn>
        </div>
      </section>

      {/* Chapter 2: the idea */}
      <section className="mx-auto max-w-4xl px-4 py-12">
        <FadeIn>
          <h2 className="text-3xl font-bold sm:text-4xl">The idea: one shared picture</h2>
          <div className="mt-6 space-y-4 text-lg text-muted-foreground">
            <p>We asked one question: <strong className="text-foreground">what if both sides could see the same story?</strong></p>
            <p>A candidate should always know where their application stands, whether it is received, shortlisted, in interview or decided. A recruiter should always know who is waiting, who needs a reply and who is ready for the next step. If both sides share one clear picture, hiring becomes faster, fairer and a lot more human.</p>
            <p>That became our guiding principle. Every feature we build has to pass the same test: does it make the process clearer for the person on the other side?</p>
          </div>
        </FadeIn>
      </section>

      {/* Timeline */}
      <section className="mx-auto max-w-4xl mt-10 px-4 py-12">
        <FadeIn><h2 className="mb-10 text-center text-3xl font-bold">Our journey</h2></FadeIn>
        <ol className="relative space-y-8 border-l-2 border-primary/30 pl-8">
          {timeline.map((s, i) => (
            <FadeIn key={s.t} delay={i * 0.05}>
              <li className="relative">
                <span className="absolute -left-[41px] top-1 flex h-4 w-4 rounded-full border-4 border-background bg-primary" />
                <p className="text-xs font-bold uppercase tracking-widest text-primary">{s.year}</p>
                <h3 className="mt-1 text-xl font-semibold">{s.t}</h3>
                <p className="mt-1 text-muted-foreground">{s.d}</p>
              </li>
            </FadeIn>
          ))}
        </ol>
      </section>

      {/* What we built */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <FadeIn><h2 className="mb-8 text-center text-3xl font-bold">What we built</h2></FadeIn>
        <div className="grid gap-4 md:grid-cols-3">
          {([
            [Target, "For candidates", "Search real openings, apply in about a minute and follow every step with a full status history. No guessing, no chasing."],
            [Zap, "For recruiters", "Post a job, review applicants and move each person from shortlist to interview to offer, without juggling five different tools."],
            [ShieldCheck, "For the platform", "A team of moderators and admins reviews listings, so job seekers can trust what they see and recruiters can trust who finds them."],
          ] as [LucideIcon, string, string][]).map(([I, t, d], i) => (
            <FadeIn key={t} delay={i * 0.1} className="h-full">
              <Card className="h-full transition hover:-translate-y-1 hover:shadow-lg"><CardContent className="pt-6">
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary"><I className="h-6 w-6" /></div>
                <h3 className="font-semibold">{t}</h3><p className="mt-1 text-sm text-muted-foreground">{d}</p>
              </CardContent></Card>
            </FadeIn>
          ))}
        </div>
      </section>

      {/* Stats */}
      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="grid grid-cols-2 gap-4 rounded-3xl border bg-card p-8 text-center md:grid-cols-4">
          {stats.map(([n, l]) => (
            <div key={l}><p className="text-3xl font-extrabold text-primary sm:text-4xl">{n}</p><p className="text-sm text-muted-foreground">{l}</p></div>
          ))}
        </div>
      </section>

      {/* Values */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <FadeIn><h2 className="mb-8 text-center text-3xl font-bold">What we believe</h2></FadeIn>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {values.map(({ icon: I, t, d }, i) => (
            <FadeIn key={t} delay={i * 0.08} className="h-full">
              <Card className="h-full"><CardContent className="pt-6"><I className="mb-3 h-7 w-7 text-primary" /><h3 className="font-semibold">{t}</h3><p className="mt-1 text-sm text-muted-foreground">{d}</p></CardContent></Card>
            </FadeIn>
          ))}
        </div>
      </section>

      {/* Today and tomorrow */}
      <section className="mx-auto max-w-4xl px-4 py-12">
        <FadeIn>
          <h2 className="text-3xl font-bold sm:text-4xl">Where we are, and where we are going</h2>
          <div className="mt-6 space-y-4 text-lg text-muted-foreground">
            <p>Today, HireFlow brings job seekers, recruiters and moderators together in one connected space. Candidates search and apply. Recruiters manage their pipeline. Our staff keep the marketplace honest. Every action leaves a clear trail, so nobody has to wonder what happened.</p>
            <p>We are still growing, and we still read every piece of feedback, because the best ideas come from the people who use the product every day.</p>
            <p>Our goal is simple: we want hiring to feel less like a lottery and more like a conversation. If you are looking for your next opportunity, we hope HireFlow helps you find it. If you are building a team, we hope it helps you find the right people.</p>
          </div>
        </FadeIn>
      </section>

      {/* Team */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <FadeIn><h2 className="mb-8 text-center text-3xl font-bold">Meet the team</h2></FadeIn>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {team.map(([n, r], i) => (
            <FadeIn key={n} delay={i * 0.08} className="h-full">
              <Card className="h-full"><CardContent className="flex flex-col items-center pt-6">
                <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-xl font-bold text-primary">{n[0]}</div>
                <p className="font-semibold">{n}</p><p className="text-sm text-muted-foreground">{r}</p>
              </CardContent></Card>
            </FadeIn>
          ))}
        </div>
      </section>

      
    </main>
  );
}