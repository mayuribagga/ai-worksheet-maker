import { z } from "zod";
import { bandProfiles, gradeBand } from "./grade-bands";
import { checkVisual, picture, text, visual } from "./worksheet";

// The shape of a slideshow lesson. Like worksheets, Claude replies in exactly
// this shape (through a tool) and the reply is checked before it's used.
//
// The slide layouts come from the lesson decks Mayuri teaches with: a title
// slide with a picture, learning goals and success criteria, a minds-on
// question, one idea per teaching slide (with pictures, colour-coded tables,
// comparisons, timelines and other drawings), definition slides, worked
// examples, practice the class does together, a quick check and a closing
// summary that leads into the worksheet. Every slide has speaker notes.

const notes = text(
  "Speaker notes for the teacher: what to say, questions to ask the class, and what to listen for. 2 to 5 sentences.",
);
const points = (max: number) => z.array(text("A short point")).min(1).max(max);

const titleSlide = z.object({
  layout: z.literal("title"),
  title: text("The lesson title"),
  subtitle: z.string().optional().describe("One short line under the title, e.g. the big idea"),
  picture: picture.optional(),
  notes,
});

const goalsSlide = z.object({
  layout: z.literal("goals"),
  goals: z.array(text("A learning goal, finishing 'We are learning to…'")).min(1).max(3),
  criteria: z.array(text("A success criterion, finishing 'I can…'")).min(2).max(5),
  notes,
});

const questionSlide = z.object({
  layout: z.literal("question"),
  label: text("What kind of question, e.g. Minds on, Turn and talk, Big question"),
  question: text("An open question that connects the topic to students' lives or what they know"),
  prompts: z.array(text("A sentence starter or hint")).max(3).optional(),
  picture: picture.optional(),
  notes,
});

const contentSlide = z.object({
  layout: z.literal("content"),
  heading: text("The one idea this slide teaches"),
  points: points(6),
  visual: visual.optional().describe("A drawing that shows the idea"),
  picture: picture.optional().describe("A picture that illustrates the idea, when there's no drawing"),
  notes,
});

const vocabularySlide = z.object({
  layout: z.literal("vocabulary"),
  heading: text("e.g. Key words, Vocabulaire, Qu'est-ce que c'est ?"),
  terms: z
    .array(z.object({ term: text("The word"), meaning: text("A short, student-friendly meaning"), picture: picture.optional() }))
    .min(1)
    .max(6),
  notes,
});

const tableSlide = z.object({
  layout: z.literal("table"),
  heading: text("Heading"),
  columns: z.array(text("Column heading")).min(2).max(5),
  rows: z.array(z.array(z.string())).min(1).max(6).describe("Each row has one cell per column"),
  note: z.string().optional().describe("One line under the table"),
  notes,
});

const compareSlide = z.object({
  layout: z.literal("compare"),
  heading: text("Heading"),
  left: z.object({ title: text("Left side title"), points: points(5), picture: picture.optional() }),
  right: z.object({ title: text("Right side title"), points: points(5), picture: picture.optional() }),
  notes,
});

const exampleSlide = z.object({
  layout: z.literal("example"),
  heading: text("e.g. Let's try one together"),
  problem: text("The problem or task"),
  steps: z.array(text("One step of the solution")).min(1).max(6),
  answer: text("The final answer"),
  visual: visual.optional(),
  notes,
});

const practiceSlide = z.object({
  layout: z.literal("practice"),
  heading: text("e.g. Your turn, À toi !"),
  instructions: text("What students do"),
  tasks: z
    .array(
      z.object({
        prompt: text("A short task. Use ___ for a blank to fill in."),
        answer: text("The answer, shown when the teacher reveals it"),
      }),
    )
    .min(1)
    .max(6),
  visual: visual.optional(),
  notes,
});

const quickCheckSlide = z.object({
  layout: z.literal("check"),
  heading: text("e.g. Quick check, Vérifions !"),
  question: text("A multiple-choice question that checks the main idea"),
  choices: z.array(text("A choice")).min(2).max(4),
  answerIndex: z.number().int().min(0).describe("Index of the correct choice"),
  explanation: text("Why it's correct, in one or two sentences"),
  visual: visual.optional(),
  notes,
});

const summarySlide = z.object({
  layout: z.literal("summary"),
  heading: text("e.g. What we learned, Récapitulons"),
  points: points(5),
  exitTicket: z.string().optional().describe("One question students answer before they leave"),
  notes,
});

const slide = z.discriminatedUnion("layout", [
  titleSlide,
  goalsSlide,
  questionSlide,
  contentSlide,
  vocabularySlide,
  tableSlide,
  compareSlide,
  exampleSlide,
  practiceSlide,
  quickCheckSlide,
  summarySlide,
]);

