import Link from "next/link";
import { PlusIcon } from "@/components/Icons";
import { Sparkle } from "@/components/Sparkle";
import { describeTopic, resourceLanguage, type SubjectId } from "@/data/curriculum";
import { isResourceKind } from "@/data/resource-kinds";
import { createClient } from "@/lib/supabase/server";
import { deckContext } from "@/components/slides/DeckView";
import { parseDeck } from "@/lib/deck";
import { parseWorksheet } from "@/lib/worksheet";
import { WorksheetBrowser, type SavedItem } from "./WorksheetBrowser";

export async function WorksheetList() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) {
    return (
      <p className="text-muted">
        <Link href="/login" className="link">
          Sign in
        </Link>{" "}
        to see your worksheets.
      </p>
    );
  }

  // Premium members can also read others' shared rows, so filter by owner.
  // select("*") keeps this working before migration 0008.
  const { data: worksheets, error } = await supabase
    .from("worksheets")
    .select("*")
    .eq("user_id", auth.claims.sub)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Loading worksheets failed:", error);
    return (
      <p className="alert alert-error">
        Your worksheets couldn&apos;t be loaded. Refresh the page to try again.
      </p>
    );
  }

  if (worksheets.length === 0) {
    return <EmptyState />;
  }

  // Topic names are looked up here, so the curriculum data stays on the server.
  const items: SavedItem[] = worksheets.map((row) => {
    const slides = row.style_id === "slides";
    const parsed = slides ? undefined : parseWorksheet(row.content);
    const parsedDeck = slides ? parseDeck(row.content) : undefined;
    return {
      id: row.id,
      title: row.title,
      grade: row.grade,
      subject: row.subject as SubjectId,
      kind: isResourceKind(row.style_id) ? row.style_id : "worksheet",
      createdAt: row.created_at,
      shared: row.visibility === "community",
      language: resourceLanguage(row.subject, row.language),
      description: describeTopic(row.grade, row.subject, row.topic_id),
      worksheet: parsed && "worksheet" in parsed ? parsed.worksheet : null,
      deck:
        parsedDeck && "deck" in parsedDeck
          ? {
              deck: parsedDeck.deck,
              context: deckContext({ grade: row.grade, subject: row.subject as SubjectId, topicId: row.topic_id, language: row.language }),
            }
          : null,
    };
  });

  return <WorksheetBrowser items={items} />;
}

function EmptyState() {
  return (
    <div className="card dotted flex flex-col items-center gap-5 px-6 py-14 text-center">
      <div aria-hidden className="relative h-28 w-24">
        <div className="absolute inset-0 rotate-[-8deg] rounded-xl bg-lilac/60" />
        <div className="absolute inset-0 rotate-[5deg] rounded-xl bg-blush/50" />
        <div className="absolute inset-0 flex flex-col gap-2 rounded-xl border-2 border-line bg-white p-3">
          <div className="h-2 w-3/4 rounded-full bg-violet/40" />
          <div className="h-1.5 w-full rounded-full bg-line" />
          <div className="h-1.5 w-5/6 rounded-full bg-line" />
          <div className="h-1.5 w-2/3 rounded-full bg-line" />
        </div>
        <Sparkle className="absolute -top-3 -right-4 h-6 w-6 text-orchid" />
      </div>
      <div className="flex max-w-sm flex-col gap-1">
        <h2 className="section-title text-2xl">No worksheets yet</h2>
        <p className="text-muted">
          Worksheets you make are saved here automatically, so you can print them again any time.
        </p>
      </div>
      <Link href="/generate" className="btn-primary">
        <PlusIcon className="h-4 w-4" />
        Make your first worksheet
      </Link>
    </div>
  );
}
