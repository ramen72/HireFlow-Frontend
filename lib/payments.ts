import { api, getErrorMessage } from "./http";

export type Plan = {
  id: string;
  code: string;
  name: string;
  description: string;
  price: string;
  currency: string;
  interval: string;
  maxActiveJobs: number;
  maxMembers: number;
  features: string[];
  stripePriceId: string | null;
  isActive: boolean;
};

export type Invoice = {
  id: string;
  invoiceNumber: string;
  amount: string;
  currency: string;
  status: "PAID" | "OPEN" | "VOID" | "UNCOLLECTIBLE";
  dueDate: string;
  paidAt: string | null;
  transactionId: string | null;
  metadata?: {
    hostedInvoiceUrl?: string | null;
    invoicePdf?: string | null;
  } | null;
  createdAt: string;
};

export type Subscription = {
  id: string;
  organizationId: string;
  planId: string;
  status: "ACTIVE" | "PAST_DUE" | "CANCELED" | "TRIALING";
  provider: string;
  providerCustomerId: string | null;
  providerSubId: string | null;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  canceledAt: string | null;
  plan: Plan;
  invoices: Invoice[];
};

export async function getPlans(): Promise<Plan[]> {
  return await api.get<Plan[]>("/payments/plans");
}

export async function getSubscription(): Promise<Subscription | null> {
  return await api.get<Subscription | null>("/payments/subscription");
}

export async function createCheckoutSession(planCode: string): Promise<{ url: string }> {
  return await api.post<{ url: string }>("/payments/checkout", { planCode });
}

export async function createPortalSession(): Promise<{ url: string }> {
  return await api.post<{ url: string }>("/payments/portal", {});
}

export { getErrorMessage };