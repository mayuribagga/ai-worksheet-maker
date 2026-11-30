import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DeckThumbnail } from "@/components/slides/DeckThumbnail";
import { Sparkle } from "@/components/Sparkle";
import { TopicTags } from "@/components/TopicTags";
import { WorksheetThumbnail } from "@/components/WorksheetThumbnail";
import { grades, subjectNames, topicsFor, worksheetSubjects } from "@/data/curriculum";
import { resourceKindOrder, resourceKinds } from "@/data/resource-kinds";
import { samples } from "@/data/samples";
import { PREMIUM_PRICE } from "@/lib/billing/plan";
import { currentPlan } from "@/lib/billing/plan-server";
import { CommunityFilters } from "./CommunityFilters";
import { filtersFrom, loadCommunity, PAGE_SIZE, type CommunityFilters as Filters, type CommunityItem } from "./load";

export const metadata: Metadata = {
  title: "Community library",
  description: "Worksheets and lessons shared by Premium teachers, for every grade and subject.",
};

const dateFormat = new Intl.DateTimeFormat("en-CA", { dateStyle: "medium", timeZone: "America/Toronto" });

export default function CommunityPage({ searchParams }: PageProps<"/community">) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-5 py-10 sm:px-6">
      <div className="flex flex-col gap-2">
        <p className="inline-flex items-center gap-2 self-start rounded-full bg-lilac/35 px-3 py-1 text-sm text-royal">
          <Sparkle className="h-3.5 w-3.5 text-royal" />
          Premium
        </p>
        <h1 className="page-title">Community library</h1>
        <p className="max-w-2xl text-muted">
          Worksheets, tests and lessons that Premium teachers have chosen to share. Preview any of them, then view,
          print or download the ones you like.
        </p>
      </div>
      <Suspense fallback={<div role="status" aria-label="Loading the community library" className="card skeleton h-96" />}>
        <CommunityContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function CommunityContent({ searchParams }: { searchParams: PageProps<"/community">["searchParams"] }) {
  const [params, plan] = await Promise.all([searchParams, currentPlan()]);
  if (!plan || !plan.premium) return <LockedPreview signedIn={Boolean(plan)} />;

  const filters = filtersFrom(params);
  const result = await loadCommunity(filters);
  const key = JSON.stringify(filters);

  return (
    <div className="flex flex-col gap-6">
      <CommunityFilters
        key={key}
        values={{
          q: filters.q,
          grade: filters.grade ? String(filters.grade) : "",
          subject: filters.subject ?? "",
          topic: filters.topic ?? "",
          lang: filters.language ?? "",
          kind: filters.kind ?? "",
        }}
        grades={grades.map((g) => ({ value: String(g), label: `Grade ${g}` }))}
        subjects={worksheetSubjects.map((s) => ({ value: s, label: subjectNames[s] }))}
        topics={
          filters.grade && filters.subject
            ? topicsFor(filters.grade, filters.subject).map((t) => ({ value: t.id, label: t.name }))
            : []
        }
        kinds={resourceKindOrder.map((k) => ({ value: k, label: resourceKinds[k].name }))}
      />

      {"error" in result ? (
        <p role="alert" className="alert alert-error">
          {result.error}
        </p>
      ) : result.items.length === 0 ? (
        <EmptyResults filtered={key !== JSON.stringify(filtersFrom({}))} />
      ) : (
        <>
          <p aria-live="polite" className="text-sm text-muted">
            {result.total === 1 ? "1 shared resource" : `${result.total} shared resources`}
          </p>
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {result.items.map((item) => (
              <li key={item.id}>
                <CommunityCard item={item} />
              </li>
            ))}
          </ul>
          <Pagination filters={filters} total={result.total} />
        </>
      )}
    </div>
  );
}

