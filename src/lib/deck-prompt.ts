import { courseFor, isBilingualSubject, subjectNames, type Language, type Topic } from "@/data/curriculum";
import type { SubjectId } from "@/data/subjects";
import { bandProfiles, gradeBand, type GradeBand } from "./grade-bands";
import { diagramHints, drawingGuide, immersionGuide, mathNumbers } from "./worksheet-prompt";

// Based on what makes the decks Mayuri teaches with work. It describes their
// qualities in general terms; none of their content is reused.
export const slideGuide = `You write slideshow lessons that Ontario elementary teachers present to their class, following the Ontario curriculum. They should feel like a lesson an experienced Ontario teacher planned for one specific grade: clear, warm and engaging, with nothing a teacher would need to fix before presenting it.

What good lesson slides do:
- Follow the lesson's flow: hook the class, make the goal visible, teach one idea at a time, model it, practise together, check understanding, then sum up.
- Put one idea on each slide. Students read slides from across the room, so keep points short (phrases, not paragraphs) and split anything longer onto another slide.
- Show more than they tell. Use a picture or drawing wherever it helps students understand: pictures for vocabulary, timelines for events and verb tenses, tables to compare categories (each column is shown in its own colour), Venn diagrams and comparisons, graphs of real data, measured shapes and number lines in math.
- Use the "vocabulary" slide for new words, with a short, student-friendly meaning (the decks often ask "Qu'est-ce que c'est ?" in French).
- Model before practice: a worked example slide shows every step, then practice slides give the class similar tasks to try (with answers the teacher reveals).
- Ask students to think and talk, not just listen: a minds-on question at the start, turn-and-talk prompts, and a quick check with one clearly correct answer.
- End with a summary of what was learned and an exit ticket question that leads into the worksheet.
- Speaker notes tell the teacher what to say and ask, what students might answer, and common misconceptions to watch for.
- Use real Canadian and Ontario contexts, names (from many backgrounds) and places, metric units and Canadian spelling.
- Every fact, example and answer must be correct. Check every calculation.

Drawings you can add to content, example, practice and check slides (the site draws them accurately from your numbers; set "visual"):
${drawingGuide}`;

function languageGuide(subject: SubjectId, grade: number, band: GradeBand): string {
  switch (subject) {
    case "french":
      return [
        "Core French lesson:",
        grade <= 3
          ? "- Slide text is mostly simple English, with the French words and phrases being taught in the points and vocabulary. Learning goals are in English."
          : grade <= 5
            ? "- Write slide text in simple French with short English support in brackets for new words. Learning goals start 'Nous apprenons à…' and success criteria 'Je peux…'."
            : "- Write slide text in French, with an English hint in brackets only for new words. Learning goals start 'Nous apprenons à…' and success criteria 'Je peux…'.",
        "- Use correct French with all accents and French punctuation spacing (a space before : ; ! ?).",
        "- Write the speaker notes in English.",
        "- For grammar, teach the rule on its own slide, show it in a table (e.g. a conjugation with the pronouns in one column) and give examples before practice. For tenses, a timeline of hier, aujourd'hui and demain helps.",
        band === "early" || band === "primary"
          ? "- Teach vocabulary with pictures on every vocabulary slide."
          : "- Use short dialogues or real situations (at a café, planning a trip) to show the language in use.",
      ].join("\n");
    case "french-immersion":
      return [
        "French Immersion lesson:",
        "- Write the whole lesson in French, including the speaker notes. Learning goals start 'Nous apprenons à…' and success criteria 'Je peux…'.",
        "- Use correct grammar, accents and French punctuation spacing (a space before : ; ! ?).",
        "- For grammar, teach the rule on its own slide, show it in a table and give examples before practice.",
      ].join("\n");
    case "math":
      return [
        "Math lesson:",
        `- Use numbers that suit Grade ${grade}: ${mathNumbers[grade]}. Never go beyond the grade.`,
        "- Show the math with drawings (number lines, arrays, base-ten blocks, fraction models, measured shapes, graphs) and work through at least one example step by step before practice.",
        "- Learning goals start 'We are learning to…' and success criteria 'I can…'.",
      ].join("\n");
    case "history":
    case "geography":
    case "social-studies":
      return [
        `${subjectNames[subject]} lesson:`,
        "- Use timelines for events, tables to compare places, groups or periods, graphs of real, rounded data (with the year and source), and Venn diagrams or comparisons.",
        "- Ask big questions about cause and consequence, perspective, significance or patterns, and let students discuss them.",
        "- Present Indigenous peoples, histories and perspectives accurately and respectfully, using current terms (First Nations, Métis, Inuit) and specific nations where relevant.",
        "- Learning goals start 'We are learning to…' and success criteria 'I can…'.",
      ].join("\n");
    default:
      return "- Learning goals start 'We are learning to…' and success criteria 'I can…'.";
  }
}

function range([low, high]: [number, number]): string {
  return `${low} to ${high}`;
}

export function buildDeckRequest(options: { grade: number; subject: SubjectId; topic: Topic; focus?: string; language?: Language }): string {
  const { grade, subject, topic, focus, language } = options;
  const course = courseFor(grade, subject);
  const band = gradeBand(grade);
  const profile = bandProfiles[band];
  const { count, pointsPerSlide, wordsPerPoint, style } = profile.slides;

  const lines = [
    `Plan a slideshow lesson for Grade ${grade} ${subjectNames[subject]}.`,
    `Topic: ${topic.name} (strand: ${topic.strand}${course?.title ? `; unit: ${course.title}` : ""}).`,
  ];
  if (topic.subtopics.length > 0) lines.push(`This topic covers: ${topic.subtopics.join("; ")}.`);
  if (focus) lines.push(`Focus the lesson on this part of the topic: ${focus}.`);

  lines.push(
    "",
    `The class (${profile.label}): ${profile.reader}.`,
    `- Language: ${profile.language}`,
    `- Thinking: ${profile.thinking}`,
    `- Slides at this age: ${style}`,
    `- Length: ${range(count)} slides. At most ${pointsPerSlide} points on a slide, about ${wordsPerPoint} words each.`,
  );

  const hints = diagramHints(subject, grade, topic);
  if (hints.length) lines.push("", `Drawings that suit this topic: ${hints.join("; ")}.`);

  lines.push(
    "",
    "Slide order:",
    "1. title: the lesson title, a short subtitle and a picture that fits the topic.",
    "2. goals: 1 to 3 learning goals and 2 to 5 success criteria the class can check themselves against.",
    "3. question: a minds-on question that connects to what students know or their lives, with sentence starters if they help.",
    "4. Teaching slides that build the idea one step at a time: content (with a drawing or picture), vocabulary, table, compare. Use at least three, and vary the layouts.",
    "5. example: at least one worked example with every step.",
    "6. practice: tasks the class tries together, with answers to reveal. Then a check: one multiple-choice question on the main idea.",
    "7. summary: what we learned, and an exit ticket question.",
  );

  if (isBilingualSubject(subject) && language === "fr") {
    // A French Immersion lesson: goals and notes in French as well.
    const guide = languageGuide(subject, grade, band).replace(
      "Learning goals start 'We are learning to…' and success criteria 'I can…'.",
      "Learning goals start 'Nous apprenons à…' and success criteria 'Je peux…'. Write the speaker notes in French too.",
    );
    lines.push("", guide, "", immersionGuide(subject, grade));
  } else {
    lines.push("", languageGuide(subject, grade, band));
  }
  lines.push("", "Save it with the save_slides tool.");
  return lines.join("\n");
}
