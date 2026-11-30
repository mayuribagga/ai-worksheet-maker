import { resourceLanguage, type SubjectId } from "@/data/curriculum";
import { isResourceKind } from "@/data/resource-kinds";
import { createClient } from "@/lib/supabase/server";
import { parseDeck, type Deck } from "@/lib/deck";
import { parseWorksheet, type Worksheet, type WorksheetMeta } from "@/lib/worksheet";

export type Visibility = "private" | "community";

type Saved = { status: "ok"; id: string; meta: WorksheetMeta; owner: boolean; visibility: Visibility; publishedAt: string | null };

export type LoadedWorksheet =
  | (Saved & { worksheet: Worksheet; deck?: undefined })
  | (Saved & { deck: Deck; worksheet?: undefined })
  | { status: "not-found" }
  | { status: "invalid" };

// RLS returns the user's own rows, plus shared ones for Premium members.
// Anything else comes back as not found.
export async function loadWorksheet(id: string): Promise<LoadedWorksheet> {
  const supabase = await createClient();
  const [{ data: claims }, { data: row }] = await Promise.all([
    supabase.auth.getClaims(),
    // select("*") so this still works before migration 0008.
    supabase.from("worksheets").select("*").eq("id", id).maybeSingle(),
  ]);

  if (!row) {
    return { status: "not-found" };
  }
  const saved = {
    status: "ok" as const,
    id: row.id as string,
    owner: row.user_id === claims?.claims.sub,
    visibility: (row.visibility === "community" ? "community" : "private") as Visibility,
    publishedAt: (row.published_at as string | null) ?? null,
  };

  const meta: WorksheetMeta = {
    grade: row.grade,
    subject: row.subject as SubjectId,
    topicId: row.topic_id,
    // Rows from before resource kinds existed.
    kind: isResourceKind(row.style_id) ? row.style_id : "worksheet",
    language: resourceLanguage(row.subject, row.language),
  };

  // Validate stored JSON in case the shape has changed since it was saved.
  if (meta.kind === "slides") {
    const parsed = parseDeck(row.content);
    if (!("deck" in parsed)) {
      console.error(`Saved slideshow ${id} is invalid:`, parsed.problem);
      return { status: "invalid" };
    }
    return { ...saved, meta, deck: parsed.deck };
  }

  const parsed = parseWorksheet(row.content);
  if (!("worksheet" in parsed)) {
    console.error(`Saved worksheet ${id} is invalid:`, parsed.problem);
    return { status: "invalid" };
  }
  return { ...saved, meta, worksheet: parsed.worksheet };
}
