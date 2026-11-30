import { courseFor, isBilingualSubject, subjectNames, type Language, type Topic } from "@/data/curriculum";
import { resourceKinds, type WorksheetKind } from "@/data/resource-kinds";
import type { SubjectId } from "@/data/subjects";
import { bandProfiles, gradeBand, type GradeBand } from "./grade-bands";
import { pictureNames } from "./pictures";
import { pickBlueprint, pickGenre } from "./worksheet-blueprints";

export const drawingGuide = `- pictures: groups of pictures to count, add (+) or take away (−). One picture with count 1 works as a simple illustration.
- picture-cards: pictures with their words, for vocabulary and sorting. A card without a word leaves a line for students to write it.
- ten-frame: counters in a ten-frame (up to 20).
- array: rows and columns of dots or pictures, for multiplication and division.
- base-ten: hundreds, tens and ones blocks, for place value.
- coins: Canadian coins and bills, for counting money and making change.
- number-line: with marked points, or blank labels to fill in.
- fraction: a bar or circle split into equal parts, some shaded.
- shapes: 2D shapes to name, sort or compare.
- measured-shape: a rectangle, square, triangle, right triangle, parallelogram, trapezoid, circle, rectangular prism or cylinder with its measurements labelled (use "?" for the one to find).
- angle: an angle to measure or classify, with or without its measure.
- coordinate-plane: a grid with axes and plotted points (optionally joined into a shape); leave points empty for students to plot.
- clock: an analog clock showing a time.
- bar-graph, line-graph and circle-graph: data for reading, comparing and interpreting.
- grid-map: a lettered and numbered grid with places, pictures and an optional compass.
- timeline: dated events in order, with blank labels for students to fill in if you like. Also works for verb tenses (hier, aujourd'hui, demain).
- venn: two overlapping circles to compare, with blank spaces allowed.
- flow: steps joined by arrows, in a chain (causes and consequences, a process) or a cycle (water cycle, life cycle).
Every drawing must match its question exactly: the numbers, labels and answer must agree. Only use a drawing when it helps the student understand or answer; never decorate. Never mention a drawing, map or picture that you didn't include.

Pictures you can use (use these names exactly): ${pictureNames.join(", ")}.`;

// Based on a review of worksheets Mayuri uses with her students. It describes
// their qualities in general terms; none of their content is reused.
export const styleGuide = `You write classroom resources for Ontario elementary students that follow the Ontario curriculum. They should read like materials an experienced Ontario teacher designed for one specific grade, not like generic quiz questions. A tutor or teacher should feel comfortable handing it to a student as is.

What good resources do:
- Fit one grade exactly. Every choice (words, sentence length, numbers, how much to read and write, how hard the thinking is, how the page looks) follows the student profile you're given. A Grade 1 page and a Grade 8 page on a similar topic look and read completely differently.
- Open with something to work from when it helps: a picture, a drawing, a short passage, a data table, a rule box or a worked example. Questions then ask students to use it.
- Group questions into clearly titled sections that build from easier to harder.
- Write instructions to the student, specific to the task: say exactly what to do.
- Give students enough context to understand each question without outside help, but nothing they don't need.
- Mix question types. Avoid long runs of the same type, and avoid questions that can be answered without knowing the topic.
- Give each question marks that match the effort it takes.
- Give written answers enough lines for the answer you expect at that grade.
- Use real Canadian and Ontario contexts, names (from many backgrounds) and places, metric units and Canadian spelling.
- Every answer in the key must be correct and complete enough for a parent or tutor to mark with. Check every fact and calculation.

Drawings you can add (the site draws them accurately from your numbers; set "visual" on a question, or use a "visual" stimulus for a whole section):
${drawingGuide}
Matching pairs can also show a picture beside each term.`;

// Number sizes students work with in each grade (Ontario Mathematics, 2020).
export const mathNumbers: Record<number, string> = {
  1: "whole numbers to 50, adding and subtracting within 20",
  2: "whole numbers to 200, adding and subtracting to 100",
  3: "whole numbers to 1,000",
  4: "whole numbers to 10,000 and decimal tenths",
  5: "whole numbers to 100,000 and decimals to hundredths",
  6: "whole numbers to 1,000,000, decimals to thousandths and integers",
  7: "rational numbers, including integers, fractions, decimals and percents",
  8: "rational numbers, powers and square roots, and scientific notation",
};

