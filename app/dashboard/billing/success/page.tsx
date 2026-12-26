"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, CreditCard, LayoutDashboard } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function BillingSuccessPage() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");

  return (
    <div className="mx-auto max-w-xl py-10">
      <Card className="border-green-500/30 text-center">
        <CardHeader className="items-center space-y-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-green-500/10 text-green-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <CardTitle className="text-2xl">Payment Successful!</CardTitle>
          <CardDescription className="text-base">
            Your subscription has been activated. Your plan limits and invoice history are now
            updated.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {sessionId && (
            <div className="rounded-lg border bg-muted/40 p-3 text-left text-xs">
              <p className="font-medium text-muted-foreground">Checkout Session ID</p>
              <p className="mt-1 break-all font-mono">{sessionId}</p>
            </div>
          )}

          <div className="flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild>
              <Link href="/dashboard/billing">
                <CreditCard className="mr-2 h-4 w-4" />
                View Billing & Invoices
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/recruiter">
                <LayoutDashboard className="mr-2 h-4 w-4" />
                Go to Workspace
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}