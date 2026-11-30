import type Stripe from "stripe";
import { stripe } from "@/lib/billing/stripe";
import { actionFor } from "@/lib/billing/events";
import { stopSubscriptionForPayment, syncSubscription } from "@/lib/billing/sync";

// Keeps the subscriptions table in sync with Stripe, and cancels a subscription
// when its payment gets an early fraud warning or a dispute.
//
// Events to enable in the dashboard (Developers → Webhooks):
// checkout.session.completed, customer.subscription.created,
// customer.subscription.updated, customer.subscription.deleted,
// customer.subscription.paused, customer.subscription.resumed,
// invoice.paid, invoice.payment_failed, radar.early_fraud_warning.created
// and charge.dispute.created.
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    console.error("STRIPE_WEBHOOK_SECRET is missing from the environment.");
    return new Response("Webhook not set up.", { status: 500 });
  }

  const signature = request.headers.get("stripe-signature");
  const body = await request.text();
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(body, signature ?? "", secret);
  } catch (error) {
    console.warn("Rejected a webhook with a bad signature:", error instanceof Error ? error.message : error);
    return new Response("Bad signature.", { status: 400 });
  }

  try {
    const action = actionFor(event);
    if (action?.kind === "sync") await syncSubscription(action.subscriptionId, action.userId);
    if (action?.kind === "fraud") await stopSubscriptionForPayment(action.paymentIntentId, action.reason);
  } catch (error) {
    // Return 500 so Stripe retries.
    console.error(`Handling ${event.type} (${event.id}) failed:`, error);
    return new Response("Couldn't record the change.", { status: 500 });
  }
  return Response.json({ received: true });
}
