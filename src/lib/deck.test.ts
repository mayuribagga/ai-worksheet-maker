import { describe, expect, it } from "vitest";
import { findTopic } from "@/data/curriculum";
import { deckFixtures } from "./__fixtures__/decks";
import { checkDeck, deckJsonSchema, parseDeck, type Deck } from "./deck";
import { buildDeckRequest } from "./deck-prompt";

const french = deckFixtures[0].deck;

function withSlides(deck: Deck, slides: Deck["slides"]): Deck {
  return { ...deck, slides };
}

describe("example decks", () => {
  it.each(deckFixtures)("$name is valid, fits its grade and uses a real topic", ({ meta, deck }) => {
    const result = parseDeck(deck);
    if (!("deck" in result)) throw new Error(result.problem);
    expect(checkDeck(result.deck, meta.grade)).toBeUndefined();
    expect(findTopic(meta.grade, meta.subject, meta.topicId)).toBeDefined();
  });
});

describe("parseDeck", () => {
  it("rejects a quick check whose answer isn't one of the choices", () => {
    const slides = french.slides.map((s) => (s.layout === "check" ? { ...s, answerIndex: 5 } : s));
    expect(parseDeck(withSlides(french, slides))).toEqual({ problem: expect.stringContaining("answerIndex") });
  });

  it("rejects table rows with the wrong number of cells", () => {
    const slides = french.slides.map((s) => (s.layout === "table" ? { ...s, rows: [["je", "parl"]] } : s));
    expect(parseDeck(withSlides(french, slides))).toEqual({ problem: expect.stringContaining("exactly 4 cells") });
  });

  it("checks drawings on slides", () => {
    const slides = french.slides.map((s) =>
      s.layout === "content" ? { ...s, visual: { kind: "fraction" as const, model: "bar" as const, parts: 2, shaded: 3 } } : s,
    );
    expect(parseDeck(withSlides(french, slides))).toEqual({ problem: expect.stringContaining("shade more") });
  });

  it("rejects decks missing speaker notes", () => {
    const [first, ...rest] = french.slides;
    expect("problem" in parseDeck(withSlides(french, [{ ...first, notes: "" }, ...rest]))).toBe(true);
  });
});

describe("checkDeck", () => {
  it("needs the lesson's structure: title, goals, practice and summary", () => {
    expect(checkDeck(withSlides(french, french.slides.slice(1)), 5)).toMatch(/first slide/);
    expect(checkDeck(withSlides(french, french.slides.slice(0, -1)), 5)).toMatch(/last slide/);
    expect(checkDeck(withSlides(french, french.slides.filter((s) => s.layout !== "goals")), 5)).toMatch(/learning goals/);
    expect(
      checkDeck(withSlides(french, french.slides.filter((s) => s.layout !== "practice" && s.layout !== "check")), 5),
    ).toMatch(/practice or quick-check/);
  });

  it("keeps points short for young students", () => {
    const grade2 = deckFixtures[1].deck;
    const long = "Count the coins by starting with the coin that is worth the most and then keep counting on";
    const slides = grade2.slides.map((s) => (s.layout === "summary" ? { ...s, points: [long] } : s));
    expect(checkDeck(withSlides(grade2, slides), 2)).toMatch(/words/);
    // The same point is fine for Grade 8.
    expect(checkDeck(withSlides(grade2, slides), 8) ?? "").not.toMatch(/words/);
  });

  it("asks for pictures on young students' content slides", () => {
    const grade2 = deckFixtures[1].deck;
    const slides = grade2.slides.map((s) => (s.layout === "content" ? { ...s, visual: undefined, picture: undefined } : s));
    expect(checkDeck(withSlides(grade2, slides), 2)).toMatch(/picture or drawing/);
  });

  it("sizes the deck for the grade", () => {
    const short = withSlides(french, [...french.slides.slice(0, 4), french.slides.at(-1)!]);
    expect(checkDeck(short, 8)).toMatch(/slides/);
  });
});

describe("buildDeckRequest", () => {
  it("asks for a lesson that fits the grade and subject", () => {
    const topic = findTopic(5, "french", "present-tense-of-er-ir-and-re-verbs")!;
    const request = buildDeckRequest({ grade: 5, subject: "french", topic });
    expect(request).toContain("Plan a slideshow lesson for Grade 5 Core French.");
    expect(request).toContain("Nous apprenons à");
    expect(request).toContain("speaker notes in English");
    expect(request).toContain("save_slides");
  });

  it("suggests drawings for the topic", () => {
    const topic = findTopic(6, "math", "area-of-composite-shapes")!;
    expect(buildDeckRequest({ grade: 6, subject: "math", topic })).toMatch(/measured shapes/);
  });

  it("has a JSON schema for every slide layout", () => {
    const schema = JSON.stringify(deckJsonSchema());
    for (const layout of ["title", "goals", "question", "content", "vocabulary", "table", "compare", "example", "practice", "check", "summary"]) {
      expect(schema).toContain(`"const":"${layout}"`);
    }
    expect(schema).not.toContain('"oneOf"');
  });
});
