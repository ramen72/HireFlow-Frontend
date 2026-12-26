"use client";
import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react"; // hamburger ও close icon
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { logout, useUser } from "@/lib/auth";

export function Navbar() {
  const { user } = useUser();

  // mobile menu খোলা আছে কিনা
  const [open, setOpen] = useState(false);

  // সব link এক জায়গায় রাখলাম, যাতে desktop আর mobile-এ আলাদা করে লিখতে না হয়
  const links = [
    { href: "/", label: "Home" },
    { href: "/jobs", label: "Jobs" },
    { href: "/about", label: "About" },
    { href: "/contact", label: "Contact" },
  ];

  // লগইন করা যেকোনো role-এর জন্য: User, Recruiter, Moderator, Admin, Super Admin
  if (user) {
    links.push({ href: "/dashboard", label: "Dashboard" });
  }

  // role অনুযায়ী extra link
  if (user?.role === "candidate") {
    links.push({ href: "/applications", label: "My Applications" });
  }
  if (user?.role === "recruiter") {
    links.push({ href: "/recruiter", label: "Applicants" });
    links.push({ href: "/recruiter/new", label: "Post a Job" });
  }

  const handleLogout = async () => {
    await logout();
    setOpen(false); // menu বন্ধ করো
    window.location.href = "/login";
  };

  return (
    <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
       <i>
         <Link href="/" className="font-bold">
          Hire<span className="text-primary">Flow</span>
        </Link>

       </i>
        {/* Desktop menu: md এর নিচে hidden */}
        <nav className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <Button key={link.href} variant="ghost" asChild>
              <Link href={link.href}>{link.label}</Link>
            </Button>
          ))}
          <ThemeToggle />
          {user ? (
            <Button variant="outline" onClick={handleLogout}>
              Logout ({user.name})
            </Button>
          ) : (
            <Button asChild>
              <Link href="/login">Login</Link>
            </Button>
          )}
        </nav>

        {/* Mobile: theme toggle + hamburger button, md এর উপরে hidden */}
        <div className="flex items-center gap-1 md:hidden">
          <ThemeToggle />
          <Button
            variant="ghost"
            size="icon"
            aria-label="Toggle menu"
            onClick={() => setOpen(!open)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {/* Mobile menu: open হলে নিচে দেখাবে */}
      {open && (
        <nav className="flex flex-col gap-1 border-t px-4 py-3 md:hidden">
          {links.map((link) => (
            <Button
              key={link.href}
              variant="ghost"
              className="justify-start"
              asChild
              onClick={() => setOpen(false)} // link-এ click করলে menu বন্ধ
            >
              <Link href={link.href}>{link.label}</Link>
            </Button>
          ))}
          {user ? (
            <Button variant="outline" onClick={handleLogout}>
              Logout ({user.name})
            </Button>
          ) : (
            <Button asChild onClick={() => setOpen(false)}>
              <Link href="/login">Login</Link>
            </Button>
          )}
        </nav>
      )}
    </header>
  );
}