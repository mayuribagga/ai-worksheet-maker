import { describe, expect, it } from "vitest";
import { samples } from "@/data/samples";
import { blankNote, blankQuestion, blankSection, findEditProblem, questionTypes, tidyWorksheet } from "./worksheet-edit";
import type { Worksheet } from "./worksheet";

const sample = samples.find((s) => s.id === "math")!.worksheet;
const copy = (): Worksheet => structuredClone(sample);

describe("findEditProblem", () => {
  it("accepts an unchanged worksheet", () => {
    expect(findEditProblem(copy())).toBeUndefined();
  });

  it("says which field is empty, and where", () => {
    const w = copy();
    w.title = "";
    expect(findEditProblem(w)).toBe("The worksheet: the title can't be empty.");
    const w2 = copy();
    w2.sections[1].questions[0] = blankQuestion("multiple-choice");
    expect(findEditProblem(w2)).toBe("Section 2, question 1: the question can't be empty.");
  });

  it("catches blanks without answers", () => {
    const w = copy();
    w.sections[0].questions[0] = { type: "fill-in-the-blank", prompt: "3 + 4 = ___ and 5 + 5 = ___", answers: ["7"], marks: 2 };
    expect(findEditProblem(w)).toMatch(/Section 1, question 1: .*2 blank/);
  });

  it("explains that a section needs a question", () => {
    const w = copy();
    w.sections[0].questions = [];
    expect(findEditProblem(w)).toMatch(/at least one question/);
  });
});

describe("new content", () => {
  it("adds every question type, which is valid once filled in", () => {
    for (const { type } of questionTypes) {
      const q = blankQuestion(type);
      let n = 0;
      const filled = JSON.parse(JSON.stringify(q), (key, value) => (value === "" ? `Text ${++n} for ${key || "item"}` : value));
      if (filled.type === "fill-in-the-blank") filled.prompt = "2 + 2 = ___";
      const w = copy();
      w.sections[0].questions.push(filled);
      expect(findEditProblem(w), type).toBeUndefined();
    }
  });

  it("starts new sections and notes ready to fill in", () => {
    const w = copy();
    w.sections.push(blankSection());
    expect(findEditProblem(w)).toMatch(/question can't be empty/);
    w.notes = [blankNote()];
    expect(findEditProblem(w)).toMatch(/Note 1: the heading can't be empty/);
  });
});

describe("tidyWorksheet", () => {
  it("trims spaces so a field with only spaces counts as empty", () => {
    const w = copy();
    w.title = "   ";
    w.instructions = "  Do your best.  ";
    const tidied = tidyWorksheet(w);
    expect(tidied.instructions).toBe("Do your best.");
    expect(findEditProblem(tidied)).toMatch(/title can't be empty/);
  });
});