export const deckSchema = z.object({
  title: text("The lesson title"),
  slides: z.array(slide).min(5).max(24),
});

export type Deck = z.infer<typeof deckSchema>;
export type Slide = z.infer<typeof slide>;
export type SlideLayout = Slide["layout"];

export function parseDeck(input: unknown): { deck: Deck } | { problem: string } {
  const result = deckSchema.safeParse(input);
  if (!result.success) {
    return { problem: z.prettifyError(result.error) };
  }
  for (const [i, s] of result.data.slides.entries()) {
    const problem = checkSlide(s);
    if (problem) return { problem: `Slide ${i + 1}: ${problem}` };
  }
  return { deck: result.data };
}

// Things the schema can't express.
function checkSlide(s: Slide): string | undefined {
  if ("visual" in s && s.visual) {
    const problem = checkVisual(s.visual);
    if (problem) return problem;
  }
  switch (s.layout) {
    case "check":
      if (s.answerIndex >= s.choices.length) return "answerIndex must point to one of the choices.";
      return;
    case "table":
      if (s.rows.some((row) => row.length !== s.columns.length)) {
        return `every table row needs exactly ${s.columns.length} cells.`;
      }
      return;
  }
}

// Every piece of text a student reads on a slide, for length checks.
export function slidePoints(s: Slide): string[] {
  switch (s.layout) {
    case "content":
    case "summary":
      return s.points;
    case "compare":
      return [...s.left.points, ...s.right.points];
    case "goals":
      return [...s.goals, ...s.criteria];
    default:
      return [];
  }
}

// The slide's main words, for headings, thumbnails and screen readers.
export function slideHeading(s: Slide): string {
  switch (s.layout) {
    case "title":
      return s.title;
    case "goals":
      return "Learning goals";
    case "question":
      return s.label;
    default:
      return s.heading;
  }
}

// Slides whose answers the teacher reveals.
export function hasAnswers(s: Slide): boolean {
  return s.layout === "practice" || s.layout === "check";
}

const words = (t: string) => t.split(/\s+/).filter(Boolean).length;

// Checks the lesson's structure and that it fits the students' age. There's
// some leeway, since a good lesson doesn't need to hit the numbers exactly.
export function checkDeck(deck: Deck, grade: number): string | undefined {
  const band = gradeBand(grade);
  const profile = bandProfiles[band];
  const { count, pointsPerSlide, wordsPerPoint } = profile.slides;
  const slides = deck.slides;
  const layouts = slides.map((s) => s.layout);

  if (slides.length < count[0] - 2 || slides.length > count[1] + 3) {
    return `it has ${slides.length} slides; for ${profile.label} aim for ${count[0]} to ${count[1]}.`;
  }
  if (layouts[0] !== "title") return "the first slide must be the title slide.";
  if (layouts.filter((l) => l === "title").length > 1) return "only the first slide can be a title slide.";
  if (!layouts.slice(1, 3).includes("goals")) return "the second or third slide must be the learning goals.";
  if (layouts.at(-1) !== "summary") return "the last slide must be the summary.";
  if (!layouts.includes("practice") && !layouts.includes("check")) {
    return "include at least one practice or quick-check slide.";
  }
  const teaching = layouts.filter((l) => ["content", "vocabulary", "table", "compare", "example"].includes(l));
  if (teaching.length < 3) return "include at least 3 teaching slides (content, vocabulary, table, compare or example).";

  for (const [i, s] of slides.entries()) {
    const list = slidePoints(s);
    // Goals slides hold goals and criteria together, so they get more room.
    const most = s.layout === "goals" ? pointsPerSlide + 3 : s.layout === "compare" ? pointsPerSlide * 2 : pointsPerSlide + 1;
    if (list.length > most) {
      return `slide ${i + 1} has ${list.length} points; for ${profile.label} use at most ${most}, and split the rest onto another slide.`;
    }
    const long = list.find((p) => words(p) > wordsPerPoint * 1.6);
    if (long) {
      return `slide ${i + 1} has a point with ${words(long)} words ("${long.slice(0, 40)}…"); for ${profile.label} keep points to about ${wordsPerPoint} words.`;
    }
  }

  // Young children learn from pictures, so most teaching slides need one.
  if (band === "early") {
    const illustrated = slides.filter((s) => s.layout === "content" && (s.picture || s.visual)).length;
    const content = layouts.filter((l) => l === "content").length;
    if (content > 0 && illustrated < Math.ceil(content / 2)) {
      return `most content slides need a picture or drawing for ${profile.label}.`;
    }
  }
}

export function deckJsonSchema() {
  const schema = z.toJSONSchema(deckSchema);
  delete schema.$schema;
  return JSON.parse(JSON.stringify(schema).replaceAll('"oneOf":', '"anyOf":'));
}
