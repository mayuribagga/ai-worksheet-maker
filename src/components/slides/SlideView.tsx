import type { ReactNode } from "react";
import type { GradeBand } from "@/lib/grade-bands";
import type { Slide } from "@/lib/deck";
import { picturePath, type PictureName } from "@/lib/pictures";
import { splitBlanks } from "@/lib/worksheet";
import { VisualFigure } from "../worksheet/VisualFigure";
import { slideLabels, type SlideLabels } from "./labels";

// One slide, drawn on a 16:9 canvas. Every size is a share of the slide's
// width (cqw), so the same slide works as a thumbnail, on the page and full
// screen on a classroom projector.

// Text sizes for each age group: young students get bigger, fewer words.
const sizes: Record<GradeBand, { body: string; heading: string; title: string }> = {
  early: { body: "text-[3.1cqw]", heading: "text-[4.6cqw]", title: "text-[6.4cqw]" },
  primary: { body: "text-[2.8cqw]", heading: "text-[4.2cqw]", title: "text-[6cqw]" },
  junior: { body: "text-[2.45cqw]", heading: "text-[3.8cqw]", title: "text-[5.6cqw]" },
  intermediate: { body: "text-[2.2cqw]", heading: "text-[3.5cqw]", title: "text-[5.2cqw]" },
};

// Colours for table columns, from the brand palette. Each pairs a header
// colour (dark enough for white text, WCAG AA) with a light tint for its cells.
const columnColours = [
  { head: "bg-ink text-white", cell: "bg-ink/6" },
  { head: "bg-royal text-white", cell: "bg-violet/8" },
  { head: "bg-orchid-deep text-white", cell: "bg-orchid/10" },
  { head: "bg-[#246a99] text-white", cell: "bg-sea/8" },
  { head: "bg-ink-deep text-white", cell: "bg-royal/8" },
];

export type SlideContext = {
  index: number;
  total: number;
  band: GradeBand;
  lang: "en" | "fr";
  // e.g. "Grade 5 Core French", shown in the slide's footer.
  footer: string;
  // The subject's colour, for the slide's spine.
  spine: string;
};

// What every slide in one lesson shares.
export type DeckContext = Omit<SlideContext, "index" | "total">;

export function SlideView({ slide, context, revealed = false }: { slide: Slide; context: SlideContext; revealed?: boolean }) {
  const labels = slideLabels(context.lang);
  const size = sizes[context.band];

  if (slide.layout === "title") {
    return (
      <Canvas className="bg-ink text-white">
        <Dots />
        <div className="relative flex h-full items-center gap-[5cqw] px-[7cqw]">
          <div className="flex min-w-0 flex-1 flex-col gap-[2cqw]">
            <p className="text-[2cqw] text-lilac">{context.footer}</p>
            <h2 className={`font-display font-black leading-[1.05] tracking-tight text-balance ${size.title}`}>{slide.title}</h2>
            {slide.subtitle && <p className="text-[2.6cqw] leading-snug text-white/85">{slide.subtitle}</p>}
          </div>
          {slide.picture && (
            <div className="flex h-[30cqw] w-[30cqw] shrink-0 items-center justify-center rounded-full bg-white shadow-[0_0_0_1.4cqw_rgb(226_169_241/0.45)]">
              <Picture name={slide.picture} className="h-[18cqw] w-[18cqw]" />
            </div>
          )}
        </div>
      </Canvas>
    );
  }

  return (
    <Canvas className="bg-white text-text">
      <span aria-hidden className={`absolute inset-y-0 left-0 w-[1.1cqw] ${context.spine}`} />
      <div className="flex h-full flex-col px-[6cqw] pt-[4cqw] pb-[6.5cqw]">
        <Body slide={slide} labels={labels} size={size} revealed={revealed} />
      </div>
      <footer className="absolute inset-x-[6cqw] bottom-[2.2cqw] flex items-center justify-between text-[1.45cqw] text-muted">
        <span>{context.footer}</span>
        <span>
          {context.index + 1} / {context.total}
        </span>
      </footer>
    </Canvas>
  );
}

function Canvas({ className, children }: { className: string; children: ReactNode }) {
  return (
    <div className="@container relative aspect-video w-full overflow-hidden">
      <div className={`absolute inset-0 ${className}`}>{children}</div>
    </div>
  );
}

// A soft dot pattern for the title slide.
function Dots() {
  return (
    <div
      aria-hidden
      className="absolute inset-0 opacity-[0.12] [background-image:radial-gradient(white_1px,transparent_1.2px)] [background-size:2.4cqw_2.4cqw]"
    />
  );
}

