import { resourceLanguage, type SubjectId } from "@/data/subjects";

const en = {
  goals: "Learning goals",
  criteria: "Success criteria",
  answer: "Answer:",
  exitTicket: "Exit ticket",
  correct: "correct answer",
  blank: "blank",
  answers: "Answers",
  notes: "Speaker notes",
};

export type SlideLabels = typeof en;

const fr: SlideLabels = {
  goals: "Nos buts d'apprentissage",
  criteria: "Critères de réussite",
  answer: "Réponse :",
  exitTicket: "Billet de sortie",
  correct: "bonne réponse",
  blank: "espace à remplir",
  answers: "Réponses",
  notes: "Notes de l'enseignant",
};

export function slideLabels(lang: "en" | "fr"): SlideLabels {
  return lang === "fr" ? fr : en;
}

// Core French lessons in Grades 1 to 3 are taught mostly in English, so
// their slides use English labels; other French lessons are in French, and
// Science, Social Studies, History and Geography follow the language chosen.
export function deckLanguage(subject: SubjectId, grade: number, language?: string | null): "en" | "fr" {
  if (subject === "french") return grade <= 3 ? "en" : "fr";
  return resourceLanguage(subject, language);
}