function subjectGuide(subject: SubjectId, grade: number, band: GradeBand): string {
  switch (subject) {
    case "math":
      return [
        "Math resources:",
        `- Use numbers that suit Grade ${grade}: ${mathNumbers[grade]}. Never go beyond the grade.`,
        band === "early"
          ? "- Make most questions concrete with drawings: pictures to count, ten-frames, number lines and shapes. Story problems are one sentence about familiar things. Answers go in boxes (fill-in-the-blank) or short show-your-work."
          : band === "primary"
            ? "- Mix direct practice, drawings (number lines, fraction models, bar graphs, clocks) and short story problems. Include one question that asks students to explain their thinking in a sentence."
            : band === "junior"
              ? "- Include skill practice, multi-step word problems in Canadian contexts, a question that uses a table or graph, and one that asks students to explain their reasoning or find a mistake."
              : "- Include multi-step and non-routine problems, data or algebraic reasoning, and questions that ask students to justify, generalize or evaluate a strategy.",
        "- Use show-your-work questions for calculations, with a step-by-step solution in the answer key.",
        "- Check every calculation twice.",
      ].join("\n");

    case "english":
      return [
        "English (Language) resources, following the Ontario Language curriculum (2023):",
        band === "early"
          ? "- Build phonics and word work around pictures: picture cards to name, sort by sound, rhyme or count syllables, and fill-ins with a word bank. Reading is a few short, decodable sentences about familiar things. Writing is one complete sentence with a capital letter and a period."
          : band === "primary"
            ? "- Mix word work (prefixes, suffixes, parts of speech) with a short original text to read, questions about characters, main idea and inferences, and a short paragraph to write."
            : band === "junior"
              ? "- Use an original passage (story, article or poem) that students read closely, with questions that ask for evidence from the text, a grammar or word-study section with a rule box, and a written response with success criteria."
              : "- Use a rich original text or excerpt to analyze (theme, characterization, author's craft, argument and bias), precise grammar and punctuation practice, and an extended written response (literary paragraph or argument) with clear success criteria.",
        "- Write every passage yourself; never reproduce copyrighted texts. Public-domain texts (such as Shakespeare) may be quoted.",
        "- For grammar and conventions, start with a rule box that gives the rule and examples, then practice, then use it in the student's own writing.",
        "- Include diverse authors' perspectives and contexts, including First Nations, Métis and Inuit voices, accurately and respectfully.",
      ].join("\n");

    case "french": {
      const instructionLanguage =
        grade <= 3
          ? "Write instructions in simple English with the key French words; students at this level are just starting French."
          : grade <= 5
            ? "Write instructions in simple French, each followed by a short English translation in brackets."
            : grade === 6
              ? "Write instructions in simple French; add an English hint in brackets only for new words."
              : "Write everything students read in French.";
      return [
        "Core French resources:",
        `- ${instructionLanguage}`,
        "- Use correct French with all accents and French punctuation spacing (a space before : ; ! ?).",
        "- Write explanations in the answer key in English, so parents and tutors can follow them.",
        "- Stay within what Core French students at this grade know: vocabulary around one theme and the grammar of this topic, in short sentences. Core French students have about 40 minutes of French a day.",
        band === "early" || band === "primary"
          ? "- Use picture cards and matching with pictures for vocabulary, a word bank for fill-ins, and very short sentences."
          : "- Use conjugation, fill-ins with the word in brackets, error correction, building sentences from given words and a short written response, not translation drills.",
        "- For grammar topics, start the first section with a rule box that states the rule and gives one or two examples.",
      ].join("\n");
    }

    case "french-immersion":
      return [
        "French Immersion resources:",
        "- Write the whole resource in French, including the title, instructions, questions, answers and explanations. Use correct grammar, accents and French punctuation spacing (a space before : ; ! ?).",
        "- Immersion students learn other subjects in French, so the French should be close to what a francophone student of the same grade reads.",
        band === "early"
          ? "- Keep sentences very short and concrete. Use pictures with words, sounds and syllables, and word banks. Instructions use simple verbs: Colorie, Encercle, Relie, Écris, Dessine, Compte."
          : band === "primary"
            ? "- Use short texts, word families, simple grammar practice (déterminants, accord, présent) and short written answers."
            : band === "junior"
              ? "- Use a rule box for grammar, then conjugation, error correction (phrases à corriger) and a written application. For reading, ask for inferences and evidence from the text."
              : "- Use rich texts and expect structured written responses (paragraphs with arguments and evidence), precise grammar terms and complex sentences.",
      ].join("\n");

    case "social-studies":
      return [
        "Social Studies resources:",
        band === "early"
          ? "- Start from the child's own world (family, school, neighbourhood). Use picture cards and simple grid maps with pictures; questions ask children to look, sort, match and say one thing about themselves."
          : "- Mix knowledge questions (matching key terms, true or false) with thinking questions about cause and consequence, perspective and significance.",
        band === "early" ? "" : "- Include something to analyze: a short original passage, a table of facts, or a grid map.",
        "- For maps beyond a grid map, give students the information in the question or a table, or ask them to use an atlas.",
        "- Present Indigenous peoples, histories and perspectives accurately and respectfully, using current terms (First Nations, Métis, Inuit) and specific nations where relevant.",
      ]
        .filter(Boolean)
        .join("\n");

    case "history":
      return [
        "History resources:",
        "- Use historical thinking: cause and consequence, continuity and change, historical perspective and historical significance.",
        "- Include source analysis: an original passage written in the style of a primary source from the period (a letter, diary entry, petition or newspaper notice), clearly labelled as an illustrative example, with questions about who wrote it, why and what it shows.",
        "- Include a matching activity for key people, events and terms, and at least one longer response that asks students to take and support a position.",
        "- Present Indigenous peoples, histories and perspectives accurately and respectfully, using current terms and specific nations where relevant. Dates and facts must be accurate.",
      ].join("\n");

    case "geography":
      return [
        "Geography resources:",
        "- Use the geographic inquiry process and the concepts of spatial significance, patterns and trends, interrelationships and geographic perspective.",
        "- Include data to analyze, such as population, density, climate or development indicators by country or region, in a table or bar graph. Use real, rounded figures with the year and source (e.g. Statistics Canada 2021, World Bank 2022), or say they are illustrative.",
        "- For real-world maps, give the information students need in a table or ask them to use an atlas. A grid map works for location and direction skills.",
        "- Include questions that compare places, explain patterns and suggest sustainable solutions.",
      ].join("\n");

    case "science":
      return "Science resources:\n- Mix vocabulary, understanding and application questions, including one about an investigation or a real-world connection.";

    default:
      return "";
  }
}

