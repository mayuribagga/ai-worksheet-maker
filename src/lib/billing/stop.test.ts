import { beforeEach, describe, expect, it, vi } from "vitest";

// A fake Stripe and database, to check what happens after a fraud warning.
const stripe = vi.hoisted(() => ({
  invoicePayments: { list: vi.fn() },
  subscriptions: { retrieve: vi.fn(), cancel: vi.fn() },
}));
const saved = vi.hoisted(() => ({ rows: [] as Record<string, unknown>[] }));
vi.mock("./stripe", () => ({ stripe: () => stripe }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: () => ({
      select: () => ({
        eq: (column: string, value: string) => ({
          maybeSingle: async () => ({ data: saved.rows.find((r) => r[column] === value) ?? null, error: null }),
        }),
      }),
      upsert: async (row: Record<string, unknown>) => {
        saved.rows = [row];
        return { error: null };
      },
    }),
  }),
}));

const { stopSubscriptionForPayment } = await import("./sync");

const subscription = (status: string) => ({
  id: "sub_1",
  customer: "cus_1",
  status,
  cancel_at: null,
  cancel_at_period_end: false,
  metadata: {},
  items: { data: [{ current_period_end: 1798000000, price: { id: "price_1" } }] },
});

describe("stopSubscriptionForPayment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    saved.rows = [{ user_id: "u1", stripe_customer_id: "cus_1", stripe_subscription_id: "sub_1", status: "active" }];
  });

  it("cancels the subscription a flagged payment paid for, and ends Premium", async () => {
    stripe.invoicePayments.list.mockResolvedValue({
      data: [{ invoice: { id: "in_1", parent: { subscription_details: { subscription: "sub_1" } } } }],
    });
    stripe.subscriptions.retrieve.mockResolvedValueOnce(subscription("active")).mockResolvedValueOnce(subscription("canceled"));
    await stopSubscriptionForPayment("pi_1", "dispute");
    expect(stripe.invoicePayments.list).toHaveBeenCalledWith(
      expect.objectContaining({ payment: { type: "payment_intent", payment_intent: "pi_1" } }),
    );
    expect(stripe.subscriptions.cancel).toHaveBeenCalledWith("sub_1", expect.anything());
    expect(saved.rows[0]).toMatchObject({ user_id: "u1", status: "canceled" });
  });

  it("does nothing for payments that aren't for a subscription", async () => {
    stripe.invoicePayments.list.mockResolvedValue({ data: [] });
    await stopSubscriptionForPayment("pi_2", "early fraud warning");
    expect(stripe.subscriptions.cancel).not.toHaveBeenCalled();
  });

  it("doesn't cancel twice", async () => {
    stripe.invoicePayments.list.mockResolvedValue({
      data: [{ invoice: { id: "in_1", parent: { subscription_details: { subscription: "sub_1" } } } }],
    });
    stripe.subscriptions.retrieve.mockResolvedValue(subscription("canceled"));
    await stopSubscriptionForPayment("pi_1", "dispute");
    expect(stripe.subscriptions.cancel).not.toHaveBeenCalled();
  });
});
