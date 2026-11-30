import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { communityPoints, LibraryWindow } from "@/components/CommunityShowcase";
import { CheckIcon } from "@/components/Icons";
import { Sparkle } from "@/components/Sparkle";
import { SubmitButton } from "@/components/SubmitButton";
import { formatDate, PREMIUM_PRICE } from "@/lib/billing/plan";
import { currentPlan } from "@/lib/billing/plan-server";
import { DAILY_LIMIT } from "@/lib/limits";
import { startCheckout } from "./actions";

export const metadata: Metadata = {
  title: "Premium",
  description: `Unlimited worksheets, tests and slideshow lessons, plus the community library, for ${PREMIUM_PRICE} a month.`,
};

const comparison: { feature: string; free: string | boolean; premium: string | boolean }[] = [
  { feature: "Worksheets, practice, quizzes, tests, notes and readings", free: `${DAILY_LIMIT} a day in total`, premium: "Unlimited" },
  { feature: "Slideshow lessons with PowerPoint download", free: "Counted in the daily limit", premium: "Unlimited" },
  { feature: "Community library of worksheets shared by other teachers", free: false, premium: true },
  { feature: "Every Grade 1 to 8 curriculum topic", free: true, premium: true },
  { feature: "Edit before you download", free: true, premium: true },
  { feature: "PDF and print versions with answer keys", free: true, premium: true },
  { feature: "Everything saved in My worksheets", free: true, premium: true },
  { feature: "Price", free: "Free", premium: `${PREMIUM_PRICE} a month` },
];

const reasons = [
  {
    title: "Plan a whole unit in one sitting",
    text: "A lesson, practice, a quiz and a test for each topic adds up fast. Make the whole unit on Sunday afternoon without stopping at ten.",
  },
  {
    title: "Give every group its own version",
    text: "Make an easier and a harder version, a French version, or a second test for students who were away, as many as your class needs.",
  },
  {
    title: "Try again until it's right",
    text: "Not quite what you wanted? Make another one, with a different focus or kind of resource, without worrying about your count.",
  },
];

const questions = [
  {
    q: "Can I cancel anytime?",
    a: "Yes. Cancel from Plan and billing in two clicks. You keep Premium until the end of the month you've paid for, and you won't be charged again.",
  },
  {
    q: "What happens if a payment fails?",
    a: "You keep Premium while your card is retried over the next few days, and we'll show a reminder to update it. If the payment still can't go through, your account goes back to the free plan.",
  },
  {
    q: "When am I charged?",
    a: `${PREMIUM_PRICE} (CAD) when you subscribe, then on the same day each month. Your receipts are in Plan and billing.`,
  },
  {
    q: "Is my payment information safe?",
    a: "Payments are handled by Stripe, a payment provider trusted by millions of businesses. Your card details go straight to Stripe and are never stored on this site.",
  },
  {
    q: "Who can see the worksheets I make?",
    a: "New worksheets are shared with the Premium community unless you switch sharing off when you make them, and you can turn sharing on or off for each one in My worksheets. Shared worksheets are seen only by Premium members, and your name and email are never shown.",
  },
  {
    q: "What if I go back to the free plan?",
    a: `Everything you've made stays in My worksheets, and you can keep making up to ${DAILY_LIMIT} resources a day.`,
  },
];

