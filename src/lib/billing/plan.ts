// Premium plan details and the rules for who has Premium. Kept free of
// Stripe and Supabase so the rules can be tested and used anywhere.

export const PREMIUM_PRICE = "$10";
export const PREMIUM_PRICE_LABEL = "$10/month";

// A user's subscription, as stored in the subscriptions table.
export type SubscriptionRow = {
  user_id: string;
  stripe_customer_id: string;
  stripe_subscription_id: string | null;
  status: string;
  price_id: string | null;
  current_period_end: string | null;
  cancel_at: string | null;
  updated_at?: string;
};

// Statuses that give Premium. past_due means a renewal payment failed and
// Stripe is retrying the card: members keep Premium while it retries, and
// lose it if Stripe gives up and cancels the subscription.
const premiumStatuses = new Set(["active", "trialing", "past_due"]);

export function isPremiumStatus(status: string): boolean {
  return premiumStatuses.has(status);
}

// The same rule as public.is_premium() in the database.
export function hasPremium(row: Pick<SubscriptionRow, "status" | "current_period_end"> | null, now = new Date()): boolean {
  if (!row || !isPremiumStatus(row.status)) return false;
  return row.current_period_end === null || new Date(row.current_period_end) > now;
}

export type Plan = {
  premium: boolean;
  // What to tell the user about their subscription.
  state: "free" | "active" | "cancelling" | "payment-failed" | "ended";
  // Next renewal, or the day Premium ends if they've cancelled.
  periodEnd: Date | null;
  // Whether they've ever subscribed, so there's a billing portal to open.
  hasBilling: boolean;
};

export function planFrom(row: SubscriptionRow | null, now = new Date()): Plan {
  const premium = hasPremium(row, now);
  const periodEnd = row?.cancel_at ? new Date(row.cancel_at) : row?.current_period_end ? new Date(row.current_period_end) : null;
  const hasBilling = Boolean(row?.stripe_customer_id);
  if (!row || row.status === "none" || row.status === "incomplete") {
    return { premium: false, state: "free", periodEnd: null, hasBilling };
  }
  if (premium && row.status === "past_due") return { premium, state: "payment-failed", periodEnd, hasBilling };
  if (premium && row.cancel_at) return { premium, state: "cancelling", periodEnd, hasBilling };
  if (premium) return { premium, state: "active", periodEnd, hasBilling };
  return { premium: false, state: "ended", periodEnd, hasBilling };
}

// "December 29, 2026"
export function formatDate(date: Date): string {
  return date.toLocaleDateString("en-CA", { year: "numeric", month: "long", day: "numeric", timeZone: "America/Toronto" });
}
