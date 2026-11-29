import type { Deck } from "@/lib/deck";
import { SlideView, type DeckContext } from "./SlideView";

// A preview of a slideshow lesson for the saved list: the title slide on top
// of the first teaching slide, like a small stack of slides.
export function DeckThumbnail({ deck, context }: { deck: Deck; context: DeckContext }) {
  const total = deck.slides.length;
  const behind = deck.slides.findIndex((s, i) => i > 0 && (s.layout === "content" || s.layout === "table" || s.layout === "vocabulary"));
  const second = behind > 0 ? behind : 1;
  return (
    <div aria-hidden className="relative flex aspect-[8.5/11] w-full flex-col justify-center select-none">
      <div className="absolute top-[18%] right-0 left-[8%] rotate-[3deg] overflow-hidden rounded-md shadow-md shadow-violet/10">
        <SlideView slide={deck.slides[second]} context={{ ...context, index: second, total }} />
      </div>
      <div className="relative mt-[22%] mr-[8%] overflow-hidden rounded-md shadow-lg shadow-violet/20">
        <SlideView slide={deck.slides[0]} context={{ ...context, index: 0, total }} />
      </div>
    </div>
  );
}
