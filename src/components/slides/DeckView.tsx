import { describeTopic } from "@/data/curriculum";
import type { Deck } from "@/lib/deck";
import { gradeBand } from "@/lib/grade-bands";
import { subjectStyles } from "@/lib/subjects";
import type { WorksheetMeta } from "@/lib/worksheet";
import { TopicTags } from "../TopicTags";
import { SlideDeck } from "./SlideDeck";
import type { DeckContext } from "./SlideView";
import { deckLanguage } from "./labels";

// The settings every slide in a lesson shares.
export function deckContext(meta: Pick<WorksheetMeta, "grade" | "subject" | "topicId">): DeckContext {
  const description = describeTopic(meta.grade, meta.subject, meta.topicId);
  return {
    band: gradeBand(meta.grade),
    lang: deckLanguage(meta.subject, meta.grade),
    footer: `${description.gradeLabel} ${description.subjectName}`,
    spine: subjectStyles[meta.subject].spine,
  };
}

// A slideshow lesson on screen, ready to present.
export function DeckView({ deck, meta, titleAs = "h2" }: { deck: Deck; meta: WorksheetMeta; titleAs?: "h1" | "h2" }) {
  const description = describeTopic(meta.grade, meta.subject, meta.topicId);
  const context = deckContext(meta);
  const Title = titleAs;
  return (
    <article className="animate-sheet-in flex flex-col gap-5">
      <header className="flex flex-col gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <TopicTags subject={meta.subject} description={description} size="sm" />
          <span className="text-sm text-muted">{description.topicName}</span>
        </div>
        <Title lang={context.lang} className="font-display text-3xl font-black tracking-tight text-balance text-ink">
          {deck.title}
        </Title>
        <p className="text-sm text-muted">
          Slideshow lesson, {deck.slides.length} slides with speaker notes
        </p>
      </header>
      <div lang={context.lang}>
        <SlideDeck deck={deck} context={context} />
      </div>
    </article>
  );
}
