import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { communityPoints, LibraryWindow } from "@/components/CommunityShowcase";
import { CheckIcon } from "@/components/Icons";
import { Sparkle } from "@/components/Sparkle";
import { SubmitButton } from "@/components/SubmitButton";
import { formatDate, PREMIUM_PRICE, type Plan } from "@/lib/billing/plan";
import { currentPlan, generationsLeft } from "@/lib/billing/plan-server";
import { billingConfigured, stripe } from "@/lib/billing/stripe";
import { syncSubscription } from "@/lib/billing/sync";
import { DAILY_LIMIT } from "@/lib/limits";
import { openBillingPortal, startCheckout } from "../premium/actions";

export const metadata: Metadata = { title: "Plan and billing" };

export default function AccountPage({ searchParams }: PageProps<"/account">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-5 py-10 sm:px-6">
      <div className="flex flex-col gap-2">
        <h1 className="page-title">Plan and billing</h1>
        <p className="text-muted">Your plan, today&apos;s usage, and your Premium subscription.</p>
      </div>
      <Suspense
        fallback={
          <div role="status" className="card skeleton h-56">
            <span className="sr-only">Loading your plan</span>
          </div>
        }
      >
        <AccountDetails searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function AccountDetails({ searchParams }: { searchParams: PageProps<"/account">["searchParams"] }) {
  const params = await searchParams;
  let plan = await currentPlan();
  if (!plan) return null; // proxy.ts redirects signed-out users

  // Back from Checkout: sync now instead of waiting for the webhook.
  const sessionId = typeof params.session_id === "string" ? params.session_id : undefined;
  if (params.checkout === "success" && sessionId && !plan.premium && billingConfigured()) {
    try {
      const session = await stripe().checkout.sessions.retrieve(sessionId);
      const subscription = typeof session.subscription === "string" ? session.subscription : session.subscription?.id;
      if (session.client_reference_id === plan.userId && subscription) {
        await syncSubscription(subscription, plan.userId);
        plan = (await currentPlan()) ?? plan;
      }
    } catch (error) {
      console.error("Recording the new subscription failed (the webhook will retry):", error);
    }
  }
  const remaining = await generationsLeft();

  return (
    <div className="flex flex-col gap-6">
      {params.checkout === "success" && plan.premium && (
        <p role="status" className="alert alert-success">
          Welcome to Premium! You can now make unlimited worksheets and lessons.
        </p>
      )}
      {params.checkout === "success" && !plan.premium && (
        <p role="status" className="alert alert-warning">
          Thanks! Your payment is being confirmed. This page will show Premium within a minute; refresh to check.
        </p>
      )}
      {(params.billing === "error" || params.billing === "unavailable") && (
        <p role="alert" className="alert alert-error">
          Billing couldn&apos;t be opened. Please try again in a moment.
        </p>
      )}

      <PlanCard plan={plan} />

      <section aria-labelledby="usage-heading" className="card flex flex-col gap-3 p-6">
        <h2 id="usage-heading" className="font-display text-xl font-bold text-ink">
          Today
        </h2>
        {plan.premium || remaining === null ? (
          <p className="text-muted">No daily limit: make as many worksheets and lessons as you need.</p>
        ) : remaining === undefined ? (
          <p className="text-muted">Today&apos;s usage isn&apos;t available right now.</p>
        ) : (
          <>
            <p className="text-muted">
              {remaining} of {DAILY_LIMIT} free resources left today. The count resets at midnight (Toronto time).
            </p>
            <div aria-hidden className="flex gap-1.5">
              {Array.from({ length: DAILY_LIMIT }, (_, i) => (
                <span key={i} className={`h-2.5 w-2.5 rounded-full ${i < remaining ? "bg-violet" : "bg-line"}`} />
              ))}
            </div>
          </>
        )}
      </section>

      <section aria-labelledby="account-heading" className="card flex flex-col gap-1 p-6">
        <h2 id="account-heading" className="font-display text-xl font-bold text-ink">
          Account
        </h2>
        <p className="text-muted">Signed in as {plan.email}</p>
      </section>
    </div>
  );
}

function PlanCard({ plan }: { plan: Plan }) {
  const date = plan.periodEnd ? formatDate(plan.periodEnd) : null;

  if (!plan.premium) {
    return (
      <section aria-labelledby="plan-heading" className="card flex flex-col gap-4 p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="plan-heading" className="font-display text-2xl font-bold text-ink">
            Free plan
          </h2>
          <span className="text-sm text-muted">{DAILY_LIMIT} resources a day</span>
        </div>
        {plan.state === "ended" && (
          <p className="text-muted">Your Premium subscription ended{date ? ` on ${date}` : ""}. Everything you made is still saved.</p>
        )}
        <p className="text-muted">
          Upgrade to Premium for unlimited worksheets, tests and slideshow lessons, and the community library, for{" "}
          {PREMIUM_PRICE} a month.
        </p>
        <CommunityTeaser />
        <div className="flex flex-wrap items-center gap-3">
          <form action={startCheckout}>
            <SubmitButton label={`Upgrade to Premium, ${PREMIUM_PRICE}/month`} pendingLabel="Opening secure checkout…" />
          </form>
          <Link href="/premium" className="link text-sm">
            Compare plans
          </Link>
        </div>
        {plan.hasBilling && (
          <form action={openBillingPortal}>
            <SubmitButton label="See past receipts" pendingLabel="Opening billing…" className="link text-sm" />
          </form>
        )}
      </section>
    );
  }

  const status =
    plan.state === "payment-failed"
      ? "Payment problem"
      : plan.state === "cancelling"
        ? date
          ? `Ends on ${date}`
          : "Cancelled"
        : date
          ? `Renews on ${date}`
          : "Active";

  return (
    <section aria-labelledby="plan-heading" className="card flex flex-col gap-4 overflow-hidden border-royal p-0">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-royal px-6 py-4 text-white">
        <h2 id="plan-heading" className="flex items-center gap-2 font-display text-2xl font-bold">
          <CheckIcon className="h-5 w-5" />
          Premium
        </h2>
        <span className="rounded-full bg-white/15 px-3 py-1 text-sm">{status}</span>
      </div>
      <div className="flex flex-col gap-4 px-6 pb-6">
        {plan.state === "payment-failed" && (
          <p role="alert" className="alert alert-warning">
            Your last payment didn&apos;t go through. We&apos;ll try your card again over the next few days; update your
            payment method to keep Premium.
          </p>
        )}
        <p className="text-muted">
          {plan.state === "cancelling"
            ? `You've cancelled, so you won't be charged again. You keep unlimited generations until ${date ?? "the end of this month"}.`
            : `${PREMIUM_PRICE} a month, with unlimited worksheets and lessons and the community library.`}
        </p>
        <Link
          href="/community"
          className="flex items-center gap-3 self-start rounded-2xl border-2 border-line bg-paper px-4 py-3 text-ink transition-colors hover:border-lilac"
        >
          <Sparkle className="h-5 w-5 shrink-0 text-royal" />
          <span>
            <span className="block font-display font-bold">Browse the community library</span>
            <span className="text-sm text-muted">Worksheets and lessons other teachers have shared</span>
          </span>
        </Link>
        <div className="flex flex-col items-start gap-2">
          <form action={openBillingPortal}>
            <SubmitButton
              label={
                plan.state === "payment-failed"
                  ? "Update payment method"
                  : plan.state === "cancelling"
                    ? "Keep Premium"
                    : "Manage subscription"
              }
              pendingLabel="Opening billing…"
            />
          </form>
          <p className="text-sm text-muted">
            Update your card, see receipts{plan.state === "cancelling" ? " or turn renewal back on" : ", or cancel anytime"} on
            Stripe&apos;s secure billing page.
          </p>
        </div>
      </div>
    </section>
  );
}

function CommunityTeaser() {
  return (
    <div className="grid items-center gap-5 rounded-2xl border-2 border-lilac/60 bg-lilac/10 p-5 sm:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col gap-3">
        <h3 className="flex items-center gap-2 font-display text-lg font-bold text-royal">
          <Sparkle className="h-4 w-4" />
          The community library
        </h3>
        <p className="text-sm text-muted">
          Browse worksheets, tests and lessons that other Premium teachers have shared, for ideas or to teach with.
        </p>
        <ul className="flex flex-col gap-1.5 text-sm text-text">
          {communityPoints.map((point) => (
            <li key={point} className="flex items-start gap-2">
              <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-royal" />
              {point}
            </li>
          ))}
        </ul>
        <Link href="/community" className="link self-start text-sm">
          Peek inside the library
        </Link>
      </div>
      <LibraryWindow compact className="min-w-0 shadow-[0_6px_0_0_var(--color-royal)]" />
    </div>
  );
}
