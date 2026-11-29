import { describe, expect, it } from "vitest";
import { samples } from "@/data/samples";
import {
  checkResourceKind,
  matchingOrder,
  parseWorksheet,
  questionCount,
  splitBlanks,
  totalMarks,
  worksheetJsonSchema,
  type Worksheet,
} from "./worksheet";

// A small valid worksheet that each test changes in one way.
function worksheet(): Worksheet {
  return {
    title: "Test sheet",
    instructions: "Answer every question.",
    sections: [
      {
        title: "Part A",
        instructions: "Choose or fill in.",
        questions: [
          { type: "multiple-choice", prompt: "2 + 2 = ?", choices: ["3", "4", "5"], answerIndex: 1, explanation: "Two and two make four.", marks: 1 },
          { type: "fill-in-the-blank", prompt: "Nous ___ (avoir) un chien.", answers: ["avons"], marks: 1 },
          {
            type: "matching",
            prompt: "Match each word.",
            pairs: [
              { term: "chat", match: "cat" },
              { term: "chien", match: "dog" },
              { term: "oiseau", match: "bird" },
            ],
            marks: 3,
          },
        ],
      },
    ],
  };
}

function problemOf(input: unknown): string {
  const result = parseWorksheet(input);
  return "problem" in result ? result.problem : "";
}

describe("parseWorksheet", () => {
  it("accepts a valid worksheet", () => {
    expect(parseWorksheet(worksheet())).toHaveProperty("worksheet");
  });

  it("accepts every home page sample", () => {
    for (const sample of samples) {
      expect(parseWorksheet(sample.worksheet), sample.id).toHaveProperty("worksheet");
    }
  });

  it("turns an old five-question worksheet into one multiple-choice section", () => {
    const old = {
      title: "Old sheet",
      instructions: "Fill in the circle.",
      questions: [{ prompt: "Pick B", choices: ["A", "B", "C", "D"], answerIndex: 1, explanation: "B is right." }],
    };
    const result = parseWorksheet(old);
    if (!("worksheet" in result)) throw new Error(result.problem);
    expect(result.worksheet.sections).toHaveLength(1);
    expect(result.worksheet.sections[0].questions[0]).toMatchObject({ type: "multiple-choice", answerIndex: 1, marks: 1 });
  });

  it("rejects data that isn't a worksheet", () => {
    expect(problemOf(null)).not.toBe("");
    expect(problemOf({ title: "No sections" })).not.toBe("");
  });

  it("rejects an answer that points past the last choice", () => {
    const sheet = worksheet();
    Object.assign(sheet.sections[0].questions[0], { answerIndex: 3 });
    expect(problemOf(sheet)).toMatch(/question 1: answerIndex/);
  });

  it("rejects duplicate choices, ignoring case and spaces", () => {
    const sheet = worksheet();
    Object.assign(sheet.sections[0].questions[0], { choices: ["4", " 4 ", "5"] });
    expect(problemOf(sheet)).toMatch(/duplicate choices/);
  });

  it("rejects a fill-in-the-blank whose blanks and answers don't match", () => {
    const sheet = worksheet();
    Object.assign(sheet.sections[0].questions[1], { answers: ["avons", "extra"] });
    expect(problemOf(sheet)).toMatch(/1 blank\(s\) but 2 answer\(s\)/);

    Object.assign(sheet.sections[0].questions[1], { prompt: "No blank here.", answers: ["x"] });
    expect(problemOf(sheet)).toMatch(/needs a blank/);
  });

  it("rejects matching pairs that repeat", () => {
    const sheet = worksheet();
    Object.assign(sheet.sections[0].questions[2], {
      pairs: [
        { term: "chat", match: "cat" },
        { term: "Chat", match: "dog" },
        { term: "oiseau", match: "bird" },
      ],
    });
    expect(problemOf(sheet)).toMatch(/must be different/);
  });

  it("rejects a table row with the wrong number of cells", () => {
    const sheet = worksheet();
    sheet.sections[0].stimulus = { kind: "table", title: "Data", columns: ["A", "B"], rows: [["1", "2"], ["3"]] };
    expect(problemOf(sheet)).toMatch(/exactly 2 cells/);
  });
});

describe("worksheet helpers", () => {
  it("splits a prompt around its blanks", () => {
    expect(splitBlanks("Je ___ content et tu _____ triste.")).toEqual(["Je ", " content et tu ", " triste."]);
    expect(splitBlanks("No blanks")).toEqual(["No blanks"]);
  });

  it("orders matching answers the same way every time and finds each letter", () => {
    const pairs = [
      { term: "chat", match: "cat" },
      { term: "chien", match: "dog" },
      { term: "oiseau", match: "bird" },
    ];
    const { right, letterFor } = matchingOrder(pairs);
    expect(right).toEqual(["bird", "cat", "dog"]);
    expect(pairs.map((p) => letterFor(p.match))).toEqual(["B", "C", "A"]);
  });

  it("adds up marks and questions", () => {
    expect(totalMarks(worksheet())).toBe(5);
    expect(questionCount(worksheet())).toBe(3);
  });

  it("builds a tool schema with no unsupported keys", () => {
    const schema = JSON.stringify(worksheetJsonSchema());
    expect(schema).not.toContain('"$schema"');
    expect(schema).not.toContain('"oneOf"');
    expect(schema).toContain('"anyOf"');
  });
});

describe("checkResourceKind", () => {
  it("requires a passage for reading comprehension", () => {
    expect(checkResourceKind("reading", worksheet())).toMatch(/reading passage/);
    const sheet = worksheet();
    sheet.sections[0].stimulus = { kind: "passage", title: "Le texte", paragraphs: ["Il était une fois…"] };
    expect(checkResourceKind("reading", sheet)).toBeUndefined();
  });

  it("requires four sections for a unit test", () => {
    expect(checkResourceKind("test", worksheet())).toMatch(/exactly 4 sections/);
    const sheet = worksheet();
    sheet.sections = [0, 1, 2, 3].map(() => worksheet().sections[0]);
    expect(checkResourceKind("test", sheet)).toBeUndefined();
  });

  it("requires notes for study notes and practice", () => {
    expect(checkResourceKind("notes", worksheet())).toMatch(/study notes/);
    expect(checkResourceKind("practice", worksheet())).toMatch(/study notes/);
    expect(checkResourceKind("worksheet", worksheet())).toBeUndefined();
  });
});