// Which drawings suit a topic, from words in its name, strand and subtopics.
// Each rule lists drawings for a range of grades.
const diagramRules: { pattern: RegExp; grades: [number, number]; subjects?: SubjectId[]; drawings: string }[] = [
  { pattern: /fraction/i, grades: [1, 8], drawings: "fraction models (bars and circles) and number lines" },
  { pattern: /multipl|division|equal groups|arrays?\b|sharing/i, grades: [2, 5], drawings: "arrays and picture groups" },
  { pattern: /place value|numbers to|tens and ones|counting to|comparing and ordering/i, grades: [1, 4], drawings: "base-ten blocks and number lines" },
  { pattern: /adding|subtracting|addition|subtraction/i, grades: [1, 3], drawings: "picture groups, ten-frames and number lines" },
  { pattern: /coins|money|change|costs|purchases|payment/i, grades: [1, 5], drawings: "Canadian coins and bills" },
  { pattern: /time|clock|calendar/i, grades: [1, 4], subjects: ["math"], drawings: "clocks" },
  { pattern: /integers|decimal|rational|number line|skip count/i, grades: [3, 8], drawings: "number lines" },
  { pattern: /area|perimeter|volume|surface area|circumference|circles|pythagorean|composite shapes/i, grades: [3, 8], drawings: "measured shapes with labelled dimensions" },
  { pattern: /angle/i, grades: [3, 8], drawings: "angles to measure or classify" },
  { pattern: /cartesian|coordinate|quadrant|transformation|dilation|translation|reflection|rotation|linear relation|scatter/i, grades: [5, 8], drawings: "coordinate planes with plotted points or shapes" },
  { pattern: /position|location|direction|maps?\b/i, grades: [1, 4], drawings: "grid maps with a compass" },
  { pattern: /2d shapes|polygon|quadrilateral|triangles|symmetry|3d objects/i, grades: [1, 6], drawings: "shapes" },
  { pattern: /data|graph|tally|survey|central tendency|mean|median|mode|probability|histogram/i, grades: [1, 8], subjects: ["math"], drawings: "bar graphs (and line or circle graphs in older grades)" },
  { pattern: /circle graph/i, grades: [6, 8], drawings: "circle graphs" },
  { pattern: /coding|pattern/i, grades: [1, 8], subjects: ["math"], drawings: "flow charts for steps and number lines or arrays for patterns" },
  { pattern: /climate|weather|population|density|life expectancy|birth rate|quality of life|trade|economic/i, grades: [2, 8], drawings: "bar graphs, line graphs (e.g. climate graphs) and circle graphs of real data" },
  { pattern: /resources|sustainab|environment|water|ecosystem|stewardship/i, grades: [2, 8], drawings: "cycle and flow diagrams" },
  { pattern: /cause|consequence|conflict|rebellion|war|resistance|confederation|change/i, grades: [4, 8], drawings: "timelines and cause-and-consequence flow charts" },
  { pattern: /histor|early societ|communities in canada|new france|1[789]\d\d|indian act|treat|residential|immigration|settlement|exploration|fur trade/i, grades: [3, 8], drawings: "timelines of dated events" },
  { pattern: /then and now|traditions|past|compare|similarit|differen|needs and wants/i, grades: [1, 8], drawings: "Venn diagrams and picture cards to sort" },
  { pattern: /community|neighbourhood|local|regions|provinces|landforms|physical/i, grades: [1, 6], subjects: ["social-studies"], drawings: "grid maps with pictures" },
  { pattern: /pass[ée] compos[ée]|imparfait|futur|temps|tense|conditionnel|plus-que-parfait/i, grades: [4, 8], drawings: "a timeline of past, present and future (hier, aujourd'hui, demain)" },
  { pattern: /beginning, middle|sequenc|plot|recount|instructions|narrative|short stor/i, grades: [1, 8], subjects: ["english"], drawings: "flow charts for the order of events or steps (beginning, middle and end; first, next, last)" },
  { pattern: /rhym|syllable|vowel|letter|digraph|blend|word famil|plural|compound|high-frequency|naming words/i, grades: [1, 3], subjects: ["english"], drawings: "picture cards with the words, or blank cards for students to write the word" },
  { pattern: /character|perspective|point of view|comparing two/i, grades: [2, 8], subjects: ["english"], drawings: "Venn diagrams to compare characters, texts or perspectives" },
  { pattern: /food|animals|clothing|colours|family|weather|numbers|classroom|school|sports|body|community|places|transport|vocabulary|vocabulaire|nourriture|vêtements/i, grades: [1, 6], subjects: ["french", "french-immersion"], drawings: "picture cards with the French words, and matching with pictures" },
];

