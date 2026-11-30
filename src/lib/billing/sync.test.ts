import type Stripe from "stripe";
import { describe, expect, it } from "vitest";
import { rowFromSubscription, shouldReplace } from "./sync";

const periodEnd = Date.UTC(2026, 11, 29) / 1000;

function subscription(patch: Partial<Stripe.Subscription> = {}): Stripe.Subscription {
  return {
    id: "sub_1",
    customer: "cus_1",
    status: "active",
    cancel_at: null,
    cancel_at_period_end: false,
    metadata: { user_id: "u1" },
    items: { data: [{ current_period_end: periodEnd, price: { id: "price_1" } }] },
    ...patch,
  } as unknown as Stripe.Subscription;
}

describe("rowFromSubscription", () => {
  it("copies the status, price and renewal date from Stripe", () => {
    expect(rowFromSubscription(subscription(), "u1")).toMatchObject({
      user_id: "u1",
      stripe_customer_id: "cus_1",
      stripe_subscription_id: "sub_1",
      status: "active",
      price_id: "price_1",
      current_period_end: "2026-12-29T00:00:00.000Z",
      cancel_at: null,
    });
  });

  it("records when a cancelled subscription will end", () => {
    expect(rowFromSubscription(subscription({ cancel_at_period_end: true }), "u1").cancel_at).toBe("2026-12-29T00:00:00.000Z");
    expect(rowFromSubscription(subscription({ cancel_at: periodEnd - 86400 }), "u1").cancel_at).toBe("2026-12-28T00:00:00.000Z");
    expect(rowFromSubscription(subscription({ status: "canceled", cancel_at: periodEnd }), "u1").cancel_at).toBeNull();
  });

  it("records failed payments and cancellations as Stripe reports them", () => {
    expect(rowFromSubscription(subscription({ status: "past_due" }), "u1").status).toBe("past_due");
    expect(rowFromSubscription(subscription({ status: "canceled" }), "u1").status).toBe("canceled");
  });
});

describe("shouldReplace", () => {
  it("always updates the same subscription, or a first one", () => {
    expect(shouldReplace(null, subscription())).toBe(true);
    expect(shouldReplace({ stripe_subscription_id: null, status: "none" }, subscription())).toBe(true);
    expect(shouldReplace({ stripe_subscription_id: "sub_1", status: "active" }, subscription({ status: "canceled" }))).toBe(true);
  });

  it("doesn't let an old subscription ending undo a newer active one", () => {
    const old = subscription({ id: "sub_old", status: "canceled" });
    expect(shouldReplace({ stripe_subscription_id: "sub_new", status: "active" }, old)).toBe(false);
    expect(shouldReplace({ stripe_subscription_id: "sub_old", status: "canceled" }, subscription({ id: "sub_new" }))).toBe(true);
  });
});
