import type { Deck, Slide } from "@/lib/deck";
import type { WorksheetMeta } from "@/lib/worksheet";
import { deckContext } from "./DeckView";
import { slideLabels } from "./labels";
import { SlideView } from "./SlideView";

// A lesson laid out for printing as a teacher's handout: two slides to a
// page, each with its speaker notes and, for practice and checks, the answers.
export function PrintableDeck({ deck, meta }: { deck: Deck; meta: WorksheetMeta }) {
  const context = deckContext(meta);
  const labels = slideLabels(context.lang);
  const colon = context.lang === "fr" ? " : " : ": ";
  return (
    <div lang={context.lang} className="mx-auto flex max-w-[7in] flex-col gap-6">
      <h1 className="font-display text-2xl font-black text-ink">{deck.title}</h1>
      {deck.slides.map((slide, i) => (
        <section key={i} className="flex break-inside-avoid flex-col gap-2 [&:nth-of-type(2n)]:break-after-page">
          <div className="overflow-hidden rounded-lg border border-line">
            <SlideView slide={slide} context={{ ...context, index: i, total: deck.slides.length }} />
          </div>
          <p className="text-sm leading-snug text-text">
            <span className="text-orchid-deep">{labels.notes}{colon}</span>
            {slide.notes}
          </p>
          {answersFor(slide) && (
            <p className="text-sm text-text">
              <span className="text-orchid-deep">{labels.answers}{colon}</span>
              {answersFor(slide)}
            </p>
          )}
        </section>
      ))}
    </div>
  );
}

function answersFor(slide: Slide): string | undefined {
  if (slide.layout === "practice") return slide.tasks.map((t, i) => `${i + 1}. ${t.answer}`).join("   ");
  if (slide.layout === "check") return `${"ABCD"[slide.answerIndex]}. ${slide.choices[slide.answerIndex]}. ${slide.explanation}`;
}
