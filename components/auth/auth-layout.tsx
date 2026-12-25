import type { ReactNode } from "react";
import Link from "next/link";

const PHOTO =
  "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1400&q=80";

export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-12">
      <div className="grid overflow-hidden rounded-2xl border bg-card shadow-sm lg:min-h-[640px] lg:grid-cols-[1.05fr_0.95fr]">
        <section className="flex flex-col p-6 sm:p-10 lg:p-12">
          <Link href="/home" className="mb-8 inline-flex w-fit items-center text-lg font-bold tracking-tight">
            Hire<span className="text-primary">Flow</span>
          </Link>

          <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center">
            <div className="mb-7">
              <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
              {subtitle ? <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{subtitle}</p> : null}
            </div>
            {children}
          </div>

          <div className="mt-10 flex items-center gap-3 text-xs text-muted-foreground">
            <Link href="/jobs" className="transition-colors hover:text-foreground">
              Browse jobs
            </Link>
            <span aria-hidden>·</span>
            <Link href="/home" className="transition-colors hover:text-foreground">
              Back to home
            </Link>
          </div>
        </section>

        <aside className="relative hidden lg:block">
          <img
            src={PHOTO}
            alt="A team collaborating around a table with laptops"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/15" />

          <div className="relative flex h-full flex-col justify-between p-10 text-white">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-[0.2em] text-white/70">HireFlow</span>
              <a
                href="https://unsplash.com"
                target="_blank"
                rel="noreferrer"
                className="text-[10px] uppercase tracking-wider text-white/45 transition-colors hover:text-white/80"
              >
                Photo via Unsplash
              </a>
            </div>

            <div className="max-w-sm">
              <p className="text-2xl font-semibold leading-snug tracking-tight">
                Hiring works best when everyone knows what happens next.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-white/75">
                Post roles, review applicants, and keep every candidate moving — all in one place.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
