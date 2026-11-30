import type Stripe from "stripe";

// What a webhook event asks us to do:
// - sync: copy a subscription's current state from Stripe (new
//   subscriptions, renewals, cancellations, failed or retried payments);
// - fraud: a payment was flagged as likely fraud or disputed, so stop the
//   subscription it paid for before it's charged again.
export type EventAction =
  | { kind: "sync"; subscriptionId: string; userId?: string }
  | { kind: "fraud"; paymentIntentId: string; reason: string };

const idOf = (value: string | { id: string }) => (typeof value === "string" ? value : value.id);

export function actionFor(event: Stripe.Event): EventAction | undefined {
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object;
      if (session.mode !== "subscription" || !session.subscription) return;
      return { kind: "sync", subscriptionId: idOf(session.subscription), userId: session.client_reference_id ?? undefined };
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
    case "customer.subscription.paused":
    case "customer.subscription.resumed":
      return { kind: "sync", subscriptionId: event.data.object.id };
    case "invoice.paid":
    case "invoice.payment_failed": {
      const subscription = event.data.object.parent?.subscription_details?.subscription;
      if (!subscription) return;
      return { kind: "sync", subscriptionId: idOf(subscription) };
    }
    case "radar.early_fraud_warning.created": {
      const paymentIntent = event.data.object.payment_intent;
      if (!paymentIntent) return;
      return { kind: "fraud", paymentIntentId: idOf(paymentIntent), reason: "early fraud warning" };
    }
    case "charge.dispute.created": {
      const paymentIntent = event.data.object.payment_intent;
      if (!paymentIntent) return;
      return { kind: "fraud", paymentIntentId: idOf(paymentIntent), reason: "dispute" };
    }
  }
}
