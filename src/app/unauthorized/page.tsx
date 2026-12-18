import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function UnauthorizedPage() {
  return (
    <main className="grid min-h-screen place-items-center px-6 text-center">
      <div><ShieldAlert className="mx-auto h-12 w-12 text-destructive" /><h1 className="mt-4 text-3xl font-bold">Unauthorized</h1><p className="mt-2 text-muted-foreground">Sign in with an account that has access to this workspace.</p><Button className="mt-6" asChild><Link href="/login">Go to sign in</Link></Button></div>
    </main>
  );
}