export function diagramHints(subject: SubjectId, grade: number, topic: Topic): string[] {
  const text = `${topic.name} ${topic.strand} ${topic.subtopics.join(" ")}`;
  const hints = diagramRules
    .filter((r) => (!r.subjects || r.subjects.includes(subject)) && grade >= r.grades[0] && grade <= r.grades[1] && r.pattern.test(text))
    .map((r) => r.drawings);
  return [...new Set(hints)];
}

const immersionTerms: Partial<Record<SubjectId, string>> = {
  science: "les êtres vivants, la matière, l'énergie, les structures et mécanismes, les systèmes de la Terre et de l'espace",
  "social-studies": "la collectivité, le patrimoine et l'identité, les Premières Nations, les Métis et les Inuits",
  history: "la Nouvelle-France, l'Amérique du Nord britannique, la Confédération, les Premières Nations, les Métis et les Inuits",
  geography: "la densité de population, les ressources naturelles, le développement durable, la qualité de vie",
  "history-geography": "la Nouvelle-France, la Confédération, la densité de population, les ressources naturelles",
};

export function immersionGuide(subject: SubjectId, grade: number): string {
  return [
    `Language: French (French Immersion). Ontario French Immersion students learn ${subjectNames[subject]} in French, so write the whole resource in French: the title, instructions, passages, questions, answer choices, drawings' labels, the answer key and explanations. Don't add English translations.`,
    `- Use the French subject vocabulary taught in Ontario immersion and French-language classrooms (for example: ${immersionTerms[subject] ?? "the subject's usual French terms"}). Define new terms in context the first time they appear.`,
    grade <= 3
      ? "- Immersion students in Grades 1 to 3 are still building their French: use short, simple sentences and everyday words, with pictures to support meaning."
      : grade <= 6
        ? "- Immersion students' French is strong but not a first language: keep sentences clear and direct, and avoid rare words when a common one works."
        : "- Use the academic French expected in Grades 7 and 8 immersion, with clear sentences and precise subject terms.",
    "- Use correct grammar, accents and French punctuation spacing (a space before : ; ! ?). Use French number formatting (a space for thousands and a comma for decimals: 12 500,5).",
  ].join("\n");
}

