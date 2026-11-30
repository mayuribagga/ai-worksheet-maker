"use server";

import Anthropic from "@anthropic-ai/sdk";
import { findTopic, worksheetSubjects, type SubjectId } from "@/data/curriculum";
import { isResourceKind, isWorksheetKind, kindsFor, resourceKinds, type ResourceKind } from "@/data/resource-kinds";
import { checkDeck, deckJsonSchema, parseDeck, type Deck } from "@/lib/deck";
import { buildDeckRequest, slideGuide } from "@/lib/deck-prompt";
import { DAILY_LIMIT_ENABLED } from "@/lib/limits";
import { createClient } from "@/lib/supabase/server";
import {
  checkGradeFit,
  checkResourceKind,
  parseWorksheet,
  worksheetJsonSchema,
  type Worksheet,
  type WorksheetMeta,
} from "@/lib/worksheet";
import { buildRequest, styleGuide } from "@/lib/worksheet-prompt";

export type GenerateState = {
  worksheet?: Worksheet;
  deck?: Deck;
  meta?: WorksheetMeta;
  savedId?: string;
  saveFailed?: boolean;
  // How many generations are left today; null for Premium (no limit).
  remainingToday?: number | null;
  // Set when a free user has used today's generations, to offer Premium.
  limitReached?: boolean;
  error?: string;
};

const MAX_ATTEMPTS = 3;

export async function generateWorksheet(
  _previousState: GenerateState,
  formData: FormData,
): Promise<GenerateState> {
  // Only signed-in users can generate, since every call costs money.
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) {
    return { error: "Please sign in to make a worksheet." };
  }

  // Check every choice against our curriculum data, since form values can be faked.
  const grade = Number(formData.get("grade"));
  const subject = String(formData.get("subject") ?? "") as SubjectId;
  const topic = worksheetSubjects.includes(subject)
    ? findTopic(grade, subject, String(formData.get("topic") ?? ""))
    : undefined;
  if (!topic) {
    return { error: "Please choose a grade, subject and topic." };
  }
  const kindValue = String(formData.get("kind") ?? "worksheet");
  const kind: ResourceKind =
    isResourceKind(kindValue) && kindsFor(subject).includes(kindValue) ? kindValue : "worksheet";
  const focusValue = String(formData.get("focus") ?? "");
  const focus = topic.subtopics.includes(focusValue) ? focusValue : undefined;

  if (!process.env.ANTHROPIC_API_KEY) {
    return { error: "ANTHROPIC_API_KEY is missing from .env.local." };
  }

  // Count this generation against the user's daily limit, when it's on. The
  // database does the counting so the limit can't be bypassed from the
  // browser, and it knows who has Premium (no limit: it returns null).
  let remainingToday: number | null | undefined;
  if (DAILY_LIMIT_ENABLED) {
    const { data, error: limitError } = await supabase.rpc("use_generation");
    if (limitError) {
      console.error("Checking the daily limit failed:", limitError);
      return { error: "Couldn't check your daily worksheet limit. Please try again." };
    }
    if (data !== null && data < 0) {
      return {
        limitReached: true,
        remainingToday: 0,
        error: "You've used all of today's free worksheets and lessons.",
      };
    }
    remainingToday = data;
  }

  const meta: WorksheetMeta = { grade, subject, topicId: topic.id, kind, focus };

  try {
    // Slideshow lessons and worksheets each have their own instructions,
    // shape and checks; everything else works the same way.
    const result = isWorksheetKind(kind)
      ? await askClaude({
          system: styleGuide,
          request: buildRequest({ grade, subject, topic, kind, focus }),
          tool: "save_worksheet",
          schema: worksheetJsonSchema(),
          check: (input) => {
            const parsed = parseWorksheet(input);
            if (!("worksheet" in parsed)) return { problem: parsed.problem };
            const problem = checkResourceKind(kind, parsed.worksheet) ?? checkGradeFit(parsed.worksheet, grade, kind);
            return problem ? { problem } : { value: { worksheet: parsed.worksheet } };
          },
        })
      : await askClaude({
          system: slideGuide,
          request: buildDeckRequest({ grade, subject, topic, focus }),
          tool: "save_slides",
          schema: deckJsonSchema(),
          check: (input) => {
            const parsed = parseDeck(input);
            if (!("deck" in parsed)) return { problem: parsed.problem };
            const problem = checkDeck(parsed.deck, grade);
            return problem ? { problem } : { value: { deck: parsed.deck } };
          },
        });

    if (!result) {
      return { error: `The ${resourceKinds[kind].name.toLowerCase()} didn't come out right. Please try again.` };
    }

    const content = "worksheet" in result ? result.worksheet : result.deck;
    // Save it to the signed-in user's worksheets. user_id is filled in by
    // the database, and row-level security makes sure it's theirs.
    const { data: saved, error: saveError } = await supabase
      .from("worksheets")
      .insert({
        title: content.title,
        grade,
        subject,
        topic_id: topic.id,
        style_id: kind,
        content,
      })
      .select("id")
      .single();

    if (saveError) {
      // Still show the resource, just let the user know it wasn't saved.
      // The error's fields are logged one by one, since the dev log shows
      // the whole object as {}.
      console.error(
        `Saving the ${kind} failed: ${saveError.code} ${saveError.message}` +
          (saveError.code === "23514"
            ? ` (the database doesn't accept "${subject}" yet: run the latest files in supabase/migrations)`
            : ""),
      );
    }

    return { ...result, meta, savedId: saved?.id, saveFailed: Boolean(saveError), remainingToday };
  } catch (error) {
    console.error("Generation failed:", error);

    if (error instanceof Anthropic.AuthenticationError) {
      return { error: "The Claude API key in .env.local isn't valid." };
    }
    if (error instanceof Anthropic.APIError) {
      return { error: `Claude API error: ${error.message}` };
    }
    return { error: "Something went wrong making it. Please try again." };
  }
}

