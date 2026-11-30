// "history-geography" is no longer offered (Grades 7 and 8 now have separate
// History and Geography), but old worksheets still use it.
export type SubjectId =
  | "math"
  | "english"
  | "french"
  | "french-immersion"
  | "social-studies"
  | "history"
  | "geography"
  | "science"
  | "history-geography";

export const subjectNames: Record<SubjectId, string> = {
  math: "Mathematics",
  english: "English",
  french: "Core French",
  "french-immersion": "French Immersion",
  "social-studies": "Social Studies",
  history: "History",
  geography: "Geography",
  science: "Science and Technology",
  "history-geography": "History and Geography",
};

export const librarySubjects: SubjectId[] = [
  "math",
  "english",
  "french",
  "french-immersion",
  "social-studies",
  "history",
  "geography",
];

// Science isn't in the library, but the generator has always offered it.
export const worksheetSubjects: SubjectId[] = [...librarySubjects, "science"];

export const grades = [1, 2, 3, 4, 5, 6, 7, 8];

export type Language = "en" | "fr";

export const languageNames: Record<Language, string> = { en: "English", fr: "Français" };

// Core French and French Immersion are always in French; these can be either.
export const bilingualSubjects: SubjectId[] = ["science", "social-studies", "history", "geography", "history-geography"];

export function isBilingualSubject(subject: string): boolean {
  return bilingualSubjects.includes(subject as SubjectId);
}

// Only bilingual subjects can choose; the rest have a fixed language.
export function resourceLanguage(subject: string, requested?: string | null): Language {
  if (subject === "french" || subject === "french-immersion") return "fr";
  return isBilingualSubject(subject) && requested === "fr" ? "fr" : "en";
}

export const subjectBlurbs: Partial<Record<SubjectId, string>> = {
  math: "Number, algebra, data, spatial sense and financial literacy, from the 2020 Ontario math curriculum.",
  english: "Reading, writing, grammar and media literacy, from the 2023 Ontario Language curriculum.",
  french: "Vocabulary, grammar, reading and writing for students learning French a little each day.",
  "french-immersion": "Grammaire, lecture, écriture et communication orale, entièrement en français.",
  "social-studies": "Heritage and identity, and people and environments, in Grades 1 to 6.",
  history: "New France to 1914: how Canada was created and how it changed.",
  geography: "Physical patterns, natural resources, global settlement and quality of life.",
};
