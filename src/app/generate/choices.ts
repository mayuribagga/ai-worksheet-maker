import { findTopic, grades, isBilingualSubject, subjectsForGrade, type Language, type SubjectId } from "@/data/curriculum";
import { isResourceKind, kindsFor, type ResourceKind } from "@/data/resource-kinds";

export type FormChoices = {
  grade: number;
  subject: SubjectId;
  topicId: string;
  kind: ResourceKind;
  focus: string;
  language: Language;
};

export const defaultChoices: FormChoices = { grade: 4, subject: "math", topicId: "", kind: "worksheet", focus: "", language: "en" };

// Choices in the URL (library link, refresh, shared link) win over remembered ones.
export function hasChoices(params: Record<string, string | string[] | undefined>): boolean {
  return ["grade", "subject", "topic"].some((key) => typeof params[key] === "string" && params[key] !== "");
}

// Parses ?grade=4&subject=math&topic=fractions&kind=quiz&lang=fr, dropping invalid values.
export function choicesFrom(params: Record<string, string | string[] | undefined>): FormChoices {
  const value = (key: string) => (typeof params[key] === "string" ? params[key] : "");
  let grade = Number(value("grade"));
  let subject = value("subject") as SubjectId;

  // Fill in what's missing: a subject alone starts at its first grade, and a
  // grade alone starts with its first subject.
  if (!grades.includes(grade)) {
    grade = grades.find((g) => subjectsForGrade(g).includes(subject)) ?? 0;
  }
  if (!grade) return defaultChoices;
  if (!subjectsForGrade(grade).includes(subject)) {
    subject = subjectsForGrade(grade)[0];
  }

  const topic = findTopic(grade, subject, value("topic"));
  const kind = value("kind");
  return {
    grade,
    subject,
    topicId: topic?.id ?? "",
    kind: isResourceKind(kind) && kindsFor(subject).includes(kind) ? kind : "worksheet",
    focus: topic?.subtopics.includes(value("focus")) ? value("focus") : "",
    language: isBilingualSubject(subject) && value("lang") === "fr" ? "fr" : "en",
  };
}
