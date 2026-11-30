"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { parseWorksheet, type Worksheet } from "@/lib/worksheet";
import { findEditProblem, tidyWorksheet } from "@/lib/worksheet-edit";

export async function deleteWorksheet(id: string) {
  const supabase = await createClient();

  // RLS restricts deletes to the owner.
  const { error } = await supabase.from("worksheets").delete().eq("id", id);
  if (error) {
    console.error("Deleting worksheet failed:", error);
  }

  revalidatePath("/worksheets");
  redirect("/worksheets");
}

export type SaveEditsResult = { worksheet: Worksheet } | { error: string };

// The PDF and print view are built from the saved copy, so they pick up edits.
export async function saveWorksheetEdits(id: string, input: unknown): Promise<SaveEditsResult> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return { error: "Please sign in again to save your changes." };

  // Validate on the server too.
  const tidied = tidyWorksheet(input as Worksheet);
  const problem = findEditProblem(tidied);
  if (problem) return { error: problem };
  const parsed = parseWorksheet(tidied);
  if (!("worksheet" in parsed)) return { error: parsed.problem };

  // RLS and column grants limit this to the owner's title and content.
  // Slideshow lessons aren't edited here.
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

export async function setSharing(id: string, share: boolean): Promise<{ shared: boolean } | { error: string }> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return { error: "Please sign in again." };

  const { data: saved, error } = await supabase
    .from("worksheets")
    .update({ visibility: share ? "community" : "private", published_at: share ? new Date().toISOString() : null })
    .eq("id", id)
    .eq("user_id", data.claims.sub)
    .select("id")
    .maybeSingle();
  if (error || !saved) {
    if (error) console.error(`Changing sharing for ${id} failed: ${error.code} ${error.message}`);
    return {
      error:
        error?.code === "42703" || error?.code === "PGRST204"
          ? "Sharing needs the latest database update: run supabase/migrations/0008 in Supabase."
          : "That didn't work. Please try again.",
    };
  }
  revalidatePath(`/worksheets/${id}`);
  revalidatePath("/worksheets");
  revalidatePath("/community");
  return { shared: share };
}
