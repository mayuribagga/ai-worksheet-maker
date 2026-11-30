import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { EditableWorksheet } from "@/components/editor/EditableWorksheet";
import { ArrowLeftIcon } from "@/components/Icons";
import { DeckView } from "@/components/slides/DeckView";
import { PrintableDeck } from "@/components/slides/PrintableDeck";
import { SharingControl } from "@/components/SharingControl";
import { WorksheetActions } from "@/components/WorksheetActions";
import { deleteWorksheet } from "../actions";
import { loadWorksheet } from "../load";
import { DeleteButton } from "./DeleteButton";

export default function WorksheetPage({ params }: PageProps<"/worksheets/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-5 py-10 sm:px-6 print:max-w-none print:p-0">
      <Suspense fallback={<WorksheetSkeleton />}>
        <SavedWorksheet params={params} />
      </Suspense>
    </main>
  );
}

async function SavedWorksheet({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const result = await loadWorksheet(id);

  if (result.status === "not-found") {
    notFound();
  }
  // Other people's shared worksheets are read-only, in the community view.
  if (result.status === "ok" && !result.owner) {
    redirect(`/community/${result.id}`);
  }

  const backLink = (
    <Link href="/worksheets" className="link inline-flex items-center gap-1.5 py-1 text-sm">
      <ArrowLeftIcon className="h-4 w-4" />
      My worksheets
    </Link>
  );

  if (result.status === "ok" && result.worksheet) {
    return (
      <EditableWorksheet
        worksheet={result.worksheet}
        meta={result.meta}
        worksheetId={result.id}
        titleAs="h1"
        start={backLink}
        banner={<SharingControl id={result.id} shared={result.visibility === "community"} />}
        extraActions={
          <form action={deleteWorksheet.bind(null, result.id)}>
            <DeleteButton />
          </form>
        }
      />
    );
  }

  return (
    <>
      <div className="flex flex-col gap-6 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {backLink}
          {result.status === "ok" && (
            <div className="flex flex-wrap items-center gap-2">
              <form action={deleteWorksheet.bind(null, result.id)}>
                <DeleteButton />
              </form>
              <WorksheetActions worksheetId={result.id} slides={Boolean(result.deck)} />
            </div>
          )}
        </div>

        {result.status === "ok" && result.deck ? (
          <>
            <SharingControl id={result.id} shared={result.visibility === "community"} what="lesson" />
            <DeckView deck={result.deck} meta={result.meta} titleAs="h1" />
          </>
        ) : (
          <p className="alert alert-error">
            This worksheet&apos;s saved data is damaged, so it can&apos;t be shown. You can delete it
            from My worksheets.
          </p>
        )}
      </div>

      {result.status === "ok" && result.deck && (
        <div className="hidden print:block">
          <PrintableDeck deck={result.deck} meta={result.meta} />
        </div>
      )}
    </>
  );
}

function WorksheetSkeleton() {
  return (
    <div role="status" aria-label="Loading worksheet" className="card flex flex-col gap-4 p-8">
      <div className="skeleton h-7 w-2/3" />
      <div className="skeleton h-4 w-1/2" />
      <div className="skeleton mt-6 h-4 w-5/6" />
      <div className="skeleton h-4 w-3/4" />
      <div className="skeleton h-4 w-4/5" />
    </div>
  );
}
