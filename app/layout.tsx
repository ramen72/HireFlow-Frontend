import type { Metadata } from "next";
// @ts-expect-error: Next.js provides the CSS module declarations used for global styles.
import "./globals.css";
import { Providers } from "@/components/providers";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { PageBackground } from "@/components/home/page-bg";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = { title: "JobHub", description: "Find your next job" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="relative flex min-h-screen flex-col">
        <Providers>
          <PageBackground />
          <Navbar />
          <div className="flex-1">{children}</div>
          <Footer />
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}