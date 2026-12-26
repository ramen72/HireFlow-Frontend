"use client";

import Link from "next/link";
import { ArrowLeft, XCircle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function BillingCancelPage() {
  return (
    <div className="mx-auto max-w-xl py-10">
      <Card className="border-amber-500/30 text-center">
        <CardHeader className="items-center space-y-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-500/10 text-amber-600">
            <XCircle className="h-8 w-8" />
          </div>
          <CardTitle className="text-2xl">Payment Canceled</CardTitle>
          <CardDescription className="text-base">
            Your checkout session was canceled and you have not been charged. You can choose a plan
            and try again whenever you&apos;re ready.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link href="/dashboard/billing">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Billing Plans
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}