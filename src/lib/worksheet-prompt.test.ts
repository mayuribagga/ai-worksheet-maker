import { describe, expect, it } from "vitest";
import { findTopic } from "@/data/curriculum";
import { buildRequest, styleGuide } from "./worksheet-prompt";

describe("buildRequest", () => {
  it("names the grade, subject, topic, subtopics and kind", () => {
    const topic = findTopic(7, "history", "the-war-of-1812")!;
    const request = buildRequest({ grade: 7, subject: "history", topic, kind: "quiz" });
    expect(request).toContain("Write a quiz for Grade 7 History.");
    expect(request).toContain("Topic: The War of 1812");
    expect(request).toContain(topic.subtopics.join("; "));
    expect(request).toContain("History resources:");
    expect(request).not.toContain("Focus on");
  });

  it("adds the focus when one is chosen", () => {
    const topic = findTopic(4, "math", "fractions")!;
    expect(buildRequest({ grade: 4, subject: "math", topic, kind: "worksheet", focus: "Equivalent fractions" })).toContain(
      "Focus on this part of the topic: Equivalent fractions.",
    );
  });

  it("asks for French Immersion resources entirely in French", () => {
    const topic = findTopic(6, "french-immersion", "le-passe-compose")!;
    expect(buildRequest({ grade: 6, subject: "french-immersion", topic, kind: "worksheet" })).toContain(
      "Write the whole resource in French",
    );
  });

  it("has a style guide", () => {
    expect(styleGuide).toContain("Ontario");
  });
});
