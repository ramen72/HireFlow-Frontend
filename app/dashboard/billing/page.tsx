"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Check,
  CreditCard,
  Download,
  ExternalLink,
  Loader2,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Empty,
  ErrorState,
  Loading,
  PageHeader,
  Pill,
  TableWrap,
  td,
  th,
} from "@/components/dashboard/ui";
import { getOrganizationId } from "@/lib/http";
import {
  createCheckoutSession,
  createPortalSession,
  getErrorMessage,
  getPlans,
  getSubscription,
  type Plan,
  type Subscription,
} from "@/lib/payments";

const STATUS_LABEL: Record<string, string> = {
  ACTIVE: "active",
  PAST_DUE: "Pending",
  CANCELED: "Cancelled",
  TRIALING: "active",
  PAID: "Approved",
  OPEN: "Pending",
  VOID: "Cancelled",
  UNCOLLECTIBLE: "Rejected",
};

function formatDate(iso: string | null | undefined) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatPrice(amount: string | number, currency = "USD") {
  const num = Number(amount);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);
}

export default function BillingPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const plansData = await getPlans();
      setPlans(plansData);

      const orgId = getOrganizationId();
      if (!orgId) {
        setSubscription(null);
        return;
      }

      const subData = await getSubscription();
      setSubscription(subData);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleSubscribe(planCode: string) {
    if (!getOrganizationId()) {
      setError("Please select or create an organization first.");
      return;
    }

    setBusyAction(`plan-${planCode}`);
    setError(null);
    try {
      const { url } = await createCheckoutSession(planCode);
      window.location.href = url;
    } catch (err) {
      setError(getErrorMessage(err));
      setBusyAction(null);
    }
  }

  async function handleManageBilling() {
    if (!getOrganizationId()) {
      setError("Please select or create an organization first.");
      return;
    }

    setBusyAction("portal");
    setError(null);
    try {
      const { url } = await createPortalSession();
      window.location.href = url;
    } catch (err) {
      setError(getErrorMessage(err));
      setBusyAction(null);
    }
  }

  if (loading) return <Loading text="Loading billing & subscription..." />;

  const hasOrg = Boolean(getOrganizationId());

  return (
    <div className="space-y-8">
      <PageHeader
        title="Billing & Subscription"
        desc="Manage your organization plan, payment method, and invoice history."
      >
        {subscription?.providerCustomerId && (
          <Button
            onClick={handleManageBilling}
            disabled={busyAction !== null}
            variant="outline"
          >
            {busyAction === "portal" ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <CreditCard className="mr-2 h-4 w-4" />
            )}
            Manage Billing
          </Button>
        )}
      </PageHeader>

      {error && <ErrorState message={error} onRetry={loadData} />}

      {!hasOrg && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-700 dark:text-amber-300">
          No organization selected. Please select or create an organization from
          the recruiter workspace to view your subscription and subscribe to a
          plan.
        </div>
      )}

      {/* Current Subscription Summary */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4">
          <div>
            <CardTitle className="text-lg">
              Current Plan:{" "}
              {subscription?.plan?.name ?? "Free / No Active Plan"}
            </CardTitle>
            <CardDescription>
              {subscription
                ? `Current billing period: ${formatDate(subscription.currentPeriodStart)} – ${formatDate(subscription.currentPeriodEnd)}`
                : "Subscribe to a plan below to unlock more active jobs and team members."}
            </CardDescription>
          </div>
          {subscription && (
            <Pill
              text={STATUS_LABEL[subscription.status] ?? subscription.status}
            />
          )}
        </CardHeader>
        {subscription?.status === "PAST_DUE" && (
          <CardContent className="pt-0">
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-300">
              Your latest payment failed. Please update your payment method in{" "}
              <button
                type="button"
                onClick={handleManageBilling}
                className="font-semibold underline underline-offset-2"
              >
                Manage Billing
              </button>{" "}
              to keep your subscription active.
            </div>
          </CardContent>
        )}
      </Card>

      {/* Plans Grid */}
      <div>
        <h2 className="mb-4 text-lg font-semibold">Available Plans</h2>
        <div className="grid gap-5 md:grid-cols-3">
          {plans.map((plan) => {
            const isCurrent =
              subscription?.plan?.code === plan.code &&
              subscription?.status === "ACTIVE";
            const isFree = Number(plan.price) === 0;

            return (
              <Card
                key={plan.id}
                className={`flex flex-col ${isCurrent ? "border-primary ring-1 ring-primary" : ""}`}
              >
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle>{plan.name}</CardTitle>
                    {isCurrent && <Pill text="active" />}
                  </div>
                  <CardDescription>{plan.description}</CardDescription>
                  <p className="pt-2 text-3xl font-bold">
                    {formatPrice(plan.price, plan.currency)}
                    <span className="text-sm font-normal text-muted-foreground">
                      /{plan.interval.toLowerCase()}
                    </span>
                  </p>
                </CardHeader>
                <CardContent className="flex-1">
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-center gap-2">
                        <Check className="h-4 w-4 shrink-0 text-green-600" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
                <div className="p-6 pt-0">
                  {isCurrent ? (
                    <Button className="w-full" variant="outline" disabled>
                      Current Plan
                    </Button>
                  ) : isFree ? (
                    <Button className="w-full" variant="secondary" disabled>
                      Included Free
                    </Button>
                  ) : (
                    <Button
                      className="w-full"
                      onClick={() => handleSubscribe(plan.code)}
                      disabled={busyAction !== null || !hasOrg}
                    >
                      {busyAction === `plan-${plan.code}` && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      Subscribe to {plan.name}
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Invoice History */}
      <div>
        <h2 className="mb-4 text-lg font-semibold">Invoice History</h2>
        {!subscription?.invoices?.length ? (
          <Empty text="No invoices found yet. Invoices will appear here after your first payment." />
        ) : (
          <TableWrap>
            <thead>
              <tr className="border-b">
                <th className={th}>Invoice</th>
                <th className={th}>Date</th>
                <th className={th}>Amount</th>
                <th className={th}>Status</th>
                <th className={th}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {subscription.invoices.map((inv) => (
                <tr key={inv.id} className="border-b last:border-0">
                  <td className={`${td} font-medium`}>{inv.invoiceNumber}</td>
                  <td className={`${td} text-muted-foreground`}>
                    {formatDate(inv.paidAt ?? inv.dueDate)}
                  </td>
                  <td className={td}>
                    {formatPrice(inv.amount, inv.currency)}
                  </td>
                  <td className={td}>
                    <Pill text={STATUS_LABEL[inv.status] ?? inv.status} />
                  </td>
                  <td className={td}>
                    <div className="flex items-center gap-2">
                      {inv.metadata?.hostedInvoiceUrl && (
                        <Button size="sm" variant="ghost" asChild>
                          <a
                            href={inv.metadata.hostedInvoiceUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <ExternalLink className="mr-1.5 h-3.5 w-3.5" /> View
                          </a>
                        </Button>
                      )}
                      {inv.metadata?.invoicePdf && (
                        <Button size="sm" variant="ghost" asChild>
                          <a
                            href={inv.metadata.invoicePdf}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <Download className="mr-1.5 h-3.5 w-3.5" /> PDF
                          </a>
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </div>
    </div>
  );
}
