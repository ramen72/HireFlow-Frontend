import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { PageBackground } from "@/components/home/page-bg";
import { Toaster } from "@/components/ui/sonner";
import { ChatWidget } from "@/components/chat-widget";

export const metadata: Metadata = {
  title: "HireFlow",
  description: "Find your next job",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="relative flex min-h-screen flex-col">
        <Providers>
          <PageBackground />
          <Navbar />
          <div className="flex-1">{children}</div>
          <Footer />
          <ChatWidget />
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}
