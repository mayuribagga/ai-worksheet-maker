import Link from "next/link";
import { Suspense } from "react";
import type { ResourceKind } from "@/data/resource-kinds";
import { PREMIUM_PRICE } from "@/lib/billing/plan";
import { currentPlan } from "@/lib/billing/plan-server";
import { DAILY_LIMIT } from "@/lib/limits";
import { communityPoints, LibraryWindow } from "./CommunityShowcase";
import { CheckIcon, KindIcon } from "./Icons";
import { Sparkle } from "./Sparkle";

const benefits = [
  "Unlimited worksheets, quizzes, tests and study notes",
  "Unlimited slideshow lessons with PowerPoint downloads",
  `No daily limit: free accounts stop at ${DAILY_LIMIT} a day`,
  "The community library: worksheets, tests and lessons shared by other teachers",
  "Cancel anytime; everything you make stays yours",
];

// `short` labels fit the narrower sheets on phones.
const fan: { kind: ResourceKind; label: string; short: string; tilt: string }[] = [
  { kind: "worksheet", label: "Worksheet", short: "Sheet", tilt: "-rotate-[9deg] translate-y-3" },
  { kind: "slides", label: "Slideshow", short: "Slides", tilt: "-rotate-[4deg]" },
  { kind: "quiz", label: "Quiz", short: "Quiz", tilt: "rotate-[1deg] -translate-y-1" },
  { kind: "test", label: "Test", short: "Test", tilt: "rotate-[6deg]" },
  { kind: "notes", label: "Notes", short: "Notes", tilt: "rotate-[11deg] translate-y-3" },
];

export function PremiumPromo() {
  return (
    <section aria-labelledby="premium-heading" className="relative overflow-hidden bg-royal">
      <div
        aria-hidden
        className="absolute inset-0 opacity-[0.14] [background-image:radial-gradient(white_1.5px,transparent_1.8px)] [background-size:22px_22px]"
      />
      <Sparkle className="absolute top-10 right-[6%] h-7 w-7 text-blush/80" />
      <Sparkle className="absolute bottom-12 left-[4%] h-5 w-5 text-lilac/70" />

      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 px-5 py-16 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:py-20">
        <div className="flex min-w-0 flex-col gap-6 text-white">
          <p className="inline-flex items-center gap-2 self-start rounded-full bg-white/15 px-3 py-1 text-sm">
            <Sparkle className="h-3.5 w-3.5 text-blush" />
            Premium
          </p>
          <h2 id="premium-heading" className="font-display text-[clamp(2rem,1.4rem+2vw,2.9rem)] leading-[1.08] font-extrabold tracking-tight text-balance">
            Unlimited worksheets and lessons for {PREMIUM_PRICE} a month
          </h2>
          <ul className="flex flex-col gap-3">
            {benefits.map((benefit) => (
              <li key={benefit} className="flex items-start gap-3 text-lg leading-snug">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-royal">
                  <CheckIcon className="h-3.5 w-3.5" />
                </span>
                {benefit}
              </li>
            ))}
          </ul>
          <Suspense fallback={<PromoActions premium={false} />}>
            <PlanAwareActions />
          </Suspense>
        </div>

        <PromoPicture />
      </div>

      <CommunityBand />
    </section>
  );
}

async function PlanAwareActions() {
  const plan = await currentPlan();
  return <PromoActions premium={plan?.premium ?? false} />;
}