// Asks Claude for a resource through a tool, checks the reply, and if it
// isn't usable, tells Claude what was wrong and lets it fix it. Returns
// undefined if it still isn't right after the last attempt.
async function askClaude<T>(options: {
  system: string;
  request: string;
  tool: string;
  schema: object;
  check: (input: unknown) => { value: T } | { problem: string };
}): Promise<T | undefined> {
  const anthropic = new Anthropic(); // reads ANTHROPIC_API_KEY
  const messages: Anthropic.MessageParam[] = [{ role: "user", content: options.request }];
  let problem = "";

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const message = await anthropic.messages.create({
      model: process.env.WORKSHEET_MODEL ?? "claude-haiku-5-5",
      max_tokens: 12000,
      system: options.system,
      tools: [
        {
          name: options.tool,
          description: "Save the finished resource.",
          input_schema: options.schema as Anthropic.Tool.InputSchema,
        },
      ],
      // Forces Claude to reply by calling the tool, so we always get structured data.
      tool_choice: { type: "tool", name: options.tool },
      messages,
    });

    const toolUse = message.content.find((block) => block.type === "tool_use");
    const result = options.check(toolUse?.input);
    problem = "problem" in result ? result.problem : "";
    if (message.stop_reason === "max_tokens") {
      problem = "The resource was too long and got cut off. Make it a little shorter.";
    }
    if ("value" in result && !problem) return result.value;

    console.warn(`Attempt ${attempt} (${options.tool}) was invalid:`, problem);
    if (toolUse) {
      messages.push(
        { role: "assistant", content: message.content },
        {
          role: "user",
          content: [
            {
              type: "tool_result",
              tool_use_id: toolUse.id,
              is_error: true,
              content: `This can't be used yet: ${problem}\nPlease fix it and call ${options.tool} again with the whole resource.`,
            },
          ],
        },
      );
    }
  }

  console.error(`Still invalid after retrying (${options.tool}):`, problem);
  return undefined;
}
