import Stripe from "stripe";

// The Stripe client, for server code only. Payments, renewals, cancellations
// and failed-payment retries all happen in Stripe; the site sends people to
// Stripe's checkout and billing pages and keeps a copy of each
// subscription's status (see sync.ts).
let client: Stripe | undefined;

export function stripe(): Stripe {
  if (!client) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error("STRIPE_SECRET_KEY is missing from the environment.");
    if (key.startsWith("pk_")) throw new Error("STRIPE_SECRET_KEY is a publishable key (pk_…); use the secret key (sk_…) or a restricted key (rk_…).");
    client = new Stripe(key, { appInfo: { name: "Mayuri Teaches" } });
  }
  return client;
}

// The $10/month Premium price, set up once in the Stripe dashboard.
export function premiumPriceId(): string {
  const price = process.env.STRIPE_PRICE_ID;
  if (!price) throw new Error("STRIPE_PRICE_ID is missing from the environment.");
  return price;
}

// Whether payments are set up, so pages can explain instead of failing.
export function billingConfigured(): boolean {
  const missing = ["STRIPE_SECRET_KEY", "STRIPE_PRICE_ID", "SUPABASE_SECRET_KEY"].filter((name) => !process.env[name]);
  if (missing.length) {
    // Visitors see "Subscriptions aren't available yet"; this tells the owner why.
    console.warn(`Premium checkout is off: ${missing.join(", ")} missing from the environment (.env.local).`);
  }
  return missing.length === 0;
}
