"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { parseWorksheet, type Worksheet } from "@/lib/worksheet";
import { findEditProblem, tidyWorksheet } from "@/lib/worksheet-edit";

export async function deleteWorksheet(id: string) {
  const supabase = await createClient();

  // Row-level security only lets users delete their own worksheets.
  const { error } = await supabase.from("worksheets").delete().eq("id", id);
  if (error) {
    console.error("Deleting worksheet failed:", error);
  }

  revalidatePath("/worksheets");
  redirect("/worksheets");
}

export type SaveEditsResult = { worksheet: Worksheet } | { error: string };

// Saves a user's changes to one of their worksheets. The downloaded PDF and
// the print view are made from what's saved, so they show the changes.
export async function saveWorksheetEdits(id: string, input: unknown): Promise<SaveEditsResult> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return { error: "Please sign in again to save your changes." };

  // Check the changes on the server too, since anything can be sent from a browser.
  const tidied = tidyWorksheet(input as Worksheet);
  const problem = findEditProblem(tidied);
  if (problem) return { error: problem };
  const parsed = parseWorksheet(tidied);
  if (!("worksheet" in parsed)) return { error: parsed.problem };

  // Row-level security only lets users change their own worksheets, and
  // only their title and content. Slideshow lessons aren't edited here.
  const { data: saved, error } = await supabase
    .from("worksheets")
    .update({ title: parsed.worksheet.title, content: parsed.worksheet, edited_at: new Date().toISOString() })
    .eq("id", id)
    .neq("style_id", "slides")
    .select("id")
    .maybeSingle();
  if (error || !saved) {
    if (error) console.error(`Saving edits to ${id} failed: ${error.code} ${error.message}`);
    return {
      error:
        error?.code === "42501"
          ? "Saving edits needs the latest database update: run supabase/migrations/0007 in Supabase."
          : "Your changes couldn't be saved. Please try again.",
    };
  }

  revalidatePath(`/worksheets/${id}`);
  revalidatePath("/worksheets");
  return { worksheet: parsed.worksheet };
}
