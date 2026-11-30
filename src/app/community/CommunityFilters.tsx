"use client";

import Form from "next/form";
import Link from "next/link";
import { useRef } from "react";

type Option = { value: string; label: string };

// Filters live in the URL so results can be bookmarked and the back button works.
export function CommunityFilters({
  values,
  grades,
  subjects,
  topics,
  kinds,
}: {
  values: { q: string; grade: string; subject: string; topic: string; lang: string; kind: string };
  grades: Option[];
  subjects: Option[];
  topics: Option[];
  kinds: Option[];
}) {
  const form = useRef<HTMLFormElement>(null);
  const topic = useRef<HTMLSelectElement>(null);
  const filtered = Object.values(values).some(Boolean);

  // A different grade or subject has different topics, so the topic resets.
  function submit(resetTopic = false) {
    if (resetTopic && topic.current) topic.current.value = "";
    form.current?.requestSubmit();
  }

  const select = "input cursor-pointer py-2 text-sm";
  return (
    <Form ref={form} action="/community" className="card flex flex-col gap-4 p-4 sm:p-5">
      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="flex flex-1 flex-col gap-1">
          <span className="sr-only">Search titles</span>
          <input
            type="search"
            name="q"
            defaultValue={values.q}
            placeholder="Search by title, like fractions or Confederation"
            className="input py-2 text-sm"
          />
        </label>
        <button type="submit" className="btn-primary text-sm">
          Search
        </button>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Filter label="Grade">
          <select name="grade" defaultValue={values.grade} onChange={() => submit(true)} className={select}>
            <option value="">All grades</option>
            {grades.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </Filter>
        <Filter label="Subject">
          <select name="subject" defaultValue={values.subject} onChange={() => submit(true)} className={select}>
            <option value="">All subjects</option>
            {subjects.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </Filter>
        <Filter label="Topic">
          <select
            ref={topic}
            name="topic"
            defaultValue={values.topic}
            onChange={() => submit()}
            disabled={topics.length === 0}
            aria-describedby={topics.length === 0 ? "topic-hint" : undefined}
            className={select}
          >
            <option value="">All topics</option>
            {topics.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          {topics.length === 0 && (
            <span id="topic-hint" className="text-xs text-muted">
              Choose a grade and subject first
            </span>
          )}
        </Filter>
        <Filter label="Language">
          <select name="lang" defaultValue={values.lang} onChange={() => submit()} className={select}>
            <option value="">English and French</option>
            <option value="en">English</option>
            <option value="fr">Français</option>
          </select>
        </Filter>
        <Filter label="Type">
          <select name="kind" defaultValue={values.kind} onChange={() => submit()} className={select}>
            <option value="">All types</option>
            {kinds.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </Filter>
      </div>
      {filtered && (
        <Link href="/community" className="link self-start text-sm">
          Clear search and filters
        </Link>
      )}
    </Form>
  );
}

function Filter({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-1">
      <span className="text-xs font-medium text-muted">{label}</span>
      {children}
    </label>
  );
}
