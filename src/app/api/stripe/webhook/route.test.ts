import Stripe from "stripe";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { actionFor } from "@/lib/billing/events";

const sync = vi.hoisted(() => vi.fn());
const stop = vi.hoisted(() => vi.fn());
vi.mock("@/lib/billing/sync", () => ({ syncSubscription: sync, stopSubscriptionForPayment: stop }));

process.env.STRIPE_SECRET_KEY = "sk_test_123";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_test";
const { POST } = await import("./route");

function signed(event: object, secret = "whsec_test") {
  const payload = JSON.stringify(event);
  const header = new Stripe("sk_test_123").webhooks.generateTestHeaderString({ payload, secret });
  return new Request("http://localhost/api/stripe/webhook", {
    method: "POST",
    body: payload,
    headers: { "stripe-signature": header },
  });
}

const subscriptionEvent = (type: string, status = "active") => ({
  id: "evt_1",
  type,
  data: { object: { id: "sub_1", object: "subscription", status } },
});

describe("Stripe webhook", () => {
  beforeEach(() => {
    sync.mockReset();
    stop.mockReset();
  });

  it("rejects requests that aren't signed by Stripe", async () => {
    const response = await POST(signed(subscriptionEvent("customer.subscription.updated"), "whsec_wrong"));
    expect(response.status).toBe(400);
    expect(sync).not.toHaveBeenCalled();
  });

  it("records renewals, cancellations and payment problems", async () => {
    for (const type of ["customer.subscription.updated", "customer.subscription.deleted"]) {
      expect((await POST(signed(subscriptionEvent(type)))).status).toBe(200);
    }
    const failed = {
      id: "evt_2",
      type: "invoice.payment_failed",
      data: { object: { id: "in_1", parent: { subscription_details: { subscription: "sub_1" } } } },
    };
    expect((await POST(signed(failed))).status).toBe(200);
    expect(sync).toHaveBeenCalledTimes(3);
    expect(sync).toHaveBeenCalledWith("sub_1", undefined);
  });

  it("links a new subscription to the user who checked out", async () => {
    const completed = {
      id: "evt_3",
      type: "checkout.session.completed",
      data: { object: { id: "cs_1", mode: "subscription", subscription: "sub_9", client_reference_id: "user-1" } },
    };
    await POST(signed(completed));
    expect(sync).toHaveBeenCalledWith("sub_9", "user-1");
  });

  it("asks Stripe to retry when the change can't be recorded", async () => {
    sync.mockRejectedValueOnce(new Error("database down"));
    const response = await POST(signed(subscriptionEvent("customer.subscription.updated")));
    expect(response.status).toBe(500);
  });

  it("stops the subscription when a payment is flagged as fraud or disputed", async () => {
    const warning = { id: "evt_4", type: "radar.early_fraud_warning.created", data: { object: { id: "issfr_1", charge: "ch_1", payment_intent: "pi_1" } } };
    const dispute = { id: "evt_5", type: "charge.dispute.created", data: { object: { id: "dp_1", charge: "ch_2", payment_intent: "pi_2" } } };
    expect((await POST(signed(warning))).status).toBe(200);
    expect((await POST(signed(dispute))).status).toBe(200);
    expect(stop).toHaveBeenCalledWith("pi_1", "early fraud warning");
    expect(stop).toHaveBeenCalledWith("pi_2", "dispute");
    expect(sync).not.toHaveBeenCalled();
  });

  it("ignores events it doesn't need", () => {
    expect(actionFor({ type: "customer.created", data: { object: {} } } as unknown as Stripe.Event)).toBeUndefined();
    expect(actionFor({ type: "checkout.session.completed", data: { object: { mode: "payment" } } } as unknown as Stripe.Event)).toBeUndefined();
  });
});
