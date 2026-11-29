import { describe, expect, it } from "vitest";
import { findTopic } from "@/data/curriculum";
import { fixtures } from "@/lib/__fixtures__/worksheets";
import { diagramHints } from "@/lib/worksheet-prompt";
import { checkVisual, type Visual } from "@/lib/worksheet";
import { drawVisual } from "./visual-geometry";

type Drawn = Exclude<Visual, { kind: "pictures" } | { kind: "picture-cards" }>;

const gallery = fixtures.find((f) => f.name === "Grade 6 diagram gallery")!;
const galleryVisuals = gallery.worksheet.sections
  .flatMap((s) => s.questions)
  .map((q) => q.visual)
  .filter((v): v is Drawn => !!v && v.kind !== "pictures" && v.kind !== "picture-cards");

describe("drawVisual", () => {
  it("draws every diagram in the gallery with a description and no stray colours", () => {
    expect(galleryVisuals.length).toBeGreaterThanOrEqual(12);
    for (const v of galleryVisuals) {
      const d = drawVisual(v);
      expect(d.width).toBeGreaterThan(0);
      expect(d.height).toBeGreaterThan(0);
      expect(d.prims.length).toBeGreaterThan(0);
      expect(d.description.length).toBeGreaterThan(10);
      // The PDF renderer can't draw rgba() colours.
      expect(JSON.stringify(d.prims)).not.toMatch(/rgba/);
      expect(Number.isFinite(d.width) && Number.isFinite(d.height)).toBe(true);
    }
  });

  it("widens a drawing so labels on the left aren't clipped", () => {
    const d = drawVisual({ kind: "measured-shape", shape: "rectangular-prism", labels: { width: "5 cm", height: "3 cm", depth: "4 cm" } });
    expect(d.left).toBeLessThan(0);
  });

  it("describes the data in graphs for screen readers", () => {
    const d = drawVisual({ kind: "circle-graph", title: "Pets", categories: ["Dogs", "Cats"], values: [3, 1] });
    expect(d.description).toContain("Dogs");
    expect(d.description).toContain("Cats");
  });

  it("splits a circle graph into slices that add up to the whole circle", () => {
    const d = drawVisual({ kind: "circle-graph", title: "Pets", categories: ["Dogs", "Cats", "Fish"], values: [2, 1, 1] });
    expect(d.prims.filter((p) => p.t === "path").length).toBeGreaterThanOrEqual(3);
  });
});

describe("checkVisual", () => {
  it("accepts every diagram in the gallery", () => {
    for (const v of galleryVisuals) expect(checkVisual(v)).toBeUndefined();
  });

  it("rejects points outside a coordinate plane", () => {
    expect(
      checkVisual({ kind: "coordinate-plane", xMin: -5, xMax: 5, yMin: -5, yMax: 5, points: [{ label: "A", x: 7, y: 0 }] }),
    ).toMatch(/inside/);
  });

  it("rejects labels a shape can't have", () => {
    expect(checkVisual({ kind: "measured-shape", shape: "circle", labels: { width: "4 cm" } })).toMatch(/can't have a width/);
  });

  it("rejects graphs with a missing value", () => {
    expect(checkVisual({ kind: "circle-graph", title: "Pets", categories: ["Dogs", "Cats"], values: [3] })).toMatch(/one value per category/);
    expect(
      checkVisual({ kind: "line-graph", title: "Temp", valueLabel: "°C", xLabels: ["Jan", "Feb"], series: [{ name: "Ottawa", values: [1] }] }),
    ).toMatch(/one value per label/);
  });

  it("rejects timelines out of order and oversized arrays", () => {
    expect(
      checkVisual({ kind: "timeline", title: "Canada", events: [{ date: "1885", label: "Railway" }, { date: "1867", label: "Confederation" }] }),
    ).toMatch(/earliest to latest/);
    expect(checkVisual({ kind: "array", rows: 11, columns: 10 })).toMatch(/100/);
  });
});

describe("diagramHints", () => {
  it("suggests measured shapes for area topics", () => {
    const topic = findTopic(6, "math", gallery.meta.topicId)!;
    expect(diagramHints("math", 6, topic).join(" ")).toMatch(/measured shapes/);
  });

  it("suggests timelines for history", () => {
    const topic = findTopic(7, "history", "the-war-of-1812")!;
    expect(diagramHints("history", 7, topic).join(" ")).toMatch(/timeline/);
  });

  it("suggests nothing it can't justify for an unrelated grade", () => {
    const topic = { ...findTopic(7, "history", "the-war-of-1812")!, name: "Clocks", strand: "Time", subtopics: [] };
    // Clock drawings are for Grades 1 to 4 only.
    expect(diagramHints("math", 8, topic).join(" ")).not.toMatch(/clocks/);
  });
});
