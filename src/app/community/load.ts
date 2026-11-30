import { describeTopic, grades, resourceLanguage, worksheetSubjects, type SubjectId, type TopicDescription } from "@/data/curriculum";
import { isResourceKind, type ResourceKind } from "@/data/resource-kinds";
import { deckContext } from "@/components/slides/DeckView";
import type { DeckContext } from "@/components/slides/SlideView";
import { parseDeck, type Deck } from "@/lib/deck";
import { createClient } from "@/lib/supabase/server";
import { parseWorksheet, type Worksheet } from "@/lib/worksheet";

// RLS only returns shared rows to Premium members (plus each owner's own).

export const PAGE_SIZE = 24;

export type CommunityFilters = {
  q: string;
  grade?: number;
  subject?: SubjectId;
  topic?: string;
  language?: "en" | "fr";
  kind?: ResourceKind;
  page: number;
};

export type CommunityItem = {
  id: string;
  title: string;
  grade: number;
  subject: SubjectId;
  kind: ResourceKind;
  language: "en" | "fr";
  publishedAt: string;
  mine: boolean;
  description: TopicDescription;
  worksheet: Worksheet | null;
  deck: { deck: Deck; context: DeckContext } | null;
};

export function filtersFrom(params: Record<string, string | string[] | undefined>): CommunityFilters {
  const value = (key: string) => (typeof params[key] === "string" ? (params[key] as string).trim() : "");
  const grade = Number(value("grade"));
  const subject = value("subject") as SubjectId;
  const language = value("lang");
  const kind = value("kind");
  const page = Math.max(1, Math.floor(Number(value("page")) || 1));
  return {
    q: value("q").slice(0, 80),
    grade: grades.includes(grade) ? grade : undefined,
    subject: worksheetSubjects.includes(subject) ? subject : undefined,
    topic: value("topic") || undefined,
    language: language === "en" || language === "fr" ? language : undefined,
    kind: isResourceKind(kind) ? kind : undefined,
    page,
  };
}

export async function loadCommunity(filters: CommunityFilters): Promise<{ items: CommunityItem[]; total: number } | { error: string }> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  let query = supabase
    .from("worksheets")
    .select("id, user_id, title, grade, subject, topic_id, style_id, language, content, published_at", { count: "exact" })
    .eq("visibility", "community");
  if (filters.grade) query = query.eq("grade", filters.grade);
  if (filters.subject) query = query.eq("subject", filters.subject);
  if (filters.topic) query = query.eq("topic_id", filters.topic);
  if (filters.language) query = query.eq("language", filters.language);
  if (filters.kind) query = query.eq("style_id", filters.kind);
  if (filters.q) {
    // Strip characters that mean something in PostgREST filter syntax.
    const words = filters.q.replace(/[%_,()*\\]/g, " ").trim();
    if (words) query = query.ilike("title", `%${words}%`);
  }
  const from = (filters.page - 1) * PAGE_SIZE;
  const { data, count, error } = await query.order("published_at", { ascending: false }).range(from, from + PAGE_SIZE - 1);

  if (error) {
    console.error("Loading the community library failed:", error.code, error.message);
    return {
      error:
        error.code === "42703"
          ? "The community library needs the latest database update (supabase/migrations/0008)."
          : "The community library couldn't be loaded. Please refresh to try again.",
    };
  }

  const items = data.map((row): CommunityItem => {
    const subject = row.subject as SubjectId;
    const slides = row.style_id === "slides";
    const parsed = slides ? undefined : parseWorksheet(row.content);
    const parsedDeck = slides ? parseDeck(row.content) : undefined;
    const language = resourceLanguage(subject, row.language);
    return {
      id: row.id,
      title: row.title,
      grade: row.grade,
      subject,
      kind: isResourceKind(row.style_id) ? row.style_id : "worksheet",
      language,
      publishedAt: row.published_at,
      mine: row.user_id === auth?.claims.sub,
      description: describeTopic(row.grade, subject, row.topic_id),
      worksheet: parsed && "worksheet" in parsed ? parsed.worksheet : null,
      deck:
        parsedDeck && "deck" in parsedDeck
          ? { deck: parsedDeck.deck, context: deckContext({ grade: row.grade, subject, topicId: row.topic_id, language }) }
          : null,
    };
  });
  return { items, total: count ?? items.length };
}