function Picture({ name, className }: { name: PictureName; className: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- tiny local pictures, shown as-is
  return <img src={picturePath(name)} alt="" className={className} />;
}

function Heading({ children, size }: { children: ReactNode; size: string }) {
  return <h3 className={`font-display leading-tight font-bold tracking-tight text-balance text-ink ${size}`}>{children}</h3>;
}

function Points({ points, size, marker = "dot" }: { points: string[]; size: string; marker?: "dot" | "check" }) {
  return (
    <ul className={`flex flex-col gap-[1.4cqw] leading-snug ${size}`}>
      {points.map((p, i) => (
        <li key={i} className="flex gap-[1.4cqw]">
          {marker === "dot" ? (
            <span aria-hidden className="mt-[0.45em] h-[0.5em] w-[0.5em] shrink-0 rounded-full bg-violet" />
          ) : (
            <Tick />
          )}
          <span>{p}</span>
        </li>
      ))}
    </ul>
  );
}

function Tick({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={`mt-[0.1em] h-[1.1em] w-[1.1em] shrink-0 ${className}`}>
      <circle cx="12" cy="12" r="11" className="fill-violet" />
      <path d="m7 12.5 3.2 3.2L17 9" fill="none" stroke="white" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// The drawing or picture beside a slide's text.
function Figure({ slide }: { slide: Extract<Slide, { visual?: unknown }> & { picture?: PictureName } }) {
  if (slide.visual) {
    return (
      <div className="flex max-h-full min-h-0 w-full items-center justify-center">
        <VisualFigure visual={slide.visual} slide />
      </div>
    );
  }
  if (slide.picture) {
    return (
      <div className="flex aspect-square w-[24cqw] items-center justify-center rounded-[3cqw] bg-lilac/25">
        <Picture name={slide.picture} className="h-[15cqw] w-[15cqw]" />
      </div>
    );
  }
  return null;
}

function Body({
  slide,
  labels,
  size,
  revealed,
}: {
  slide: Exclude<Slide, { layout: "title" }>;
  labels: SlideLabels;
  size: (typeof sizes)[GradeBand];
  revealed: boolean;
}) {
  switch (slide.layout) {
    case "goals":
      return (
        <div className="grid h-full grid-cols-2 gap-[3cqw]">
          <section className="flex flex-col gap-[2cqw] rounded-[2.4cqw] bg-ink p-[3cqw] text-white">
            <h3 className="font-display text-[3cqw] font-bold">{labels.goals}</h3>
            <ul className={`flex flex-col gap-[1.6cqw] leading-snug ${size.body}`}>
              {slide.goals.map((g, i) => (
                <li key={i}>{g}</li>
              ))}
            </ul>
          </section>
          <section className="flex flex-col gap-[2cqw] rounded-[2.4cqw] border-[0.3cqw] border-lilac bg-lilac/15 p-[3cqw]">
            <h3 className="font-display text-[3cqw] font-bold text-royal">{labels.criteria}</h3>
            <Points points={slide.criteria} size={size.body} marker="check" />
          </section>
        </div>
      );

    case "question":
      return (
        <div className="flex h-full items-center gap-[4cqw]">
          <div className="flex min-w-0 flex-1 flex-col items-start gap-[2.4cqw]">
            <span className="rounded-full bg-blush/45 px-[1.8cqw] py-[0.5cqw] text-[1.9cqw] text-royal">{slide.label}</span>
            <p className={`font-display leading-tight font-bold text-balance text-ink ${size.heading}`}>{slide.question}</p>
            {slide.prompts && slide.prompts.length > 0 && (
              <ul className="flex flex-wrap gap-[1.2cqw]">
                {slide.prompts.map((p, i) => (
                  <li key={i} className={`rounded-[1.6cqw] rounded-bl-none border-[0.25cqw] border-violet/50 bg-violet/6 px-[1.8cqw] py-[0.8cqw] ${size.body}`}>
                    {p}
                  </li>
                ))}
              </ul>
            )}
          </div>
          {slide.picture && (
            <div className="flex h-[24cqw] w-[24cqw] shrink-0 items-center justify-center rounded-full bg-blush/30">
              <Picture name={slide.picture} className="h-[14cqw] w-[14cqw]" />
            </div>
          )}
        </div>
      );

    case "content": {
      const figure = slide.visual || slide.picture;
      return (
        <div className="flex h-full flex-col gap-[2.6cqw]">
          <Heading size={size.heading}>{slide.heading}</Heading>
          <div className={`grid min-h-0 flex-1 items-center gap-[4cqw] ${figure ? "grid-cols-[1fr_1.1fr]" : ""}`}>
            <Points points={slide.points} size={size.body} />
            {figure && <Figure slide={slide} />}
          </div>
        </div>
      );
    }

    case "vocabulary": {
      const columns = slide.terms.length <= 2 ? "grid-cols-2" : slide.terms.length <= 4 ? "grid-cols-2" : "grid-cols-3";
      return (
        <div className="flex h-full flex-col gap-[2.6cqw]">
          <Heading size={size.heading}>{slide.heading}</Heading>
          <dl className={`grid min-h-0 flex-1 content-center gap-[1.8cqw] ${columns}`}>
            {slide.terms.map((t, i) => (
              <div key={i} className="flex flex-col justify-center gap-[0.6cqw] rounded-[2cqw] border-[0.25cqw] border-line bg-paper p-[1.8cqw]">
                <dt className={`flex items-center gap-[1.4cqw] font-display font-bold text-royal ${size.body}`}>
                  {t.picture && <Picture name={t.picture} className="h-[5cqw] w-[5cqw] shrink-0" />}
                  {t.term}
                </dt>
                <dd className="text-[1.9cqw] leading-snug text-text">{t.meaning}</dd>
              </div>
            ))}
          </dl>
        </div>
      );
    }

    case "table":
      return (
        <div className="flex h-full flex-col gap-[2.4cqw]">
          <Heading size={size.heading}>{slide.heading}</Heading>
          <div className="flex min-h-0 flex-1 flex-col justify-center gap-[1.4cqw]">
            <table className="w-full border-separate border-spacing-[0.5cqw] text-left text-[1.9cqw] leading-snug">
              <thead>
                <tr>
                  {slide.columns.map((c, i) => (
                    <th key={i} scope="col" className={`rounded-[1cqw] px-[1.4cqw] py-[0.9cqw] font-display font-bold ${columnColours[i % columnColours.length].head}`}>
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {slide.rows.map((row, r) => (
                  <tr key={r}>
                    {row.map((cell, i) =>
                      i === 0 ? (
                        <th key={i} scope="row" className={`rounded-[1cqw] px-[1.4cqw] py-[0.7cqw] font-display font-bold text-ink ${columnColours[0].cell}`}>
                          {cell}
                        </th>
                      ) : (
                        <td key={i} className={`rounded-[1cqw] px-[1.4cqw] py-[0.7cqw] ${columnColours[i % columnColours.length].cell}`}>
                          {cell}
                        </td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
            {slide.note && <p className="text-[1.8cqw] text-muted">{slide.note}</p>}
          </div>
        </div>
      );

    case "compare":
      return (
        <div className="flex h-full flex-col gap-[2.6cqw]">
          <Heading size={size.heading}>{slide.heading}</Heading>
          <div className="grid min-h-0 flex-1 grid-cols-2 gap-[3cqw]">
            {[
              { side: slide.left, tone: "border-violet/60 bg-violet/8", title: "text-royal" },
              { side: slide.right, tone: "border-sea/50 bg-sea/8", title: "text-sea" },
            ].map(({ side, tone, title }, i) => (
              <section key={i} className={`flex flex-col gap-[1.6cqw] rounded-[2.4cqw] border-[0.3cqw] p-[2.6cqw] ${tone}`}>
                <div className="flex items-center gap-[1.4cqw]">
                  {side.picture && <Picture name={side.picture} className="h-[5cqw] w-[5cqw]" />}
                  <h4 className={`font-display text-[3cqw] font-bold ${title}`}>{side.title}</h4>
                </div>
                <Points points={side.points} size={size.body} />
              </section>
            ))}
          </div>
        </div>
      );

    case "example":
      return (
        <div className="flex h-full flex-col gap-[2.2cqw]">
          <Heading size={size.heading}>{slide.heading}</Heading>
          <div className={`grid min-h-0 flex-1 items-center gap-[4cqw] ${slide.visual ? "grid-cols-[1.2fr_1fr]" : ""}`}>
            <div className="flex flex-col gap-[1.8cqw]">
              <p className={`rounded-[1.6cqw] border-[0.3cqw] border-ink px-[2cqw] py-[1.2cqw] font-display font-bold text-ink ${size.body}`}>
                {slide.problem}
              </p>
              <ol className={`flex flex-col gap-[1cqw] leading-snug ${size.body}`}>
                {slide.steps.map((step, i) => (
                  <li key={i} className="flex gap-[1.4cqw]">
                    <span aria-hidden className="flex h-[1.5em] w-[1.5em] shrink-0 items-center justify-center rounded-full bg-lilac/50 font-display text-[0.8em] font-bold text-royal">
                      {i + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
              <p className={`self-start rounded-full bg-royal px-[2cqw] py-[0.8cqw] text-white ${size.body}`}>
                <span className="font-display font-bold">{labels.answer}</span> {slide.answer}
              </p>
            </div>
            {slide.visual && <Figure slide={slide} />}
          </div>
        </div>
      );

    case "practice":
      return (
        <div className="flex h-full flex-col gap-[2cqw]">
          <div>
            <Heading size={size.heading}>{slide.heading}</Heading>
            <p className="mt-[0.6cqw] text-[2cqw] text-muted">{slide.instructions}</p>
          </div>
          <div className={`grid min-h-0 flex-1 items-center gap-[4cqw] ${slide.visual ? "grid-cols-[1.3fr_1fr]" : ""}`}>
            <ol className={`flex flex-col gap-[1.6cqw] leading-relaxed ${size.body}`}>
              {slide.tasks.map((task, i) => (
                <li key={i} className="flex gap-[1.4cqw]">
                  <span className="font-display font-bold text-royal">{i + 1}.</span>
                  <Task prompt={task.prompt} answer={task.answer} revealed={revealed} blankLabel={labels.blank} />
                </li>
              ))}
            </ol>
            {slide.visual && <Figure slide={slide} />}
          </div>
        </div>
      );

    case "check": {
      const letters = "ABCD";
      return (
        <div className="flex h-full flex-col gap-[2cqw]">
          <div>
            <p className="text-[1.9cqw] text-royal">{slide.heading}</p>
            <Heading size={size.heading}>{slide.question}</Heading>
          </div>
          <div className={`grid min-h-0 flex-1 items-center gap-[4cqw] ${slide.visual ? "grid-cols-[1.3fr_1fr]" : ""}`}>
            <div className="flex flex-col gap-[1.6cqw]">
              <ul className={`grid gap-[1.2cqw] ${slide.choices.length > 2 && !slide.visual ? "grid-cols-2" : ""}`}>
                {slide.choices.map((choice, i) => {
                  const correct = i === slide.answerIndex;
                  const tone = !revealed
                    ? "border-line bg-paper"
                    : correct
                      ? "border-royal bg-royal text-white"
                      : "border-line bg-paper opacity-45";
                  return (
                    <li key={i} className={`flex items-center gap-[1.4cqw] rounded-[1.8cqw] border-[0.3cqw] px-[1.8cqw] py-[1.2cqw] ${tone} ${size.body}`}>
                      <span className={`font-display font-bold ${revealed && correct ? "text-white" : "text-royal"}`}>{letters[i]}</span>
                      <span>{choice}</span>
                      {revealed && correct && <span className="sr-only">({labels.correct})</span>}
                    </li>
                  );
                })}
              </ul>
              {revealed && <p className="text-[2cqw] leading-snug text-text">{slide.explanation}</p>}
            </div>
            {slide.visual && <Figure slide={slide} />}
          </div>
        </div>
      );
    }

    case "summary":
      return (
        <div className="flex h-full flex-col gap-[2.6cqw]">
          <Heading size={size.heading}>{slide.heading}</Heading>
          <div className={`grid min-h-0 flex-1 items-center gap-[4cqw] ${slide.exitTicket ? "grid-cols-[1.3fr_1fr]" : ""}`}>
            <Points points={slide.points} size={size.body} marker="check" />
            {slide.exitTicket && (
              <section className="relative rounded-[2.4cqw] border-[0.3cqw] border-dashed border-orchid bg-blush/15 p-[2.6cqw]">
                <h4 className="font-display text-[2.4cqw] font-bold text-orchid-deep">{labels.exitTicket}</h4>
                <p className={`mt-[1cqw] leading-snug ${size.body}`}>{slide.exitTicket}</p>
              </section>
            )}
          </div>
        </div>
      );
  }
}

// A practice task with its blanks drawn as boxes. Revealing fills them in.
function Task({ prompt, answer, revealed, blankLabel }: { prompt: string; answer: string; revealed: boolean; blankLabel: string }) {
  const parts = splitBlanks(prompt);
  if (parts.length === 1) {
    return (
      <span>
        {prompt}{" "}
        {revealed ? <span className="font-display font-bold text-royal">{answer}</span> : <Blank label={blankLabel} />}
      </span>
    );
  }
  return (
    <span>
      {parts.map((part, i) => (
        <span key={i}>
          {part}
          {i < parts.length - 1 &&
            (revealed ? (
              <span className="rounded-[0.6cqw] bg-violet/12 px-[0.6cqw] font-display font-bold text-royal">{answer}</span>
            ) : (
              <Blank label={blankLabel} />
            ))}
        </span>
      ))}
    </span>
  );
}

function Blank({ label }: { label: string }) {
  return (
    <span className="inline-block h-[1.2em] w-[6em] translate-y-[0.2em] rounded-[0.6cqw] border-[0.2cqw] border-field bg-white">
      <span className="sr-only">{label}</span>
    </span>
  );
}
