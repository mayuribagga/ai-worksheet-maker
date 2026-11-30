import { describe, expect, it } from "vitest";
import { choicesFrom, defaultChoices, hasChoices } from "./choices";

describe("choicesFrom (pre-filling the worksheet maker from a link)", () => {
  it("uses every choice from a library link", () => {
    expect(
      choicesFrom({ grade: "6", subject: "french-immersion", topic: "le-passe-compose", kind: "quiz", focus: "Avoir ou être?" }),
    ).toEqual({ grade: 6, subject: "french-immersion", topicId: "le-passe-compose", kind: "quiz", focus: "Avoir ou être?", language: "en" });
  });

  it("shows the normal form with no choices", () => {
    expect(choicesFrom({})).toEqual(defaultChoices);
  });

  it("ignores a grade and subject that don't exist", () => {
    expect(choicesFrom({ grade: "99", subject: "nope", topic: "x" })).toEqual(defaultChoices);
  });

  it("starts a subject at its first grade", () => {
    expect(choicesFrom({ subject: "history" })).toMatchObject({ grade: 7, subject: "history", topicId: "" });
  });

  it("starts a grade with its first subject", () => {
    expect(choicesFrom({ grade: "3" })).toMatchObject({ grade: 3, subject: "math" });
  });

  it("drops a topic, kind or focus that doesn't fit", () => {
    expect(choicesFrom({ grade: "8", subject: "geography", topic: "bad", kind: "bad", focus: "bad" })).toEqual({
      grade: 8,
      subject: "geography",
      topicId: "",
      kind: "worksheet",
      focus: "",
      language: "en",
    });
    // Math has no reading comprehension.
    expect(choicesFrom({ grade: "4", subject: "math", topic: "fractions", kind: "reading" }).kind).toBe("worksheet");
  });

  it("keeps French for subjects French Immersion classes learn in French", () => {
    expect(choicesFrom({ grade: "5", subject: "science", lang: "fr" }).language).toBe("fr");
    expect(choicesFrom({ grade: "7", subject: "history", lang: "fr" }).language).toBe("fr");
    // Math and English don't have a language choice.
    expect(choicesFrom({ grade: "5", subject: "math", lang: "fr" }).language).toBe("en");
    expect(choicesFrom({ grade: "5", subject: "english", lang: "fr" }).language).toBe("en");
  });

  it("knows when the address has choices in it", () => {
    expect(hasChoices({})).toBe(false);
    expect(hasChoices({ grade: "4" })).toBe(true);
    expect(hasChoices({ kind: "quiz" })).toBe(false);
  });

  it("treats a repeated parameter as missing", () => {
    expect(choicesFrom({ grade: ["4", "5"], subject: "math" })).toMatchObject({ grade: 1, subject: "math" });
  });
});
