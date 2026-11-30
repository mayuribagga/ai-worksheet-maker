import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeftIcon } from "@/components/Icons";
import { PrintableWorksheet } from "@/components/PrintableWorksheet";
import { DeckView } from "@/components/slides/DeckView";
import { PrintableDeck } from "@/components/slides/PrintableDeck";
import { Sparkle } from "@/components/Sparkle";
import { WorksheetActions } from "@/components/WorksheetActions";
import { WorksheetView } from "@/components/WorksheetView";
import { currentPlan } from "@/lib/billing/plan-server";
import { loadWorksheet } from "../../worksheets/load";

export default function CommunityWorksheetPage({ params }: PageProps<"/community/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-5 py-10 sm:px-6 print:max-w-none print:p-0">
      <Suspense fallback={<div role="status" aria-label="Loading" className="card skeleton h-96" />}>
        <SharedWorksheet params={params} />
      </Suspense>
    </main>
  );
}

async function SharedWorksheet({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [plan, result] = await Promise.all([currentPlan(), loadWorksheet(id)]);

  if (!plan) redirect(`/login?${new URLSearchParams({ next: `/community/${id}` })}`);
  if (result.status === "not-found") {
    if (!plan.premium) redirect("/community");
    notFound();
  }
  if (result.status === "invalid") notFound();
  if (result.visibility !== "community" && !result.owner) notFound();

  return (
    <>
      <div className="flex flex-col gap-6 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/community" className="link inline-flex items-center gap-1.5 py-1 text-sm">
            <ArrowLeftIcon className="h-4 w-4" />
            Community library
          </Link>
          <WorksheetActions worksheetId={result.id} slides={Boolean(result.deck)} />
        </div>

        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border-2 border-lilac bg-lilac/15 px-4 py-3 text-sm text-ink">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-royal px-2.5 py-0.5 text-xs text-white">
            <Sparkle className="h-3 w-3 text-blush" />
            Community
          </span>
          {result.owner ? (
            <span>
              You shared this. To edit it or stop sharing,{" "}
              <Link href={`/worksheets/${result.id}`} className="link">
                open it in My worksheets
              </Link>
              .
            </span>
          ) : (
            <span>Made with the generator and shared by a Premium teacher. Check it over before using it with your class.</span>
          )}
        </p>

        {result.deck ? (
          <DeckView deck={result.deck} meta={result.meta} titleAs="h1" />
        ) : (
          <WorksheetView worksheet={result.worksheet} meta={result.meta} titleAs="h1" />
        )}
      </div>

      <div className="hidden print:block">
        {result.deck ? (
          <PrintableDeck deck={result.deck} meta={result.meta} />
        ) : (
          <PrintableWorksheet worksheet={result.worksheet} meta={result.meta} />
        )}
      </div>
    </>
  );
}
