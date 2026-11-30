// Creates the Premium product and its $10 CAD monthly price in your Stripe
// account (or sandbox), and prints the price ID to put in .env.local.
// Safe to run more than once: it reuses the price if it already exists.
//
//   node --env-file=.env.local scripts/stripe-setup.mjs

import Stripe from "stripe";

const key = process.env.STRIPE_SECRET_KEY;
if (!key) {
  console.error("Add STRIPE_SECRET_KEY to .env.local first (a sandbox or test key while developing).");
  process.exit(1);
}
if (key.startsWith("pk_")) {
  console.error(
    "STRIPE_SECRET_KEY is your publishable key (pk_…). Use the secret key instead: in the Stripe dashboard,\n" +
      "go to Developers → API keys, reveal the \"Secret key\" (sk_test_… in a sandbox or test mode) and paste it into .env.local.",
  );
  process.exit(1);
}
const stripe = new Stripe(key);
const lookupKey = "premium_monthly_cad";
// What Premium is, for sales tax: "AI as a Service, cloud-based, personal
// use". Stripe requires a tax code when Managed Payments is on (Stripe then
// works out and collects the right sales tax for each customer).
const taxCode = "txcd_10105001";

process.on("unhandledRejection", (error) => {
  console.error(`Stripe said: ${error?.message ?? error}`);
  process.exit(1);
});

const existing = await stripe.prices.list({ lookup_keys: [lookupKey], active: true, expand: ["data.product"] });
let price = existing.data[0];

if (price) {
  console.log(`Premium price already exists: ${price.product.name}, ${price.unit_amount / 100} ${price.currency.toUpperCase()} a ${price.recurring.interval}.`);
  const taxCodeId = typeof price.product.tax_code === "string" ? price.product.tax_code : price.product.tax_code?.id;
  if (taxCodeId !== taxCode) {
    await stripe.products.update(price.product.id, { tax_code: taxCode });
    console.log(`Set the product's tax code to ${taxCode} (AI as a Service, personal use).`);
  }
} else {
  const product = await stripe.products.create({
    name: "Premium",
    description: "Unlimited worksheets, tests and slideshow lessons on Mayuri Teaches.",
    tax_code: taxCode,
  });
  price = await stripe.prices.create({
    product: product.id,
    currency: "cad",
    unit_amount: 1000,
    recurring: { interval: "month" },
    lookup_key: lookupKey,
    nickname: "Premium monthly",
  });
  console.log("Created the Premium product with a $10.00 CAD monthly price.");
}

const mode = key.includes("_live_") ? "LIVE" : "test";
console.log(`\nAdd this line to .env.local (${mode} mode):\nSTRIPE_PRICE_ID=${price.id}`);