function CommunityCard({ item }: { item: CommunityItem }) {
  return (
    <Link
      href={`/community/${item.id}`}
      className="group card flex h-full flex-col overflow-hidden p-0 transition-shadow hover:shadow-[0_8px_24px_-10px_rgb(69_19_168/0.35)]"
    >
      <div className="relative bg-paper px-6 pt-6 pb-0">
        <span className="absolute top-3 left-3 z-10 inline-flex items-center gap-1 rounded-full bg-royal px-2.5 py-0.5 text-xs text-white">
          <Sparkle className="h-3 w-3 text-blush" />
          {item.mine ? "Shared by you" : "Community"}
        </span>
        <div className="transition-transform duration-300 group-hover:-translate-y-1">
          {item.worksheet ? (
            <WorksheetThumbnail worksheet={item.worksheet} />
          ) : item.deck ? (
            <DeckThumbnail deck={item.deck.deck} context={item.deck.context} />
          ) : (
            <div className="aspect-[8.5/11] rounded-lg bg-white" />
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2 border-t-2 border-line p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <TopicTags subject={item.subject} description={item.description} size="sm" />
          <span className="rounded-full bg-lilac/30 px-2 py-0.5 text-xs text-ink">{resourceKinds[item.kind].name}</span>
          <span lang={item.language} className="rounded-full bg-ink/8 px-2 py-0.5 text-xs text-ink">
            {item.language === "fr" ? "Français" : "English"}
          </span>
        </div>
        <h2 lang={item.language} className="font-display text-lg leading-snug font-bold text-ink">
          {item.title}
        </h2>
        <p className="mt-auto flex justify-between gap-2 text-xs text-muted">
          <span className="truncate">{item.description.topicName}</span>
          <span className="shrink-0">Shared {dateFormat.format(new Date(item.publishedAt))}</span>
        </p>
      </div>
    </Link>
  );
}

function Pagination({ filters, total }: { filters: Filters; total: number }) {
  const pages = Math.ceil(total / PAGE_SIZE);
  if (pages <= 1) return null;
  const href = (page: number) => {
    const params = new URLSearchParams();
    if (filters.q) params.set("q", filters.q);
    if (filters.grade) params.set("grade", String(filters.grade));
    if (filters.subject) params.set("subject", filters.subject);
    if (filters.topic) params.set("topic", filters.topic);
    if (filters.language) params.set("lang", filters.language);
    if (filters.kind) params.set("kind", filters.kind);
    if (page > 1) params.set("page", String(page));
    return `/community${params.size ? `?${params}` : ""}`;
  };
  return (
    <nav aria-label="Pages" className="flex items-center justify-center gap-3">
      {filters.page > 1 ? (
        <Link href={href(filters.page - 1)} className="btn-secondary text-sm">
          Previous
        </Link>
      ) : (
        <span />
      )}
      <span className="text-sm text-muted">
        Page {filters.page} of {pages}
      </span>
      {filters.page < pages && (
        <Link href={href(filters.page + 1)} className="btn-secondary text-sm">
          Next
        </Link>
      )}
    </nav>
  );
}

function EmptyResults({ filtered }: { filtered: boolean }) {
  return (
    <div className="card dotted flex flex-col items-center gap-3 px-6 py-12 text-center">
      <h2 className="font-display text-xl font-bold text-ink">
        {filtered ? "Nothing matches those filters yet" : "Nothing has been shared yet"}
      </h2>
      <p className="max-w-md text-muted">
        {filtered
          ? "Try another grade, subject or search, or clear the filters."
          : "Be the first: make a worksheet with sharing on, or open one in My worksheets and turn sharing on."}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        {filtered && (
          <Link href="/community" className="btn-secondary">
            Clear filters
          </Link>
        )}
        <Link href="/worksheets" className="btn-primary">
          My worksheets
        </Link>
      </div>
    </div>
  );
}

function LockedPreview({ signedIn }: { signedIn: boolean }) {
  const previews = [...samples, ...samples].slice(0, 6);
  return (
    <section aria-labelledby="locked-heading" className="relative max-h-[44rem] overflow-hidden rounded-3xl border-2 border-line bg-paper">
      <ul aria-hidden className="grid gap-6 p-6 opacity-80 blur-[3px] select-none sm:grid-cols-2 lg:grid-cols-3">
        {previews.map((sample, i) => (
          <li key={i} className="card overflow-hidden p-0">
            <div className="relative bg-white px-6 pt-6">
              <span className="absolute top-3 left-3 z-10 rounded-full bg-royal px-2.5 py-0.5 text-xs text-white">Community</span>
              <WorksheetThumbnail worksheet={sample.worksheet} />
            </div>
            <div className="border-t-2 border-line p-4">
              <p className="font-display text-lg font-bold text-ink">{sample.worksheet.title}</p>
            </div>
          </li>
        ))}
      </ul>
      <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-b from-paper/30 via-paper/70 to-paper/95 p-5">
        <div className="card flex max-w-lg flex-col items-center gap-4 p-7 text-center shadow-[0_8px_0_0_var(--color-royal)]">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-royal text-white">
            <LockIcon />
          </span>
          <h2 id="locked-heading" className="font-display text-2xl font-bold text-ink">
            Unlock the community library
          </h2>
          <p className="text-muted">
            Browse worksheets, tests and slideshow lessons shared by other teachers, for every grade and subject, in
            English and French. Search, preview and download them, and share your own. Included with Premium for{" "}
            {PREMIUM_PRICE} a month.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/premium" className="btn-primary">
              {signedIn ? "Upgrade to Premium" : "See Premium"}
            </Link>
            {!signedIn && (
              <Link href={`/login?${new URLSearchParams({ next: "/community" })}`} className="btn-secondary">
                Sign in
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function LockIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
    </svg>
  );
}
