import { describeTopic } from "@/data/curriculum";
import { samples } from "@/data/samples";
import { subjectStyles } from "@/lib/subjects";
import { Sparkle } from "./Sparkle";
import { WorksheetThumbnail } from "./WorksheetThumbnail";

const shelf = ["math", "french", "geography"].map((id) => samples.find((s) => s.id === id)!);

export const communityPoints = [
  "Find worksheets by grade, subject, topic and language",
  "Preview any of them, then print or download the PDF or PowerPoint",
  "Share what you make, or switch sharing off for anything you'd rather keep to yourself",
];

// Decorative mock of the library. `compact` shows two cards.
export function LibraryWindow({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  return (
    <div
      aria-hidden
      className={`rounded-3xl border-2 border-line bg-white p-4 shadow-[0_8px_0_0_var(--color-ink)] select-none sm:p-5 ${className}`}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-1.5 font-display text-base font-bold text-ink">
          <Sparkle className="h-4 w-4 text-royal" />
          Community library
        </span>
        <span className={`hidden rounded-full bg-lilac/35 px-2.5 py-0.5 text-xs whitespace-nowrap text-royal ${compact ? "" : "sm:inline"}`}>Shared by teachers</span>
      </div>

      <div className="mt-3 flex items-center gap-2 rounded-full border-2 border-line px-3 py-1.5 text-sm text-muted">
        <SearchGlyph />
        Search by title, like fractions
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5 text-xs text-ink">
        {["All grades", "All subjects", "English and French"].map((filter) => (
          <span key={filter} className="rounded-full bg-paper px-2.5 py-1 ring-1 ring-line">
            {filter} ▾
          </span>
        ))}
      </div>

      <ul className={`mt-4 grid grid-cols-2 gap-3 ${compact ? "" : "sm:grid-cols-3"}`}>
        {shelf.map((sample, i) => {
          const style = subjectStyles[sample.meta.subject];
          const topic = describeTopic(sample.meta.grade, sample.meta.subject, sample.meta.topicId);
          return (
            <li key={sample.id} className={`overflow-hidden rounded-xl border-2 border-line ${i === 2 ? (compact ? "hidden" : "hidden sm:block") : ""}`}>
              <div className="relative bg-paper px-3 pt-6">
                <span className="absolute top-1.5 left-1.5 z-10 rounded-full bg-royal px-1.5 py-px text-[0.625rem] text-white">
                  Community
                </span>
                <div className="h-24 overflow-hidden sm:h-28">
                  <WorksheetThumbnail worksheet={sample.worksheet} />
                </div>
              </div>
              <div className="flex flex-col gap-1 border-t-2 border-line p-2">
                <span className="flex items-center gap-1 text-[0.625rem] text-muted">
                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${style.dot}`} />
                  <span className="truncate">
                    {style.short}, {topic.gradeLabel}
                  </span>
                </span>
                <span className="line-clamp-2 font-display text-xs leading-snug font-bold text-ink">{sample.worksheet.title}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function MiniShelf({ className = "" }: { className?: string }) {
  const tints = ["bg-lilac", "bg-blush", "bg-white"];
  return (
    <span aria-hidden className={`relative block h-11 w-12 shrink-0 ${className}`}>
      {tints.map((tint, i) => (
        <span
          key={tint}
          style={{ left: `${i * 0.55}rem`, transform: `rotate(${(i - 1) * 9}deg)` }}
          className={`absolute top-1 flex h-9 w-7 flex-col gap-0.5 rounded-md ${tint} p-1 shadow-[0_2px_0_0_rgb(0_0_0/0.15)]`}
        >
          <span className="h-0.5 w-full rounded-full bg-royal/40" />
          <span className="h-0.5 w-3/4 rounded-full bg-royal/25" />
          <span className="h-0.5 w-full rounded-full bg-royal/25" />
        </span>
      ))}
    </span>
  );
}

function SearchGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4.5 4.5" />
    </svg>
  );
}
