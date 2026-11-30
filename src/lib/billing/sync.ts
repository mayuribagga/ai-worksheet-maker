import type Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { isPremiumStatus, type SubscriptionRow } from "./plan";
import { stripe } from "./stripe";

// Copies a subscription from Stripe into the subscriptions table.
//
// Webhook events can arrive late, twice or out of order, so this always
// fetches the subscription's current state from Stripe rather than trusting
// the event, and the result is the same however many times it runs.

export function rowFromSubscription(subscription: Stripe.Subscription, userId: string, now = new Date()): SubscriptionRow {
  // The billing period is on the subscription's item (one item: Premium).
  const item = subscription.items.data[0];
  const customer = typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id;
  const periodEnd = item?.current_period_end ?? null;
  const cancelAt = subscription.cancel_at ?? (subscription.cancel_at_period_end ? periodEnd : null);
  return {
    user_id: userId,
    stripe_customer_id: customer,
    stripe_subscription_id: subscription.id,
    status: subscription.status,
    price_id: item?.price.id ?? null,
    current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
    cancel_at: cancelAt && subscription.status !== "canceled" ? new Date(cancelAt * 1000).toISOString() : null,
    updated_at: now.toISOString(),
  };
}

// Whether an incoming subscription should replace the stored one. A
// different, older subscription finishing (for example, a cancelled one
// whose last event arrives late) must not undo a newer active one.
export function shouldReplace(stored: Pick<SubscriptionRow, "stripe_subscription_id" | "status"> | null, incoming: Stripe.Subscription): boolean {
  if (!stored?.stripe_subscription_id || stored.stripe_subscription_id === incoming.id) return true;
  return isPremiumStatus(incoming.status) || !isPremiumStatus(stored.status);
}

export async function syncSubscription(subscriptionId: string, userIdHint?: string): Promise<SubscriptionRow | null> {
  const subscription = await stripe().subscriptions.retrieve(subscriptionId);
  const admin = createAdminClient();
  const customerId = typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id;

  // Find whose subscription it is through its Stripe customer, which is
  // linked to the user before checkout starts. The user id from checkout,
  // or saved on the subscription, is only a fallback.
  const { data: byCustomer, error: lookupError } = await admin
    .from("subscriptions")
    .select("user_id")
    .eq("stripe_customer_id", customerId)
    .maybeSingle();
  if (lookupError) throw lookupError;
  const userId = byCustomer?.user_id ?? userIdHint ?? (subscription.metadata?.user_id || undefined);
  if (!userId) {
    console.warn(`Subscription ${subscription.id} doesn't belong to a known user; ignoring it.`);
    return null;
  }

  const { data: stored, error: storedError } = await admin
    .from("subscriptions")
    .select("stripe_subscription_id, status")
    .eq("user_id", userId)
    .maybeSingle();
  if (storedError) throw storedError;
  if (!shouldReplace(stored, subscription)) return null;

  const row = rowFromSubscription(subscription, userId);
  const { error } = await admin.from("subscriptions").upsert(row, { onConflict: "user_id" });
  if (error) throw error;
  return row;
}

// The Stripe customer for a user, created the first time they check out.
// It's saved straight away so every later payment links back to them.
export async function customerFor(userId: string, email: string | undefined): Promise<string> {
  const admin = createAdminClient();
  const { data, error } = await admin.from("subscriptions").select("stripe_customer_id").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  if (data?.stripe_customer_id) return data.stripe_customer_id;

  const customer = await stripe().customers.create(
    { email, metadata: { user_id: userId } },
    // Two clicks at once still make only one customer.
    { idempotencyKey: `customer-${userId}` },
  );
  const { error: insertError } = await admin
    .from("subscriptions")
    .upsert({ user_id: userId, stripe_customer_id: customer.id, status: "none" }, { onConflict: "user_id", ignoreDuplicates: true });
  if (insertError) throw insertError;

  // If another request saved a customer first, use that one.
  const { data: saved } = await admin.from("subscriptions").select("stripe_customer_id").eq("user_id", userId).single();
  return saved?.stripe_customer_id ?? customer.id;
}

// A payment was flagged as likely fraud (an early fraud warning) or
// disputed. Cancels the subscription it paid for straight away, so the card
// isn't charged again and Premium ends, then records the change. Refunding
// the payment is left to the owner, in the Stripe dashboard.
export async function stopSubscriptionForPayment(paymentIntentId: string, reason: string): Promise<void> {
  // Follow Stripe's links: payment → invoice → subscription.
  const payments = await stripe().invoicePayments.list({
    payment: { type: "payment_intent", payment_intent: paymentIntentId },
    expand: ["data.invoice"],
    limit: 1,
  });
  const invoice = payments.data[0]?.invoice;
  const subscription = invoice && typeof invoice !== "string" && !invoice.deleted ? invoice.parent?.subscription_details?.subscription : undefined;
  if (!subscription) return; // Not a subscription payment.

  const id = typeof subscription === "string" ? subscription : subscription.id;
  const current = await stripe().subscriptions.retrieve(id);
  if (current.status !== "canceled") {
    await stripe().subscriptions.cancel(id, { cancellation_details: { comment: `Cancelled automatically after a ${reason}.` } });
    console.warn(`Cancelled subscription ${id} after a ${reason} on ${paymentIntentId}.`);
  }
  await syncSubscription(id);
}
