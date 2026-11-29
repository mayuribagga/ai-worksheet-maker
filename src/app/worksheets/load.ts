import type { SubjectId } from "@/data/curriculum";
import { isResourceKind } from "@/data/resource-kinds";
import { createClient } from "@/lib/supabase/server";
import { parseDeck, type Deck } from "@/lib/deck";
import { parseWorksheet, type Worksheet, type WorksheetMeta } from "@/lib/worksheet";

// A saved resource is either a worksheet (of any kind) or a slideshow lesson.
export type LoadedWorksheet =
  | { status: "ok"; id: string; meta: WorksheetMeta; worksheet: Worksheet; deck?: undefined }
  | { status: "ok"; id: string; meta: WorksheetMeta; deck: Deck; worksheet?: undefined }
  | { status: "not-found" }
  | { status: "invalid" };

// Loads one of the signed-in user's saved worksheets.
// Row-level security means other users' worksheets come back as not found.
export async function loadWorksheet(id: string): Promise<LoadedWorksheet> {
  const supabase = await createClient();
  const { data: row } = await supabase
    .from("worksheets")
    .select("id, grade, subject, topic_id, style_id, content")
    .eq("id", id)
    .maybeSingle();

  if (!row) {
    return { status: "not-found" };
  }

  const meta: WorksheetMeta = {
    grade: row.grade,
    subject: row.subject as SubjectId,
    topicId: row.topic_id,
    // Worksheets saved before resource kinds were "multiple-choice" worksheets.
    kind: isResourceKind(row.style_id) ? row.style_id : "worksheet",
  };

  // Check the stored data before showing it, in case its shape ever changes.
  if (meta.kind === "slides") {
    const parsed = parseDeck(row.content);
    if (!("deck" in parsed)) {
      console.error(`Saved slideshow ${id} is invalid:`, parsed.problem);
      return { status: "invalid" };
    }
    return { status: "ok", id: row.id, meta, deck: parsed.deck };
  }

  const parsed = parseWorksheet(row.content);
  if (!("worksheet" in parsed)) {
    console.error(`Saved worksheet ${id} is invalid:`, parsed.problem);
    return { status: "invalid" };
  }
  return { status: "ok", id: row.id, meta, worksheet: parsed.worksheet };
}
