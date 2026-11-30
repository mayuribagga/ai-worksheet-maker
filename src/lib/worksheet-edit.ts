import { parseWorksheet, worksheetSchema, type NoteBlock, type Question, type Section, type Worksheet } from "./worksheet";

// Helpers for editing a worksheet by hand: blank questions and sections to
// add, and checks that explain what to fix in plain words.

export const questionTypes: { type: Question["type"]; name: string }[] = [
  { type: "multiple-choice", name: "Multiple choice" },
  { type: "true-false", name: "True or false" },
  { type: "fill-in-the-blank", name: "Fill in the blank" },
  { type: "matching", name: "Matching" },
  { type: "short-answer", name: "Short answer" },
  { type: "long-answer", name: "Long answer" },
  { type: "show-your-work", name: "Show your work" },
];

export function blankQuestion(type: Question["type"]): Question {
  switch (type) {
    case "multiple-choice":
      return { type, prompt: "", choices: ["", "", ""], answerIndex: 0, explanation: "", marks: 1 };
    case "true-false":
      return { type, statement: "", answer: true, explanation: "", marks: 1 };
    case "fill-in-the-blank":
      return { type, prompt: "", answers: [""], marks: 1 };
    case "matching":
      return {
        type,
        prompt: "Match each term with its meaning.",
        pairs: [
          { term: "", match: "" },
          { term: "", match: "" },
          { term: "", match: "" },
        ],
        marks: 3,
      };
    case "short-answer":
      return { type, prompt: "", lines: 3, answer: "", marks: 2 };
    case "long-answer":
      return { type, prompt: "", lines: 8, answer: "", marks: 4 };
    case "show-your-work":
      return { type, prompt: "", answer: "", solution: [""], marks: 2 };
  }
}

export function blankSection(): Section {
  return { title: "New section", instructions: "Answer the questions.", questions: [blankQuestion("short-answer")] };
}

export function blankNote(): NoteBlock {
  return { heading: "", points: [""] };
}

// Plain names for the fields in the worksheet's shape.
const fieldNames: Record<string, string> = {
  title: "the title",
  instructions: "the instructions",
  heading: "the heading",
  prompt: "the question",
  statement: "the statement",
  explanation: "the explanation",
  answer: "the answer",
  answers: "an answer",
  choices: "a choice",
  pairs: "a matching pair",
  term: "a term",
  match: "a match",
  definition: "a definition",
  solution: "a solution step",
  points: "a point",
  paragraphs: "a paragraph",
  words: "a word",
  columns: "a column heading",
  rows: "a table row",
  keyTerms: "a key term",
  example: "the example",
  marks: "the marks",
  lines: "the number of answer lines",
};

// "Section 2, question 3"
function where(path: PropertyKey[]): string {
  const parts: string[] = [];
  for (let i = 0; i < path.length; i++) {
    const key = path[i];
    const next = path[i + 1];
    if (key === "sections" && typeof next === "number") parts.push(`Section ${next + 1}`);
    if (key === "questions" && typeof next === "number") parts.push(`question ${next + 1}`);
    if (key === "notes" && typeof next === "number") parts.push(`Note ${next + 1}`);
    if (key === "stimulus") parts.push("the reading or table");
  }
  return parts.length ? parts.join(", ") : "The worksheet";
}

function fieldOf(path: PropertyKey[]): string {
  for (let i = path.length - 1; i >= 0; i--) {
    const key = path[i];
    if (typeof key === "string" && fieldNames[key]) return fieldNames[key];
  }
  return "a field";
}

// What's wrong with an edited worksheet, in words a teacher understands,
// or undefined if it's ready to save.
export function findEditProblem(input: unknown): string | undefined {
  const result = worksheetSchema.safeParse(input);
  if (!result.success) {
    const issue = result.error.issues[0];
    const field = fieldOf(issue.path);
    const place = where(issue.path);
    if (issue.code === "too_small") {
      if (issue.origin === "string") return `${place}: ${field} can't be empty.`;
      if (issue.origin === "array") {
        const key = issue.path.at(-1);
        if (key === "questions") return `${place}: a section needs at least one question. Delete the section instead.`;
        if (key === "sections") return "A worksheet needs at least one section.";
        return `${place}: add at least ${issue.minimum} ${field === "a field" ? "items" : field.replace(/^an? /, "") + "s"}.`;
      }
      if (issue.origin === "number") return `${place}: ${field} must be at least ${issue.minimum}.`;
    }
    if (issue.code === "too_big") {
      if (issue.origin === "array") return `${place}: there are too many of ${field.replace(/^an? /, "")}s (at most ${issue.maximum}).`;
      if (issue.origin === "number") return `${place}: ${field} can be at most ${issue.maximum}.`;
    }
    return `${place}: check ${field}.`;
  }
  const parsed = parseWorksheet(result.data);
  return "problem" in parsed ? parsed.problem : undefined;
}

// Removes stray spaces at the start and end of every piece of text, so a
// field with only spaces counts as empty.
export function tidyWorksheet(worksheet: Worksheet): Worksheet {
  return JSON.parse(JSON.stringify(worksheet), (_key, value) => (typeof value === "string" ? value.trim() : value));
}
