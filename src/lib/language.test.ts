import { describe, expect, it } from "vitest";
import { findTopic, resourceLanguage, subjectsForGrade, topicsFor } from "@/data/curriculum";
import { deckLanguage } from "@/components/slides/labels";
import { sheetLanguage } from "@/components/worksheet/labels";
import { buildDeckRequest } from "./deck-prompt";
import { buildRequest } from "./worksheet-prompt";

const fixed = () => 0;

describe("English", () => {
  it("is offered in every grade, with topics from each strand", () => {
    for (const grade of [1, 2, 3, 4, 5, 6, 7, 8]) {
      expect(subjectsForGrade(grade)).toContain("english");
      const strands = new Set(topicsFor(grade, "english").map((t) => t.strand));
      expect(strands.size).toBeGreaterThanOrEqual(3);
    }
  });

  it("asks for phonics with pictures in Grade 1 and essays in Grade 8", () => {
    const g1 = buildRequest({ grade: 1, subject: "english", topic: findTopic(1, "english", "rhyming-and-syllables")!, kind: "worksheet", random: fixed });
    expect(g1).toContain("English (Language) resources");
    expect(g1).toMatch(/picture cards/);
    const g8 = buildRequest({ grade: 8, subject: "english", topic: findTopic(8, "english", "literary-essays")!, kind: "worksheet", random: fixed });
    expect(g8).toMatch(/extended written response/);
    expect(g8).toMatch(/never reproduce copyrighted texts/);
  });
});

describe("French Immersion versions of Science, Social Studies, History and Geography", () => {
  it("are in French only when French is chosen", () => {
    expect(resourceLanguage("science", "fr")).toBe("fr");
    expect(resourceLanguage("science", "en")).toBe("en");
    expect(resourceLanguage("history", undefined)).toBe("en");
    // Language subjects keep their own language, whatever is asked.
    expect(resourceLanguage("french", "en")).toBe("fr");
    expect(resourceLanguage("math", "fr")).toBe("en");
    expect(resourceLanguage("english", "fr")).toBe("en");
    expect(sheetLanguage("geography", "fr")).toBe("fr");
    expect(deckLanguage("social-studies", 3, "fr")).toBe("fr");
  });

  it("ask Claude for everything in French, with French subject vocabulary", () => {
    const topic = findTopic(7, "history", "the-war-of-1812")!;
    const french = buildRequest({ grade: 7, subject: "history", topic, kind: "quiz", language: "fr", random: fixed });
    expect(french).toContain("French Immersion");
    expect(french).toContain("write the whole resource in French");
    expect(french).toContain("la Nouvelle-France");
    const english = buildRequest({ grade: 7, subject: "history", topic, kind: "quiz", language: "en", random: fixed });
    expect(english).not.toContain("French Immersion");
  });

  it("make French slideshow lessons with French goals and notes", () => {
    const topic = topicsFor(5, "science")[0];
    const request = buildDeckRequest({ grade: 5, subject: "science", topic, language: "fr" });
    expect(request).toContain("Nous apprenons à");
    expect(request).toContain("speaker notes in French");
    expect(request).not.toContain("We are learning to");
  });
});
