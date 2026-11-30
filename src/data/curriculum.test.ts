import { describe, expect, it } from "vitest";
import {
  courseFor,
  describeTopic,
  findTopic,
  generateHref,
  grades,
  libraryHref,
  librarySearchIndex,
  librarySubjects,
  neighbours,
  parseGradeSlug,
  subjectsForGrade,
  topicsFor,
} from "./curriculum";
import { resourcesFor } from "./resources";
import { samples } from "./samples";

describe("library data", () => {
  it("offers the right subjects in each grade", () => {
    for (const grade of [1, 2, 3, 4, 5, 6]) {
      expect(subjectsForGrade(grade, "library")).toEqual(["math", "english", "french", "french-immersion", "social-studies"]);
    }
    for (const grade of [7, 8]) {
      expect(subjectsForGrade(grade, "library")).toEqual(["math", "english", "french", "french-immersion", "history", "geography"]);
    }
  });

  it("keeps Science in the worksheet maker but not the library", () => {
    expect(subjectsForGrade(4)).toContain("science");
    expect(subjectsForGrade(4, "library")).not.toContain("science");
  });

  it("gives every topic a readable id, a name and subtopics", () => {
    for (const entry of librarySearchIndex()) {
      const where = `Grade ${entry.grade} ${entry.subject} ${entry.name}`;
      expect(entry.id, where).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(entry.subtopics.length, where).toBeGreaterThan(0);
      expect(new Set(entry.subtopics).size, `${where} repeats a subtopic`).toBe(entry.subtopics.length);
    }
  });

  it("never repeats a topic id within a grade and subject", () => {
    for (const grade of grades) {
      for (const subject of librarySubjects) {
        const ids = topicsFor(grade, subject).map((t) => t.id);
        expect(new Set(ids).size, `Grade ${grade} ${subject}`).toBe(ids.length);
      }
    }
  });

  it("removes accents from French topic ids", () => {
    expect(findTopic(6, "french-immersion", "le-passe-compose")?.name).toBe("Le passé composé");
  });

  it("labels early Core French and keeps the curriculum notes", () => {
    for (const grade of [1, 2, 3]) {
      expect(courseFor(grade, "french")?.note).toMatch(/Grade 4/);
    }
    expect(courseFor(4, "french")?.note).toBeUndefined();
    expect(courseFor(8, "history")?.note).toMatch(/1914/);
  });

  it("has a topic for every home page sample", () => {
    for (const sample of samples) {
      expect(findTopic(sample.meta.grade, sample.meta.subject, sample.meta.topicId), sample.id).toBeDefined();
    }
  });

  it("only links TPT products to topics that exist", () => {
    for (const grade of grades) {
      for (const resource of resourcesFor(grade, "math")) {
        for (const fit of resource.fits ?? []) {
          for (const id of fit.topicIds ?? []) {
            expect(findTopic(fit.grade, fit.subject, id), `${resource.title} → ${id}`).toBeDefined();
          }
        }
      }
    }
  });
});

describe("topic lookups", () => {
  it("describes library topics", () => {
    expect(describeTopic(4, "math", "fractions")).toEqual({
      gradeLabel: "Grade 4",
      subjectName: "Mathematics",
      topicName: "Fractions",
      strand: "Number",
    });
  });

  it("still names topics from worksheets saved before the library", () => {
    expect(describeTopic(5, "french", "the-verbs-tre-and-avoir").topicName).toBe("The verbs être and avoir");
    expect(describeTopic(4, "science", "habitats-and-communities").topicName).toBe("Habitats and Communities");
  });

  it("falls back to the id for a topic it doesn't know", () => {
    expect(describeTopic(4, "math", "no-such-topic").topicName).toBe("no-such-topic");
  });

  it("finds the previous and next topic", () => {
    const list = topicsFor(4, "math");
    expect(neighbours(4, "math", list[0].id)).toEqual({ previous: undefined, next: list[1] });
    expect(neighbours(4, "math", list.at(-1)!.id).next).toBeUndefined();
  });
});

describe("links", () => {
  it("builds library links", () => {
    expect(libraryHref()).toBe("/library");
    expect(libraryHref(4)).toBe("/library/grade-4");
    expect(libraryHref(4, "math", "fractions")).toBe("/library/grade-4/math/fractions");
  });

  it("reads grade slugs and refuses anything else", () => {
    expect(parseGradeSlug("grade-4")).toBe(4);
    expect(parseGradeSlug("grade-9")).toBeUndefined();
    expect(parseGradeSlug("4")).toBeUndefined();
  });

  it("builds worksheet maker links that survive accents", () => {
    const href = generateHref({ grade: 6, subject: "french-immersion", topicId: "le-passe-compose", kind: "quiz", focus: "L'accord du participe passé" });
    const params = new URL(href, "http://x").searchParams;
    expect(params.get("focus")).toBe("L'accord du participe passé");
    expect(params.get("kind")).toBe("quiz");
  });
});
