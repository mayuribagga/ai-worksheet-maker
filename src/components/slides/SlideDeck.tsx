"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { hasAnswers, slideHeading, type Deck } from "@/lib/deck";
import { SlideView, type DeckContext } from "./SlideView";
import { slideLabels } from "./labels";

// Presents a slideshow lesson: one slide at a time, with buttons and arrow
// keys to move, answers to reveal, speaker notes, thumbnails and full screen.
export function SlideDeck({ deck, context }: { deck: Deck; context: DeckContext }) {
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState<Set<number>>(() => new Set());
  const [showNotes, setShowNotes] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const thumbsRef = useRef<HTMLOListElement>(null);
  const labels = slideLabels(context.lang);
  const total = deck.slides.length;
  const slide = deck.slides[index];
  const isRevealed = revealed.has(index);

  const go = useCallback((to: number) => setIndex(Math.max(0, Math.min(total - 1, to))), [total]);

  function toggleReveal() {
    setRevealed((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  // Keep the current slide's thumbnail in view.
  useEffect(() => {
    const thumb = thumbsRef.current?.children[index] as HTMLElement | undefined;
    thumb?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [index]);

  useEffect(() => {
    const update = () => setFullscreen(document.fullscreenElement === stageRef.current);
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void stageRef.current?.requestFullscreen();
      stageRef.current?.focus();
    }
  }

  // Arrow keys, Page Up/Down, space, Home and End move through the slides
  // while the slide has focus (including in full screen).
  function onKeyDown(e: KeyboardEvent) {
    const keys: Record<string, () => void> = {
      ArrowRight: () => go(index + 1),
      ArrowDown: () => go(index + 1),
      PageDown: () => go(index + 1),
      " ": () => go(index + 1),
      ArrowLeft: () => go(index - 1),
      ArrowUp: () => go(index - 1),
      PageUp: () => go(index - 1),
      Home: () => go(0),
      End: () => go(total - 1),
    };
    const action = keys[e.key];
    if (action && !e.altKey && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      action();
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div
        ref={stageRef}
        tabIndex={0}
        role="group"
        aria-roledescription="slide"
        aria-label={`Slide ${index + 1} of ${total}: ${slideHeading(slide)}. Use the arrow keys to move between slides.`}
        onKeyDown={onKeyDown}
        className={`group relative overflow-hidden rounded-2xl border-2 border-line bg-white shadow-[0_10px_30px_-12px_rgb(0_74_173/0.3)] outline-offset-4 ${
          fullscreen ? "flex items-center justify-center rounded-none border-0 bg-text" : ""
        }`}
      >
        <div className={fullscreen ? "w-[min(100vw,177.78vh)]" : "w-full"}>
          <SlideView slide={slide} context={{ ...context, index, total }} revealed={isRevealed} />
        </div>
        {fullscreen && (
          <div className="absolute right-4 bottom-4 flex gap-2 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
            {hasAnswers(slide) && (
              <button type="button" onClick={toggleReveal} className="btn-secondary text-sm">
                {isRevealed ? "Hide answer" : "Show answer"}
              </button>
            )}
            <button type="button" onClick={toggleFullscreen} className="btn-secondary text-sm">
              Exit full screen
            </button>
          </div>
        )}
      </div>

      {/* Announces the new slide to screen readers. */}
      <p aria-live="polite" className="sr-only">
        {`Slide ${index + 1} of ${total}: ${slideHeading(slide)}`}
      </p>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => go(index - 1)} disabled={index === 0} className="btn-secondary px-3 text-sm" aria-label="Previous slide">
            <Arrow direction="left" />
          </button>
          <span className="min-w-16 text-center font-display text-sm font-bold text-ink tabular-nums">
            {index + 1} / {total}
          </span>
          <button type="button" onClick={() => go(index + 1)} disabled={index === total - 1} className="btn-secondary px-3 text-sm" aria-label="Next slide">
            <Arrow direction="right" />
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {hasAnswers(slide) && (
            <button type="button" onClick={toggleReveal} aria-pressed={isRevealed} className="btn-secondary text-sm">
              {isRevealed ? "Hide answer" : "Show answer"}
            </button>
          )}
          <button type="button" onClick={() => setShowNotes(!showNotes)} aria-pressed={showNotes} aria-controls="speaker-notes" className="btn-secondary text-sm">
            {showNotes ? "Hide notes" : "Speaker notes"}
          </button>
          <button type="button" onClick={toggleFullscreen} className="btn-primary text-sm">
            <PresentIcon />
            Present
          </button>
        </div>
      </div>

      <div id="speaker-notes" hidden={!showNotes} className="rounded-2xl border-2 border-line bg-paper px-5 py-4">
        <h3 className="text-sm text-orchid-deep">{labels.notes}</h3>
        <p className="mt-1 leading-relaxed text-text">{slide.notes}</p>
      </div>

      <nav aria-label="All slides">
        <ol ref={thumbsRef} className="flex snap-x gap-3 overflow-x-auto px-1 pt-1 pb-3">
          {deck.slides.map((s, i) => (
            <li key={i} className="w-36 shrink-0 snap-start sm:w-40">
              <button
                type="button"
                onClick={() => go(i)}
                aria-current={i === index ? "step" : undefined}
                className={`block w-full overflow-hidden rounded-lg border-2 transition-colors ${
                  i === index ? "border-violet ring-2 ring-violet/30" : "border-line hover:border-lilac"
                }`}
              >
                <span className="sr-only">{`Slide ${i + 1}: ${slideHeading(s)}`}</span>
                <div aria-hidden inert className="pointer-events-none">
                  <SlideView slide={s} context={{ ...context, index: i, total }} />
                </div>
              </button>
            </li>
          ))}
        </ol>
      </nav>
    </div>
  );
}

function Arrow({ direction }: { direction: "left" | "right" }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d={direction === "left" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
    </svg>
  );
}

function PresentIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3.5 4.5h17v11h-17zM12 15.5v4M8.5 19.5h7" />
      <path d="M10 8l4 2-4 2z" fill="currentColor" />
    </svg>
  );
}