export default function PremiumPage({ searchParams }: PageProps<"/premium">) {
  return (
    <main className="flex flex-1 flex-col">
      <section className="dotted relative overflow-hidden border-b-2 border-line">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 py-14 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:py-20">
          <div className="flex flex-col gap-6">
            <p className="inline-flex items-center gap-2 self-start rounded-full bg-lilac/35 px-3 py-1 text-sm text-royal">
              <Sparkle className="h-3.5 w-3.5 text-royal" />
              Mayuri Teaches Premium
            </p>
            <h1 className="font-display text-[clamp(2.25rem,1.5rem+2.4vw,3.25rem)] leading-[1.06] font-extrabold tracking-tight text-ink">
              Make as many as your class needs
            </h1>
            <p className="max-w-[34rem] text-lg leading-relaxed text-muted">
              Premium removes the daily limit. Make every worksheet, test and slideshow lesson you need, for{" "}
              {PREMIUM_PRICE} a month.
            </p>
            <Suspense fallback={<div className="h-28" />}>
              <CheckoutMessage searchParams={searchParams} />
              <PlanAction />
            </Suspense>
          </div>
          <LimitPicture />
        </div>
      </section>

      <section aria-labelledby="compare-heading" className="mx-auto w-full max-w-4xl px-5 py-16 sm:px-6">
        <h2 id="compare-heading" className="section-title">
          Free and Premium, side by side
        </h2>
        <p className="mt-2 text-muted">Both plans include every feature. Premium takes away the daily limit.</p>
        {/* tabIndex so keyboard users can scroll the table. */}
        <div role="region" aria-label="Plan comparison table" tabIndex={0} className="mt-8 overflow-x-auto rounded-3xl border-2 border-line bg-white">
          <table className="w-full min-w-[34rem] border-collapse text-left">
            <caption className="sr-only">What the free and Premium plans include</caption>
            <thead>
              <tr className="border-b-2 border-line">
                <th scope="col" className="px-5 py-4 text-sm font-normal text-muted">
                  Feature
                </th>
                <th scope="col" className="w-36 px-5 py-4 font-display text-lg font-bold text-ink">
                  Free
                </th>
                <th scope="col" className="w-44 bg-royal px-5 py-4 font-display text-lg font-bold text-white">
                  Premium
                </th>
              </tr>
            </thead>
            <tbody>
              {comparison.map((row) => (
                <tr key={row.feature} className="border-b-2 border-line last:border-b-0">
                  <th scope="row" className="px-5 py-3.5 font-normal text-text">
                    {row.feature}
                  </th>
                  <td className="px-5 py-3.5 text-sm text-muted">
                    <Cell value={row.free} />
                  </td>
                  <td className="bg-lilac/15 px-5 py-3.5 text-sm font-medium text-royal">
                    <Cell value={row.premium} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="community-heading" className="relative overflow-hidden bg-royal">
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.14] [background-image:radial-gradient(white_1.5px,transparent_1.8px)] [background-size:22px_22px]"
        />
        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-10 px-5 py-16 sm:px-6 lg:grid-cols-[1fr_1.05fr] lg:gap-14">
          <div className="flex min-w-0 flex-col gap-5 text-white">
            <p className="inline-flex items-center gap-2 self-start rounded-full bg-white px-3 py-1 text-sm text-royal">
              <Sparkle className="h-3.5 w-3.5 text-royal" />
              Included with Premium
            </p>
            <h2 id="community-heading" className="font-display text-[clamp(1.9rem,1.4rem+1.8vw,2.6rem)] leading-tight font-bold text-balance">
              The community library
            </h2>
            <p className="max-w-xl text-lg leading-relaxed">
              Premium teachers can share what they make, and browse what others have shared: worksheets, tests and
              slideshow lessons for every grade and subject, in English and French. Use them for ideas, or teach with
              them as they are.
            </p>
            <ul className="flex flex-col gap-2.5">
              {communityPoints.map((point) => (
                <li key={point} className="flex items-start gap-3 leading-snug">
                  <Sparkle className="mt-0.5 h-4 w-4 shrink-0 text-blush" />
                  {point}
                </li>
              ))}
            </ul>
            <Link href="/community" className="self-start underline decoration-blush decoration-2 underline-offset-4 hover:text-blush">
              Peek inside the library
            </Link>
          </div>
          <LibraryWindow className="mx-auto w-full max-w-xl min-w-0" />
        </div>
      </section>

      <section aria-labelledby="why-heading" className="border-y-2 border-line bg-paper">
        <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-6">
          <h2 id="why-heading" className="section-title">
            Why unlimited helps
          </h2>
          <div className="mt-8 grid gap-8 md:grid-cols-3">
            {reasons.map((reason) => (
              <div key={reason.title} className="flex flex-col gap-2 border-l-4 border-lilac pl-5">
                <h3 className="font-display text-xl font-bold text-ink">{reason.title}</h3>
                <p className="text-muted">{reason.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="faq-heading" className="mx-auto w-full max-w-3xl px-5 py-16 sm:px-6">
        <h2 id="faq-heading" className="section-title">
          Questions
        </h2>
        <div className="mt-6 flex flex-col gap-3">
          {questions.map((item) => (
            <details key={item.q} className="group rounded-2xl border-2 border-line bg-white px-5 py-4 open:border-lilac">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-lg font-bold text-ink">
                {item.q}
                <span aria-hidden className="text-violet transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-2 text-muted">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="relative overflow-hidden bg-ink">
        <Sparkle className="absolute top-8 left-[8%] h-8 w-8 text-blush/80" />
        <Sparkle className="absolute right-[10%] bottom-10 h-10 w-10 text-lilac/70" />
        <div className="relative mx-auto flex w-full max-w-3xl flex-col items-center gap-5 px-5 py-16 text-center">
          <h2 className="font-display text-[clamp(1.9rem,1.4rem+1.8vw,2.6rem)] leading-tight font-bold text-white">
            No more counting to ten
          </h2>
          <p className="max-w-md text-white">
            {PREMIUM_PRICE} a month for unlimited worksheets and lessons. Cancel anytime.
          </p>
          <Suspense fallback={<div className="h-12" />}>
            <PlanAction onDark />
          </Suspense>
        </div>
      </section>
    </main>
  );
}

function Cell({ value }: { value: string | boolean }) {
  if (value === true) {
    return (
      <span className="inline-flex items-center gap-1.5">
        <CheckIcon className="h-4 w-4" />
        Included
      </span>
    );
  }
  if (value === false) return <span className="text-muted">Not included</span>;
  return <>{value}</>;
}

function LimitPicture() {
  return (
    <div aria-hidden className="flex flex-col gap-4">
      <div className="card flex flex-col gap-3 p-6">
        <div className="flex items-baseline justify-between">
          <span className="font-display text-lg font-bold text-ink">Free</span>
          <span className="text-sm text-muted">{DAILY_LIMIT} a day</span>
        </div>
        <div className="flex gap-2">
          {Array.from({ length: DAILY_LIMIT }, (_, i) => (
            <span key={i} className="h-4 w-4 rounded-full bg-violet" />
          ))}
          <span className="ml-1 h-4 w-px bg-line" />
        </div>
      </div>
      <div className="card relative flex flex-col gap-3 overflow-hidden border-royal p-6 shadow-[0_6px_0_0_var(--color-royal)]">
        <div className="flex items-baseline justify-between">
          <span className="font-display text-lg font-bold text-royal">Premium</span>
          <span className="font-display text-2xl font-black text-royal">
            {PREMIUM_PRICE}
            <span className="font-sans text-sm font-normal text-muted"> /month</span>
          </span>
        </div>
        <div className="flex gap-2 [mask-image:linear-gradient(to_right,black_60%,transparent)]">
          {Array.from({ length: 22 }, (_, i) => (
            <span key={i} className={`h-4 w-4 shrink-0 rounded-full ${i % 3 === 2 ? "bg-orchid" : "bg-royal"}`} />
          ))}
        </div>
        <p className="text-sm text-muted">Unlimited worksheets, tests and slideshow lessons.</p>
      </div>
    </div>
  );
}

async function CheckoutMessage({ searchParams }: { searchParams: PageProps<"/premium">["searchParams"] }) {
  const { checkout } = await searchParams;
  const messages: Record<string, { tone: string; text: string }> = {
    cancelled: { tone: "alert-warning", text: "Checkout was cancelled, and you haven't been charged." },
    unavailable: { tone: "alert-warning", text: "Subscriptions aren't available yet. Please check back soon." },
    error: { tone: "alert-error", text: "Checkout couldn't be started. Please try again in a moment." },
  };
  const message = typeof checkout === "string" ? messages[checkout] : undefined;
  if (!message) return null;
  return (
    <p role="status" className={`alert ${message.tone}`}>
      {message.text}
    </p>
  );
}

async function PlanAction({ onDark = false }: { onDark?: boolean }) {
  const plan = await currentPlan();
  const note = onDark ? "text-white" : "text-muted";

  if (!plan) {
    return (
      <div className={`flex flex-col gap-2 ${onDark ? "items-center" : "items-start"}`}>
        <Link href={`/signup?${new URLSearchParams({ next: "/premium" })}`} className={onDark ? "btn-on-dark" : "btn-primary px-6 py-3 text-base"}>
          Create a free account to start
        </Link>
        <p className={`text-sm ${note}`}>
          Already have one?{" "}
          <Link href={`/login?${new URLSearchParams({ next: "/premium" })}`} className={onDark ? "underline" : "link"}>
            Sign in
          </Link>
        </p>
      </div>
    );
  }

  if (plan.premium) {
    return (
      <div className={`flex flex-col gap-2 ${onDark ? "items-center" : "items-start"}`}>
        <p className={`flex items-center gap-2 ${onDark ? "text-white" : "text-ink"}`}>
          <CheckIcon className="h-5 w-5" />
          You have Premium{plan.periodEnd ? `${plan.state === "cancelling" ? " until" : ", renewing"} ${formatDate(plan.periodEnd)}` : ""}.
        </p>
        <Link href="/account" className={onDark ? "btn-on-dark" : "btn-secondary"}>
          Plan and billing
        </Link>
      </div>
    );
  }

  return (
    <form action={startCheckout} className={`flex flex-col gap-2 ${onDark ? "items-center" : "items-start"}`}>
      <SubmitButton
        label={`Upgrade to Premium, ${PREMIUM_PRICE}/month`}
        pendingLabel="Opening secure checkout…"
        className={onDark ? "btn-on-dark" : "btn-primary px-6 py-3 text-base"}
      />
      <p className={`text-sm ${note}`}>Secure checkout with Stripe. Cancel anytime.</p>
    </form>
  );
}
