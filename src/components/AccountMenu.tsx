"use client";

import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { signOut } from "@/app/login/actions";
import { PREMIUM_PRICE } from "@/lib/billing/plan";
import { MiniShelf } from "./CommunityShowcase";
import { CheckIcon } from "./Icons";
import { Sparkle } from "./Sparkle";
import { useDismiss } from "./useDismiss";

export type MenuPlan = {
  premium: boolean;
  state: "free" | "active" | "cancelling" | "payment-failed" | "ended";
  // The renewal date, or the day Premium ends after cancelling.
  date: string | null;
};

export function AccountMenu({ email, name, plan }: { email: string; name: string; plan: MenuPlan }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="account-menu"
        onClick={() => setOpen(!open)}
        className="group flex items-center gap-2 rounded-full p-0.5 pr-1 text-ink transition-colors hover:bg-paper sm:pr-3"
      >
        {/* Accessible name includes the visible email (WCAG 2.5.3). */}
        <span className="sr-only">Account menu, </span>
        <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-lilac bg-lilac/60 font-display text-base font-bold uppercase transition-colors group-hover:border-violet group-aria-expanded:border-violet">
          {name[0]}
        </span>
        <span className="sr-only max-w-56 truncate text-sm sm:not-sr-only">{email}</span>
        <span aria-hidden className="hidden text-xs text-muted sm:inline">
          ▾
        </span>
      </button>

      {open && (
        <div
          id="account-menu"
          className="card absolute top-full right-0 z-20 mt-2 flex w-72 max-w-[calc(100vw-2rem)] origin-top-right max-sm:fixed max-sm:inset-x-4 max-sm:top-auto max-sm:w-auto max-sm:max-w-none max-sm:origin-top animate-pop flex-col p-2 shadow-[0_12px_30px_-12px_rgb(0_74_173/0.3)]"
        >
          <div className="border-b-2 border-line px-3 pt-1 pb-3">
            <p className="truncate text-ink" title={name}>
              {name}
            </p>
            <p className="truncate text-xs text-muted" title={email}>
              {email}
            </p>
          </div>
          <PlanSection plan={plan} onNavigate={close} />
          <Link
            href="/worksheets"
            onClick={close}
            className="mt-2 rounded-xl px-3 py-2.5 text-text transition-colors hover:bg-paper"
          >
            My worksheets
          </Link>
          <Link href="/generate" onClick={close} className="rounded-xl px-3 py-2.5 text-text transition-colors hover:bg-paper">
            Make a worksheet
          </Link>
          {!plan.premium && (
            <Link href="/account" onClick={close} className="rounded-xl px-3 py-2.5 text-text transition-colors hover:bg-paper">
              Plan and billing
            </Link>
          )}
          <form action={signOut} className="mt-1 border-t-2 border-line pt-2">
            <button
              type="submit"
              className="w-full rounded-xl px-3 py-2.5 text-left text-text transition-colors hover:bg-paper"
            >
              Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

function PlanSection({ plan, onNavigate }: { plan: MenuPlan; onNavigate: () => void }) {
  if (!plan.premium) {
    return (
      <div className="relative mt-2 overflow-hidden rounded-2xl bg-royal p-4 text-white">
        <Sparkle className="absolute top-3 right-3 h-4 w-4 text-blush" />
        <p className="font-display text-lg leading-tight font-bold">Go Premium</p>
        <p className="mt-1 text-sm text-white">
          {plan.state === "ended" ? "Your Premium has ended. " : ""}
          Unlimited worksheets and lessons for {PREMIUM_PRICE}/month.
        </p>
        <Link
          href="/community"
          onClick={onNavigate}
          className="mt-3 flex items-center gap-3 rounded-xl bg-white/12 p-2.5 transition-colors hover:bg-white/20"
        >
          <MiniShelf />
          <span className="text-sm leading-snug">
            <span className="block font-display font-bold">Plus the community library</span>
            Browse and download worksheets other teachers share.
          </span>
        </Link>
        <Link
          href="/premium"
          onClick={onNavigate}
          className="mt-3 inline-flex w-full items-center justify-center rounded-full bg-white px-4 py-2 font-display font-medium text-royal shadow-[0_3px_0_0_var(--color-lilac)] transition-transform hover:-translate-y-px"
        >
          {plan.state === "ended" ? "Renew Premium" : "Upgrade to Premium"}
        </Link>
      </div>
    );
  }

  const status =
    plan.state === "payment-failed"
      ? "Your last payment didn't go through."
      : plan.state === "cancelling"
        ? `Ends ${plan.date ?? "at the end of this month"}`
        : plan.date
          ? `Renews ${plan.date}`
          : "Active";

  return (
    <div className="mt-2 rounded-2xl border-2 border-royal/25 bg-lilac/15 p-4">
      <p className="flex items-center gap-2 font-display text-lg leading-tight font-bold text-royal">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-royal text-white">
          <CheckIcon className="h-3.5 w-3.5" />
        </span>
        Premium
      </p>
      <p className={`mt-1 text-sm ${plan.state === "payment-failed" ? "font-medium text-red-700" : "text-muted"}`}>{status}</p>
      <p className="text-sm text-muted">Unlimited worksheets and lessons</p>
      <Link
        href="/community"
        onClick={onNavigate}
        className="mt-3 flex items-center gap-3 rounded-xl bg-white p-2.5 ring-1 ring-royal/15 transition-colors hover:ring-royal/40"
      >
        <MiniShelf />
        <span className="text-sm leading-snug text-muted">
          <span className="block font-display font-bold text-royal">Community library</span>
          See what other teachers have shared
        </span>
      </Link>
      <Link
        href="/account"
        onClick={onNavigate}
        className="mt-3 inline-flex w-full items-center justify-center rounded-full border-2 border-royal px-4 py-1.5 font-display font-medium text-royal transition-colors hover:bg-royal hover:text-white"
      >
        {plan.state === "payment-failed" ? "Update payment method" : "Manage subscription"}
      </Link>
    </div>
  );
}
