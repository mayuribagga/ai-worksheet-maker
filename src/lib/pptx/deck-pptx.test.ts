import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { deckFixtures } from "@/lib/__fixtures__/decks";
import { fixtures } from "@/lib/__fixtures__/worksheets";
import { deckPptx, pptxFileName } from "./deck-pptx";
import { visualPng } from "./visual-image";

describe("deckPptx", () => {
  it.each(deckFixtures)("makes a PowerPoint file of $name, with answer slides and notes", async ({ deck, meta }) => {
    const file = await deckPptx(deck, meta);
    const zip = await JSZip.loadAsync(file);
    const slides = Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f));
    const reveals = deck.slides.filter((s) => s.layout === "practice" || s.layout === "check").length;
    expect(slides).toHaveLength(deck.slides.length + reveals);
    const notes = Object.keys(zip.files).filter((f) => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(f));
    expect(notes.length).toBe(slides.length);
    const first = await zip.file("ppt/slides/slide1.xml")!.async("string");
    expect(first).toContain(deck.slides[0].layout === "title" ? escapeXml(deck.slides[0].title) : "");
  });

  it("names the file after the grade, subject and topic", () => {
    expect(pptxFileName(deckFixtures[0].meta)).toBe("grade-5-core-french-present-tense-of-er-ir-and-re-verbs-slideshow-lesson.pptx");
  });
});

describe("visualPng", () => {
  it("draws every diagram as a PNG", () => {
    const gallery = fixtures.find((f) => f.name === "Grade 6 diagram gallery")!;
    const visuals = gallery.worksheet.sections.flatMap((s) => s.questions).flatMap((q) => (q.visual ? [q.visual] : []));
    for (const v of [...visuals, { kind: "pictures" as const, groups: [{ picture: "apple" as const, count: 3 }] }]) {
      const png = visualPng(v);
      expect(png.data.startsWith("data:image/png;base64,iVBOR")).toBe(true);
      expect(png.width).toBeGreaterThan(0);
    }
  });
});

function escapeXml(text: string) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/'/g, "&apos;");
}
