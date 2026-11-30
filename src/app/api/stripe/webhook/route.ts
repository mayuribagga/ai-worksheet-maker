import type Stripe from "stripe";
import { stripe } from "@/lib/billing/stripe";
import { actionFor } from "@/lib/billing/events";
import { stopSubscriptionForPayment, syncSubscription } from "@/lib/billing/sync";

// Stripe calls this whenever a subscription changes: a new subscription,
// a renewal, a cancellation, a failed or retried payment. Each event updates
// the user's row in the subscriptions table, which is what decides whether
// they have Premium. When a payment is flagged as fraud or disputed, the
// subscription it paid for is cancelled so the card isn't charged again.
//
// In the Stripe dashboard (Developers → Webhooks), send these events here:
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

  // Check the signature, so only Stripe can change subscriptions.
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
    // A 500 tells Stripe to try again later, so no change is lost.
    console.error(`Handling ${event.type} (${event.id}) failed:`, error);
    return new Response("Couldn't record the change.", { status: 500 });
  }
  return Response.json({ received: true });
}