function range([low, high]: [number, number]): string {
  return `${low} to ${high}`;
}

// `random` picks the design and, for reading, the kind of passage; tests pass
// a fixed one.
export function buildRequest(options: {
  grade: number;
  subject: SubjectId;
  topic: Topic;
  kind: WorksheetKind;
  focus?: string;
  language?: Language;
  random?: () => number;
}): string {
  const { grade, subject, topic, kind, focus, language, random = Math.random } = options;
  const course = courseFor(grade, subject);
  const kindInfo = resourceKinds[kind];
  const band = gradeBand(grade);
  const profile = bandProfiles[band];
  const size = profile.size[kind];

  const lines = [
    `Write a ${kindInfo.name.toLowerCase()} for Grade ${grade} ${subjectNames[subject]}.`,
    `Topic: ${topic.name} (strand: ${topic.strand}${course?.title ? `; unit: ${course.title}` : ""}).`,
  ];
  if (topic.subtopics.length > 0) lines.push(`This topic covers: ${topic.subtopics.join("; ")}.`);
  if (focus) lines.push(`Focus on this part of the topic: ${focus}.`);

  lines.push(
    "",
    `The student (${profile.label}): ${profile.reader}.`,
    `- Language: ${profile.language}`,
    `- Instructions: ${profile.instructions}`,
    `- Thinking: ${profile.thinking}`,
    `- Design: ${profile.design}`,
    `- Question types that suit this age: ${profile.questionTypes}.`,
    `- Length: ${range(size.questions)} questions worth ${range(size.marks)} marks in total. Written answers get at most ${profile.maxLines} lines.`,
  );

  const hints = diagramHints(subject, grade, topic);
  lines.push(
    "",
    hints.length
      ? `Drawings that suit this topic: ${hints.join("; ")}. Use them where they help students understand or answer${
          band === "early" ? " (in most questions at this age)" : band === "intermediate" ? " (only where they carry real information)" : ""
        }.`
      : `Drawings: use one only if it clearly helps with this topic${band === "early" ? "; pictures help young students in most questions" : ""}.`,
  );

  lines.push("", `What to make: ${kindInfo.recipe}`);

  if (kind === "reading") {
    lines.push(
      `The passage is ${pickGenre(band, random)}, ${range(profile.passageWords)} words long, original and about the topic.`,
    );
  }
  const blueprint = pickBlueprint(subject, band, kind, random);
  if (blueprint) {
    lines.push(`Design for this one ("${blueprint.name}"): ${blueprint.plan}`);
  }

  lines.push("", subjectGuide(subject, grade, band));
  if (isBilingualSubject(subject) && language === "fr") lines.push("", immersionGuide(subject, grade));
  lines.push("", "Save it with the save_worksheet tool.");
  return lines.join("\n");
}
