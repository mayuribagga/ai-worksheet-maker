import type { SubjectId } from "@/data/subjects";

// Words shown on slides. French lessons get the labels French classrooms use
// ("Nos buts d'apprentissage", "Critères de réussite").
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
// their slides use English labels; other French lessons are in French.
export function deckLanguage(subject: SubjectId, grade: number): "en" | "fr" {
  if (subject === "french-immersion") return "fr";
  if (subject === "french") return grade <= 3 ? "en" : "fr";
  return "en";
}