function PromoActions({ premium }: { premium: boolean }) {
  if (premium) {
    return (
      <div className="flex flex-wrap items-center gap-4">
        <Link href="/generate" className="btn-on-dark">
          Make something new
        </Link>
        <p className="text-white">You have Premium. Thank you!</p>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Link href="/premium" className="btn-on-dark">
        Get Premium
      </Link>
      <p className="text-white">
        {PREMIUM_PRICE}/month. Cancel anytime.{" "}
        <Link href="/premium" className="underline underline-offset-4 hover:text-blush">
          Compare plans
        </Link>
      </p>
    </div>
  );
}

function CommunityBand() {
  return (
    <div className="relative border-t-2 border-white/15">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-5 py-16 sm:px-6 lg:grid-cols-[1fr_1.05fr] lg:gap-14 lg:py-20">
        <div className="flex min-w-0 flex-col gap-5 text-white lg:order-2">
          <p className="inline-flex items-center gap-2 self-start rounded-full bg-white px-3 py-1 text-sm text-royal">
            <Sparkle className="h-3.5 w-3.5 text-royal" />
            New in Premium
          </p>
          <h3 className="font-display text-[clamp(1.7rem,1.3rem+1.4vw,2.3rem)] leading-[1.1] font-extrabold tracking-tight text-balance">
            A library of worksheets from teachers like you
          </h3>
          <p className="max-w-xl text-lg leading-relaxed text-white">
            Browse worksheets, tests and slideshow lessons that other Premium teachers have chosen to share, from
            Grade 1 to 8, in English and French. Use them for ideas, or teach with them tomorrow.
          </p>
          <ul className="flex flex-col gap-2.5">
            {communityPoints.map((point) => (
              <li key={point} className="flex items-start gap-3 leading-snug">
                <Sparkle className="mt-0.5 h-4 w-4 shrink-0 text-blush" />
                {point}
              </li>
            ))}
          </ul>
          <Suspense fallback={<CommunityActions premium={false} />}>
            <PlanAwareCommunityActions />
          </Suspense>
        </div>
        <LibraryWindow className="mx-auto w-full max-w-xl min-w-0 lg:order-1" />
      </div>
    </div>
  );
}

async function PlanAwareCommunityActions() {
  const plan = await currentPlan();
  return <CommunityActions premium={plan?.premium ?? false} />;
}

function CommunityActions({ premium }: { premium: boolean }) {
  return premium ? (
    <Link href="/community" className="btn-on-dark self-start">
      Browse the community library
    </Link>
  ) : (
    <Link href="/community" className="self-start text-white underline decoration-blush decoration-2 underline-offset-4 hover:text-blush">
      Peek inside the library
    </Link>
  );
}

function PromoPicture() {
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-md min-w-0">
      <div className="flex justify-center px-2">
        {fan.map((sheet, i) => (
          <div
            key={sheet.kind}
            // The middle sheet is on top. Sheets right of the middle line up
            // their words on the right, where they aren't covered.
            style={{ zIndex: i === 2 ? 5 : 5 - Math.abs(2 - i) }}
            className={`-mx-2.5 flex h-32 w-[4.6rem] shrink-0 flex-col gap-2 rounded-xl border-2 border-line bg-white p-2 shadow-[0_6px_0_0_rgb(0_0_0/0.12)] sm:-mx-3 sm:h-40 sm:w-28 sm:p-2.5 ${
              i > 2 ? "items-end text-right" : ""
            } ${sheet.tilt}`}
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-lilac/50 text-royal">
              <KindIcon kind={sheet.kind} className="h-4 w-4" />
            </span>
            <span className="font-display text-xs font-bold text-ink sm:text-sm">
              <span className="sm:hidden">{sheet.short}</span>
              <span className="hidden sm:inline">{sheet.label}</span>
            </span>
            <span className="h-1.5 w-full rounded-full bg-line" />
            <span className="h-1.5 w-4/5 rounded-full bg-line" />
            <span className="h-1.5 w-11/12 rounded-full bg-line" />
            <span className="mt-auto h-1.5 w-1/2 rounded-full bg-lilac" />
          </div>
        ))}
      </div>
      <div className="relative z-10 -mt-6 rounded-3xl border-2 border-white bg-white p-6 shadow-[0_8px_0_0_var(--color-ink)]">
        <div className="flex items-baseline justify-between gap-3">
          <span className="font-display text-xl font-bold text-royal">Premium</span>
          <span className="font-display text-4xl font-black text-royal">
            {PREMIUM_PRICE}
            <span className="font-sans text-base font-normal text-muted"> /month</span>
          </span>
        </div>
        <div className="mt-4 flex items-center gap-1.5 [mask-image:linear-gradient(to_right,black_55%,transparent)]">
          {Array.from({ length: 24 }, (_, i) => (
            <span key={i} className={`h-3 w-3 shrink-0 rounded-full ${i % 4 === 3 ? "bg-orchid" : "bg-royal"}`} />
          ))}
        </div>
        <p className="mt-3 text-sm text-muted">As many as your class needs, every day.</p>
      </div>
    </div>
  );
}
