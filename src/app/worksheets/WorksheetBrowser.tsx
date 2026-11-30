"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useId, useMemo } from "react";
import { TopicTags } from "@/components/TopicTags";
import { WorksheetThumbnail } from "@/components/WorksheetThumbnail";
import { DeckThumbnail } from "@/components/slides/DeckThumbnail";
import type { DeckContext } from "@/components/slides/SlideView";
import type { TopicDescription } from "@/data/curriculum";
import { isResourceKind, resourceKindOrder, resourceKinds, type ResourceKind } from "@/data/resource-kinds";
import { worksheetSubjects, type SubjectId } from "@/data/subjects";
import { subjectStyles } from "@/lib/subjects";
import type { Deck } from "@/lib/deck";
import type { Worksheet } from "@/lib/worksheet";

export type SavedItem = {
  id: string;
  title: string;
  grade: number;
  subject: SubjectId;
  kind: ResourceKind;
  createdAt: string;
  shared: boolean;
  language: "en" | "fr";
  description: TopicDescription;
  worksheet: Worksheet | null;
  deck: { deck: Deck; context: DeckContext } | null;
};

const dateFormat = new Intl.DateTimeFormat("en-CA", {
  dateStyle: "medium",
  timeZone: "America/Toronto",
});

// Accents don't matter when searching: "etre" finds "être".
function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

// Filters are kept in the URL (e.g. ?grade=4&subject=math) so refresh and back keep them.
export function WorksheetBrowser({ items }: { items: SavedItem[] }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const searchId = useId();

  const query = params.get("q") ?? "";
  const grade = Number(params.get("grade")) || 0;
  const subject = params.get("subject") ?? "";
  const kindParam = params.get("kind") ?? "";
  const kind = isResourceKind(kindParam) ? kindParam : "";
  const oldestFirst = params.get("sort") === "oldest";

  const gradeOptions = useMemo(() => [...new Set(items.map((i) => i.grade))].sort((a, b) => a - b), [items]);
  const subjectOptions = useMemo(
    () => worksheetSubjects.filter((s) => items.some((i) => i.subject === s)).concat(
      // Worksheets saved before History and Geography were split.
      items.some((i) => i.subject === "history-geography") ? ["history-geography"] : [],
    ),
    [items],
  );
  const kindOptions = useMemo(() => resourceKindOrder.filter((k) => items.some((i) => i.kind === k)), [items]);

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    const search = next.toString();
    // replaceState skips the server round trip, so typing in search stays instant.
    window.history.replaceState(null, "", search ? `${pathname}?${search}` : pathname);
  }

  function clearFilters() {
    window.history.replaceState(null, "", pathname);
  }

  const words = normalize(query).split(/\s+/).filter(Boolean);
  const shown = items
    .filter((i) => !grade || i.grade === grade)
    .filter((i) => !subject || i.subject === subject)
    .filter((i) => !kind || i.kind === kind)
    .filter((i) => {
      const text = normalize(`${i.title} ${i.description.topicName} ${i.description.strand ?? ""}`);
      return words.every((w) => text.includes(w));
    });
  if (oldestFirst) shown.reverse();
  const filtering = Boolean(query || grade || subject || kind);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 rounded-2xl border-2 border-line bg-white p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={searchId} className="text-sm text-ink">
              Search
            </label>
            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(e) => setParam("q", e.target.value)}
              placeholder="Title or topic"
              className="input"
            />
          </div>
          <Select label="Grade" value={grade ? String(grade) : ""} onChange={(v) => setParam("grade", v)}>
            <option value="">All grades</option>
            {gradeOptions.map((g) => (
              <option key={g} value={g}>
                Grade {g}
              </option>
            ))}
          </Select>
          <Select label="Type" value={kind} onChange={(v) => setParam("kind", v)}>
            <option value="">All types</option>
            {kindOptions.map((k) => (
              <option key={k} value={k}>
                {resourceKinds[k].name}
              </option>
            ))}
          </Select>
          <Select label="Sort" value={oldestFirst ? "oldest" : ""} onChange={(v) => setParam("sort", v)}>
            <option value="">Newest first</option>
            <option value="oldest">Oldest first</option>
          </Select>
        </div>

        {subjectOptions.length > 1 && (
          <div role="group" aria-label="Subject" className="flex flex-wrap gap-2">
            <Chip active={!subject} onClick={() => setParam("subject", "")}>
              All subjects
            </Chip>
            {subjectOptions.map((s) => (
              <Chip key={s} active={subject === s} onClick={() => setParam("subject", s)}>
                <span aria-hidden className={`h-2 w-2 rounded-full ${subjectStyles[s].dot}`} />
                {subjectStyles[s].short}
              </Chip>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p aria-live="polite" className="text-sm text-muted">
          {filtering
            ? `Showing ${shown.length} of ${items.length} worksheets`
            : items.length === 1
              ? "1 saved worksheet"
              : `${items.length} saved worksheets`}
        </p>
        {filtering && (
          <button type="button" onClick={clearFilters} className="link text-sm">
            Clear filters
          </button>
        )}
      </div>

      {shown.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-lilac px-5 py-12 text-center">
          <p className="text-muted">No worksheets match these filters.</p>
          <button type="button" onClick={clearFilters} className="btn-secondary">
            Show all worksheets
          </button>
        </div>
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((item) => (
            <li key={item.id}>
              <Link href={`/worksheets/${item.id}`} className="card card-link group flex h-full flex-col overflow-hidden">
                <div className="dotted bg-paper px-8 pt-6">
                  {item.worksheet ? (
                    <div className="transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-[-0.6deg]">
                      <WorksheetThumbnail worksheet={item.worksheet} />
                    </div>
                  ) : item.deck ? (
                    <div className="transition-transform duration-300 group-hover:-translate-y-1">
                      <DeckThumbnail deck={item.deck.deck} context={item.deck.context} />
                    </div>
                  ) : (
                    <div className="aspect-[8.5/11] rounded-lg bg-white" />
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-2 border-t-2 border-line p-4">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <TopicTags subject={item.subject} description={item.description} size="sm" />
                    <span className="rounded-full bg-lilac/30 px-2 py-0.5 text-xs text-ink">
                      {resourceKinds[item.kind].name}
                    </span>
                    {item.language === "fr" && !["french", "french-immersion"].includes(item.subject) && (
                      <span className="rounded-full bg-ink/8 px-2 py-0.5 text-xs text-ink">Français</span>
                    )}
                    {item.shared && (
                      <span className="rounded-full bg-royal px-2 py-0.5 text-xs text-white">Shared</span>
                    )}
                  </div>
                  <h2 className="font-display text-lg leading-snug font-bold text-ink">{item.title}</h2>
                  <p className="mt-auto flex justify-between gap-2 text-xs text-muted">
                    <span className="truncate">{item.description.topicName}</span>
                    <span className="shrink-0">{dateFormat.format(new Date(item.createdAt))}</span>
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Select({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm text-ink">
        {label}
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="input cursor-pointer">
        {children}
      </select>
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-full border-2 border-line bg-white px-3 py-1 text-sm text-text transition-colors hover:border-lilac aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
    >
      {children}
    </button>
  );
}
