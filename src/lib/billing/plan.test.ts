import { describe, expect, it } from "vitest";
import { hasPremium, planFrom, type SubscriptionRow } from "./plan";

const now = new Date("2026-11-29T12:00:00Z");
const nextMonth = "2026-12-29T12:00:00Z";
const lastMonth = "2026-10-29T12:00:00Z";

function row(patch: Partial<SubscriptionRow>): SubscriptionRow {
  return {
    user_id: "u1",
    stripe_customer_id: "cus_1",
    stripe_subscription_id: "sub_1",
    status: "active",
    price_id: "price_1",
    current_period_end: nextMonth,
    cancel_at: null,
    ...patch,
  };
}

describe("hasPremium", () => {
  it("gives Premium to active and trialing subscriptions until the period ends", () => {
    expect(hasPremium(row({}), now)).toBe(true);
    expect(hasPremium(row({ status: "trialing" }), now)).toBe(true);
    expect(hasPremium(row({ current_period_end: lastMonth }), now)).toBe(false);
  });

  it("keeps Premium while a failed payment is retried", () => {
    expect(hasPremium(row({ status: "past_due" }), now)).toBe(true);
  });

  it("removes Premium once a subscription is cancelled, unpaid or never finished", () => {
    for (const status of ["canceled", "unpaid", "incomplete", "incomplete_expired", "paused", "none"]) {
      expect(hasPremium(row({ status }), now)).toBe(false);
    }
    expect(hasPremium(null, now)).toBe(false);
  });
});

describe("planFrom", () => {
  it("describes each state for the account page", () => {
    expect(planFrom(null, now)).toMatchObject({ premium: false, state: "free", hasBilling: false });
    expect(planFrom(row({ status: "none" }), now)).toMatchObject({ premium: false, state: "free", hasBilling: true });
    expect(planFrom(row({}), now)).toMatchObject({ premium: true, state: "active", periodEnd: new Date(nextMonth) });
    expect(planFrom(row({ status: "past_due" }), now)).toMatchObject({ premium: true, state: "payment-failed" });
    expect(planFrom(row({ status: "canceled", current_period_end: lastMonth }), now)).toMatchObject({ premium: false, state: "ended" });
  });

  it("shows when a cancelled subscription ends", () => {
    const plan = planFrom(row({ cancel_at: nextMonth }), now);
    expect(plan).toMatchObject({ premium: true, state: "cancelling" });
    expect(plan.periodEnd).toEqual(new Date(nextMonth));
  });
});
