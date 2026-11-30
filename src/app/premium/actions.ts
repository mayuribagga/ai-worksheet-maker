"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { currentPlan } from "@/lib/billing/plan-server";
import { billingConfigured, premiumPriceId, stripe } from "@/lib/billing/stripe";
import { customerFor } from "@/lib/billing/sync";

// The site's address, for the links Stripe sends people back to.
async function siteOrigin(): Promise<string> {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const protocol = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${protocol}://${host}`;
}

// The label for this checkout flow in the Stripe dashboard, with the random
// suffix Stripe asks for.
const integrationId = "premium-monthly-qwhtkzpa";

// Sends the user to Stripe's secure checkout page to subscribe to Premium.
// Stripe takes the payment; the webhook then records the subscription.
export async function startCheckout(): Promise<void> {
  const plan = await currentPlan();
  if (!plan) {
    redirect(`/login?${new URLSearchParams({ message: "Sign in or create an account to get Premium.", next: "/premium" })}`);
  }
  if (plan.premium) redirect("/account");
  if (!billingConfigured()) redirect("/premium?checkout=unavailable");

  let url: string | null = null;
  try {
    const origin = await siteOrigin();
    const customer = await customerFor(plan.userId, plan.email);
    const session = await stripe().checkout.sessions.create({
      mode: "subscription",
      customer,
      client_reference_id: plan.userId,
      line_items: [{ price: premiumPriceId(), quantity: 1 }],
      // Saved on the subscription, so every renewal and cancellation can be
      // matched to the right account.
      subscription_data: { metadata: { user_id: plan.userId } },
      allow_promotion_codes: true,
      // Labels these sessions in the Stripe dashboard, to compare checkout flows.
      integration_identifier: integrationId,
      success_url: `${origin}/account?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/premium?checkout=cancelled`,
    });
    url = session.url;
  } catch (error) {
    console.error("Starting checkout failed:", error);
  }
  redirect(url ?? "/premium?checkout=error");
}

// Sends a subscriber to Stripe's billing portal, where they can update their
// card, see receipts, or cancel. Cancelling keeps Premium until the end of
// the month they've paid for.
export async function openBillingPortal(): Promise<void> {
  const plan = await currentPlan();
  if (!plan) redirect("/login?next=/account");
  if (!billingConfigured() || !plan.hasBilling) redirect("/account?billing=unavailable");

  let url: string | null = null;
  try {
    const customer = await customerFor(plan.userId, plan.email);
    const session = await stripe().billingPortal.sessions.create({
      customer,
      return_url: `${await siteOrigin()}/account`,
    });
    url = session.url;
  } catch (error) {
    console.error("Opening the billing portal failed:", error);
  }
  redirect(url ?? "/account?billing=error");
}
