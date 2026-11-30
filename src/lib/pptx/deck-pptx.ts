import PptxGenJS from "pptxgenjs";
import { slideLabels, deckLanguage, type SlideLabels } from "@/components/slides/labels";
import { kindLabel } from "@/components/worksheet/labels";
import { describeTopic } from "@/data/curriculum";
import { brand } from "@/lib/brand";
import type { SubjectId } from "@/data/subjects";
import type { Deck, Slide } from "@/lib/deck";
import { gradeBand, type GradeBand } from "@/lib/grade-bands";
import type { PictureName } from "@/lib/pictures";
import type { Visual, WorksheetMeta } from "@/lib/worksheet";
import { pictureFile, visualPng } from "./visual-image";

// A slideshow lesson as a PowerPoint file that also opens in Keynote and
// Google Slides. It follows the slides on the site: the same layouts,
// colours and drawings, with speaker notes on every slide. Practice and
// quick-check slides are followed by a copy with the answers shown, so the
// teacher can reveal them by moving to the next slide.
//
// Text uses Georgia and Trebuchet MS, which every computer has, so the
// slides look the same wherever they're opened and stay editable.

const W = 13.333;
const H = 7.5;
// One percent of the slide's width, matching the cqw sizes on the site.
const c = (n: number) => (n / 100) * W;
// Text sizes: 1cqw on the site is 9.6 points on a 13.333-inch slide.
const pt = (cqw: number) => Math.round(cqw * 9.6);

const colour = {
  ink: "004AAD",
  royal: "4513A8",
  violet: "8C52FF",
  orchid: "CB6CE6",
  orchidDeep: "9A3FB5",
  lilac: "E2A9F1",
  blush: "F6B4EF",
  sea: "2F7FB4",
  paper: "FBF8FF",
  text: "241A4F",
  muted: "625A8A",
  line: "E9E1FB",
  field: "857CAD",
  white: "FFFFFF",
  // Light tints of the brand colours, for panels and table cells.
  inkTint: "EEF3FA",
  violetTint: "F3EDFF",
  orchidTint: "FAF0FC",
  seaTint: "EEF5FA",
  royalTint: "F1EDF8",
  lilacTint: "FBF2FD",
  blushTint: "FEF4FD",
};

const spines: Record<SubjectId, string> = {
  math: colour.violet,
  french: colour.orchid,
  "french-immersion": colour.ink,
  science: colour.royal,
  "social-studies": colour.blush,
  history: colour.lilac,
  geography: colour.sea,
  "history-geography": colour.lilac,
};

// Header colours are dark enough for white text (WCAG AA), as on the site.
const columns = [
  { head: colour.ink, cell: colour.inkTint },
  { head: colour.royal, cell: colour.violetTint },
  { head: colour.orchidDeep, cell: colour.orchidTint },
  { head: "246A99", cell: colour.seaTint },
  { head: "00337A", cell: colour.royalTint },
];

const sizes: Record<GradeBand, { body: number; heading: number; title: number }> = {
  early: { body: 3.1, heading: 4.6, title: 6.4 },
  primary: { body: 2.8, heading: 4.2, title: 6 },
  junior: { body: 2.45, heading: 3.8, title: 5.6 },
  intermediate: { body: 2.2, heading: 3.5, title: 5.2 },
};

const display = "Georgia";
const body = "Trebuchet MS";

type Context = {
  pptx: PptxGenJS;
  labels: SlideLabels;
  size: { body: number; heading: number; title: number };
  footer: string;
  spine: string;
  total: number;
};

type Box = { x: number; y: number; w: number; h: number };

// The text area of a slide, inside the spine and above the footer.
const area: Box = { x: c(6), y: c(4), w: W - c(12), h: H - c(4) - c(7) };

export async function deckPptx(deck: Deck, meta: WorksheetMeta): Promise<Buffer> {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  pptx.title = deck.title;
  pptx.author = brand.owner;
  pptx.company = brand.name;

  const description = describeTopic(meta.grade, meta.subject, meta.topicId);
  const lang = deckLanguage(meta.subject, meta.grade);
  const context: Context = {
    pptx,
    labels: slideLabels(lang),
    size: sizes[gradeBand(meta.grade)],
    footer: `${description.gradeLabel} ${description.subjectName}`,
    spine: spines[meta.subject] ?? colour.violet,
    total: deck.slides.length,
  };

  deck.slides.forEach((slide, i) => {
    addSlide(context, slide, i, false);
    // A second copy with the answers, to reveal by moving forward.
    if (slide.layout === "practice" || slide.layout === "check") addSlide(context, slide, i, true);
  });

  return (await pptx.write({ outputType: "nodebuffer" })) as Buffer;
}

function addSlide(ctx: Context, slide: Slide, index: number, revealed: boolean) {
  const s = ctx.pptx.addSlide();
  s.addNotes(notesFor(slide, ctx.labels));

  if (slide.layout === "title") {
    s.background = { color: colour.ink };
    const hasPicture = Boolean(slide.picture);
    const textW = hasPicture ? W - c(7) - c(42) : W - c(14);
    s.addText(ctx.footer, { x: c(7), y: c(11), w: textW, h: c(4), fontFace: body, fontSize: pt(2), color: colour.lilac, margin: 0 });
    s.addText(slide.title, {
      x: c(7),
      y: c(15),
      w: textW,
      h: c(22),
      fontFace: display,
      fontSize: pt(ctx.size.title),
      bold: true,
      color: colour.white,
      valign: "bottom",
      margin: 0,
      fit: "shrink",
    });
    if (slide.subtitle) {
      s.addText(slide.subtitle, { x: c(7), y: c(39), w: textW, h: c(10), fontFace: body, fontSize: pt(2.6), color: "E6E8F5", valign: "top", margin: 0 });
    }
    if (slide.picture) {
      const d = c(30);
      const x = W - c(7) - d;
      const y = (H - d) / 2;
      s.addShape(ctx.pptx.ShapeType.ellipse, { x: x - c(1.4), y: y - c(1.4), w: d + c(2.8), h: d + c(2.8), fill: { color: colour.lilac, transparency: 55 }, line: { type: "none" } });
      s.addShape(ctx.pptx.ShapeType.ellipse, { x, y, w: d, h: d, fill: { color: colour.white }, line: { type: "none" } });
      const p = c(18);
      s.addImage({ path: pictureFile(slide.picture), x: x + (d - p) / 2, y: y + (d - p) / 2, w: p, h: p });
    }
    return;
  }

  s.background = { color: colour.white };
  s.addShape(ctx.pptx.ShapeType.rect, { x: 0, y: 0, w: c(1.1), h: H, fill: { color: ctx.spine }, line: { type: "none" } });
  s.addText(ctx.footer, { x: c(6), y: H - c(5), w: c(50), h: c(3), fontFace: body, fontSize: pt(1.45), color: colour.muted, margin: 0, valign: "middle" });
  s.addText(`${index + 1} / ${ctx.total}`, { x: W - c(26), y: H - c(5), w: c(20), h: c(3), fontFace: body, fontSize: pt(1.45), color: colour.muted, align: "right", margin: 0, valign: "middle" });

  layoutSlide(ctx, s, slide, revealed);
}

function heading(ctx: Context, s: PptxGenJS.Slide, text: string, box: Box = area): number {
  const h = c(ctx.size.heading * 1.5);
  s.addText(text, { x: box.x, y: box.y, w: box.w, h, fontFace: display, fontSize: pt(ctx.size.heading), bold: true, color: colour.ink, margin: 0, valign: "top", fit: "shrink" });
  return h + c(2.4);
}

function bullets(
  ctx: Context,
  s: PptxGenJS.Slide,
  points: string[],
  box: Box,
  options: { tick?: boolean; color?: string; valign?: "top" | "middle" } = {},
) {
  s.addText(
    points.map((p) => ({
      text: p,
      options: {
        bullet: options.tick ? { code: "2714", indent: 22 } : { code: "25CF", indent: 22 },
        breakLine: true,
        paraSpaceAfter: 10,
      },
    })),
    { ...box, fontFace: body, fontSize: pt(ctx.size.body), color: options.color ?? colour.text, valign: options.valign ?? "middle", margin: 0, fit: "shrink" },
  );
}

// Puts a drawing or picture in a box, as large as fits without stretching.
function figure(ctx: Context, s: PptxGenJS.Slide, box: Box, visual?: Visual, picture?: PictureName) {
  if (visual) {
    const image = visualPng(visual);
    const scale = Math.min(box.w / image.width, box.h / image.height);
    const w = image.width * scale;
    const h = image.height * scale;
    s.addImage({ data: image.data, x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h });
  } else if (picture) {
    const d = Math.min(c(24), box.w, box.h);
    const x = box.x + (box.w - d) / 2;
    const y = box.y + (box.h - d) / 2;
    s.addShape(ctx.pptx.ShapeType.roundRect, { x, y, w: d, h: d, fill: { color: colour.lilacTint }, line: { type: "none" }, rectRadius: 0.4 });
    const p = d * 0.62;
    s.addImage({ path: pictureFile(picture), x: x + (d - p) / 2, y: y + (d - p) / 2, w: p, h: p });
  }
}

// Splits a box into a text column and a figure column.
function split(box: Box, textShare: number): [Box, Box] {
  const gap = c(4);
  const tw = (box.w - gap) * textShare;
  return [
    { ...box, w: tw },
    { ...box, x: box.x + tw + gap, w: box.w - tw - gap },
  ];
}

function below(box: Box, offset: number): Box {
  return { ...box, y: box.y + offset, h: box.h - offset };
}

function layoutSlide(ctx: Context, s: PptxGenJS.Slide, slide: Exclude<Slide, { layout: "title" }>, revealed: boolean) {
  const { pptx, labels, size } = ctx;
  switch (slide.layout) {
    case "goals": {
      const [left, right] = split(area, 0.5);
      s.addShape(pptx.ShapeType.roundRect, { ...left, fill: { color: colour.ink }, line: { type: "none" }, rectRadius: 0.25 });
      s.addShape(pptx.ShapeType.roundRect, { ...right, fill: { color: colour.lilacTint }, line: { color: colour.lilac, width: 2.5 }, rectRadius: 0.25 });
      const pad = c(3);
      const inner = (b: Box): Box => ({ x: b.x + pad, y: b.y + pad, w: b.w - 2 * pad, h: b.h - 2 * pad });
      const l = inner(left);
      const r = inner(right);
      // Room for a heading on two lines ("Nos buts d'apprentissage").
      const headH = c(8);
      s.addText(labels.goals, { x: l.x, y: l.y, w: l.w, h: headH, fontFace: display, fontSize: pt(3), bold: true, color: colour.white, margin: 0, valign: "top" });
      s.addText(slide.goals.map((g) => ({ text: g, options: { breakLine: true, paraSpaceAfter: 14 } })), {
        ...below(l, headH + c(1.5)),
        fontFace: body,
        fontSize: pt(size.body),
        color: colour.white,
        valign: "top",
        margin: 0,
        fit: "shrink",
      });
      s.addText(labels.criteria, { x: r.x, y: r.y, w: r.w, h: headH, fontFace: display, fontSize: pt(3), bold: true, color: colour.royal, margin: 0, valign: "top" });
      bullets(ctx, s, slide.criteria, below(r, headH + c(1.5)), { tick: true, valign: "top" });
      return;
    }

    case "question": {
      const [text, pic] = slide.picture ? split(area, 0.7) : [area, undefined];
      s.addShape(pptx.ShapeType.roundRect, { x: text.x, y: text.y + c(4), w: c(slide.label.length * 1.15 + 4), h: c(3.6), fill: { color: colour.blushTint }, line: { color: colour.blush, width: 1 }, rectRadius: 0.5 });
      s.addText(slide.label, { x: text.x, y: text.y + c(4), w: c(slide.label.length * 1.15 + 4), h: c(3.6), fontFace: body, fontSize: pt(1.9), color: colour.royal, align: "center", valign: "middle", margin: 0 });
      s.addText(slide.question, {
        x: text.x,
        y: text.y + c(10),
        w: text.w,
        h: c(18),
        fontFace: display,
        fontSize: pt(size.heading),
        bold: true,
        color: colour.ink,
        valign: "middle",
        margin: 0,
        fit: "shrink",
      });
      if (slide.prompts?.length) {
        // Each sentence starter gets a bubble sized to its words, in rows.
        const gap = c(1.2);
        const fontCqw = Math.min(size.body, 2.3);
        const h = c(fontCqw * 2.4);
        let x = text.x;
        let y = text.y + c(31);
        for (const p of slide.prompts) {
          const w = Math.min(text.w, c(p.length * fontCqw * 0.52 + 4));
          if (x + w > text.x + text.w) {
            x = text.x;
            y += h + gap;
          }
          const box = { x, y, w, h };
          s.addShape(pptx.ShapeType.roundRect, { ...box, fill: { color: colour.violetTint }, line: { color: colour.violet, width: 1.5 }, rectRadius: 0.2 });
          s.addText(p, { ...box, fontFace: body, fontSize: pt(fontCqw), color: colour.text, align: "center", valign: "middle", margin: 0, fit: "shrink" });
          x += w + gap;
        }
      }
      if (pic && slide.picture) {
        const d = Math.min(c(24), pic.w);
        const x = pic.x + (pic.w - d) / 2;
        const y = pic.y + (pic.h - d) / 2;
        s.addShape(pptx.ShapeType.ellipse, { x, y, w: d, h: d, fill: { color: colour.blushTint }, line: { type: "none" } });
        const p = d * 0.6;
        s.addImage({ path: pictureFile(slide.picture), x: x + (d - p) / 2, y: y + (d - p) / 2, w: p, h: p });
      }
      return;
    }

    case "content": {
      const top = heading(ctx, s, slide.heading);
      const rest = below(area, top);
      if (slide.visual || slide.picture) {
        const [text, fig] = split(rest, 0.47);
        bullets(ctx, s, slide.points, text);
        figure(ctx, s, fig, slide.visual, slide.picture);
      } else {
        bullets(ctx, s, slide.points, rest);
      }
      return;
    }

    case "vocabulary": {
      const top = heading(ctx, s, slide.heading);
      const rest = below(area, top);
      const cols = slide.terms.length <= 4 ? 2 : 3;
      const rows = Math.ceil(slide.terms.length / cols);
      const gap = c(1.8);
      const cw = (rest.w - gap * (cols - 1)) / cols;
      const ch = Math.min(c(14), (rest.h - gap * (rows - 1)) / rows);
      const startY = rest.y + (rest.h - (ch * rows + gap * (rows - 1))) / 2;
      slide.terms.forEach((t, i) => {
        const x = rest.x + (i % cols) * (cw + gap);
        const y = startY + Math.floor(i / cols) * (ch + gap);
        s.addShape(pptx.ShapeType.roundRect, { x, y, w: cw, h: ch, fill: { color: colour.paper }, line: { color: colour.line, width: 2 }, rectRadius: 0.18 });
        let tx = x + c(1.8);
        if (t.picture) {
          const p = Math.min(c(6), ch - c(3));
          s.addImage({ path: pictureFile(t.picture), x: tx, y: y + (ch - p) / 2, w: p, h: p });
          tx += p + c(1.6);
        }
        s.addText(
          [
            { text: t.term, options: { fontFace: display, bold: true, color: colour.royal, fontSize: pt(size.body), breakLine: true } },
            { text: t.meaning, options: { fontFace: body, color: colour.text, fontSize: pt(1.9) } },
          ],
          { x: tx, y, w: x + cw - tx - c(1.4), h: ch, valign: "middle", margin: 0, fit: "shrink" },
        );
      });
      return;
    }

    case "table": {
      const top = heading(ctx, s, slide.heading);
      const rest = below(area, top);
      const fontSize = pt(slide.rows.length > 4 || slide.columns.length > 3 ? 1.75 : 1.95);
      const rows: PptxGenJS.TableRow[] = [
        slide.columns.map((col, i) => ({
          text: col,
          options: { bold: true, fontFace: display, color: colour.white, fill: { color: columns[i % columns.length].head } },
        })),
        ...slide.rows.map((row) =>
          row.map((cell, i) => ({
            text: cell,
            options: {
              bold: i === 0,
              color: i === 0 ? colour.ink : colour.text,
              fill: { color: columns[i % columns.length].cell },
            },
          })),
        ),
      ];
      const noteH = slide.note ? c(4) : 0;
      s.addTable(rows, {
        x: rest.x,
        y: rest.y,
        w: rest.w,
        fontFace: body,
        fontSize,
        border: { type: "solid", pt: 3, color: colour.white },
        margin: [5, 8, 5, 8],
        valign: "middle",
        autoPage: false,
      });
      if (slide.note) {
        s.addText(slide.note, { x: rest.x, y: area.y + area.h - noteH, w: rest.w, h: noteH, fontFace: body, fontSize: pt(1.8), color: colour.muted, margin: 0, valign: "bottom" });
      }
      return;
    }

    case "compare": {
      const top = heading(ctx, s, slide.heading);
      const [left, right] = split(below(area, top), 0.5);
      [
        { side: slide.left, box: left, fill: colour.violetTint, line: colour.violet, title: colour.royal },
        { side: slide.right, box: right, fill: colour.seaTint, line: colour.sea, title: colour.sea },
      ].forEach(({ side, box, fill, line, title }) => {
        s.addShape(pptx.ShapeType.roundRect, { ...box, fill: { color: fill }, line: { color: line, width: 2 }, rectRadius: 0.22 });
        const pad = c(2.6);
        let tx = box.x + pad;
        if (side.picture) {
          s.addImage({ path: pictureFile(side.picture), x: tx, y: box.y + pad, w: c(5), h: c(5) });
          tx += c(6.4);
        }
        s.addText(side.title, { x: tx, y: box.y + pad, w: box.x + box.w - pad - tx, h: c(5), fontFace: display, fontSize: pt(3), bold: true, color: title, margin: 0, valign: "middle" });
        bullets(ctx, s, side.points, { x: box.x + pad, y: box.y + pad + c(7), w: box.w - 2 * pad, h: box.h - 2 * pad - c(7) }, { valign: "top" });
      });
      return;
    }

    case "example": {
      const top = heading(ctx, s, slide.heading);
      const rest = below(area, top);
      const [text, fig] = slide.visual ? split(rest, 0.55) : [rest, undefined];
      const problemH = c(size.body * 2.6);
      s.addShape(pptx.ShapeType.roundRect, { x: text.x, y: text.y, w: text.w, h: problemH, fill: { color: colour.white }, line: { color: colour.ink, width: 2.5 }, rectRadius: 0.15 });
      s.addText(slide.problem, { x: text.x + c(2), y: text.y, w: text.w - c(4), h: problemH, fontFace: body, fontSize: pt(size.body), bold: true, color: colour.ink, valign: "middle", margin: 0, fit: "shrink" });
      // A long answer wraps, so its box grows to fit.
      const answerChars = labels.answer.length + slide.answer.length + 1;
      const answerLines = Math.min(3, Math.ceil((answerChars * size.body * 0.5) / ((text.w - c(4)) / c(1))));
      const answerH = c(size.body * (1.35 * answerLines + 0.9));
      const stepsBox = { x: text.x, y: text.y + problemH + c(1.8), w: text.w, h: text.h - problemH - answerH - c(3.6) };
      s.addText(
        slide.steps.map((step) => ({ text: step, options: { bullet: { type: "number" as const, indent: 26 }, breakLine: true, paraSpaceAfter: 8 } })),
        { ...stepsBox, fontFace: body, fontSize: pt(size.body), color: colour.text, valign: "middle", margin: 0, fit: "shrink" },
      );
      s.addShape(pptx.ShapeType.roundRect, { x: text.x, y: text.y + text.h - answerH, w: text.w, h: answerH, fill: { color: colour.royal }, line: { type: "none" }, rectRadius: answerLines > 1 ? 0.2 : 0.5 });
      s.addText(
        [
          { text: `${labels.answer} `, options: { fontFace: display, bold: true } },
          { text: slide.answer, options: { fontFace: body } },
        ],
        { x: text.x + c(2), y: text.y + text.h - answerH, w: text.w - c(4), h: answerH, fontSize: pt(size.body), color: colour.white, valign: "middle", margin: 0, fit: "shrink" },
      );
      if (fig) figure(ctx, s, fig, slide.visual);
      return;
    }

    case "practice": {
      const top = heading(ctx, s, revealed ? `${slide.heading} (${labels.answers.toLowerCase()})` : slide.heading);
      s.addText(slide.instructions, { x: area.x, y: area.y + top - c(2), w: area.w, h: c(3.2), fontFace: body, fontSize: pt(2), color: colour.muted, margin: 0 });
      const rest = below(area, top + c(2.4));
      const [text, fig] = slide.visual ? split(rest, 0.58) : [rest, undefined];
      s.addText(
        slide.tasks.flatMap((task, i) => taskRuns(task, i + 1, revealed)),
        { ...text, fontFace: body, fontSize: pt(size.body), color: colour.text, valign: "middle", margin: 0, fit: "shrink" },
      );
      if (fig) figure(ctx, s, fig, slide.visual);
      return;
    }

    case "check": {
      s.addText(slide.heading, { x: area.x, y: area.y, w: area.w, h: c(3), fontFace: body, fontSize: pt(1.9), color: colour.royal, margin: 0 });
      const qBox = { ...area, y: area.y + c(3.4) };
      const top = heading(ctx, s, slide.question, qBox) + c(3.4);
      const rest = below(area, top);
      const [text, fig] = slide.visual ? split(rest, 0.58) : [rest, undefined];
      const twoColumns = slide.choices.length > 2 && !slide.visual;
      const cols = twoColumns ? 2 : 1;
      const rows = Math.ceil(slide.choices.length / cols);
      const gap = c(1.2);
      const explanationH = revealed ? c(7) : 0;
      const ch = Math.min(c(size.body * 2.6), (text.h - explanationH - gap * rows) / rows);
      const cw = (text.w - gap * (cols - 1)) / cols;
      slide.choices.forEach((choice, i) => {
        const correct = i === slide.answerIndex;
        const x = text.x + (i % cols) * (cw + gap);
        const y = text.y + Math.floor(i / cols) * (ch + gap);
        const on = revealed && correct;
        s.addShape(pptx.ShapeType.roundRect, {
          x,
          y,
          w: cw,
          h: ch,
          fill: { color: on ? colour.royal : colour.paper, transparency: revealed && !correct ? 40 : 0 },
          line: { color: on ? colour.royal : colour.line, width: 2.5 },
          rectRadius: 0.2,
        });
        s.addText(
          [
            { text: `${"ABCD"[i]}   `, options: { fontFace: display, bold: true, color: on ? colour.white : colour.royal } },
            { text: choice, options: { fontFace: body, color: on ? colour.white : revealed ? colour.muted : colour.text } },
          ],
          { x: x + c(1.8), y, w: cw - c(3.6), h: ch, fontSize: pt(size.body), valign: "middle", margin: 0, fit: "shrink" },
        );
      });
      if (revealed) {
        s.addText(slide.explanation, { x: text.x, y: text.y + rows * (ch + gap) + c(1), w: text.w, h: explanationH, fontFace: body, fontSize: pt(2), color: colour.text, valign: "middle", margin: 0, fit: "shrink" });
      }
      if (fig) figure(ctx, s, fig, slide.visual);
      return;
    }

    case "summary": {
      const top = heading(ctx, s, slide.heading);
      const rest = below(area, top);
      if (slide.exitTicket) {
        const [text, ticket] = split(rest, 0.56);
        bullets(ctx, s, slide.points, text, { tick: true });
        const h = Math.min(ticket.h, c(22));
        const box = { ...ticket, y: ticket.y + (ticket.h - h) / 2, h };
        s.addShape(pptx.ShapeType.roundRect, { ...box, fill: { color: colour.blushTint }, line: { color: colour.orchid, width: 2.5, dashType: "dash" }, rectRadius: 0.22 });
        s.addText(
          [
            { text: labels.exitTicket, options: { fontFace: display, bold: true, color: colour.orchidDeep, fontSize: pt(2.4), breakLine: true, paraSpaceAfter: 8 } },
            { text: slide.exitTicket, options: { fontFace: body, color: colour.text, fontSize: pt(size.body) } },
          ],
          { x: box.x + c(2.6), y: box.y + c(2), w: box.w - c(5.2), h: box.h - c(4), valign: "top", margin: 0, fit: "shrink" },
        );
      } else {
        bullets(ctx, s, slide.points, rest, { tick: true });
      }
      return;
    }
  }
}

// One practice task as numbered text, with its blank shown as a line or,
// once revealed, the answer.
function taskRuns(task: { prompt: string; answer: string }, number: number, revealed: boolean): PptxGenJS.TextProps[] {
  const parts = task.prompt.split(/_{3,}/);
  const fill = (): PptxGenJS.TextProps =>
    revealed
      ? { text: task.answer, options: { bold: true, color: colour.royal } }
      : { text: "________", options: { color: colour.field } };
  const runs: PptxGenJS.TextProps[] = [];
  if (parts.length === 1) {
    runs.push({ text: `${task.prompt} ` }, fill());
  } else {
    parts.forEach((part, i) => {
      if (part) runs.push({ text: part });
      if (i < parts.length - 1) runs.push(fill());
    });
  }
  // The number is written out, since numbered lists don't survive every
  // app when a paragraph mixes styles. The last run ends the paragraph.
  runs.unshift({ text: `${number}.  `, options: { bold: true, color: colour.royal, fontFace: display, paraSpaceAfter: 14 } });
  runs[runs.length - 1] = { text: runs[runs.length - 1].text, options: { ...runs[runs.length - 1].options, breakLine: true } };
  return runs;
}

function notesFor(slide: Slide, labels: SlideLabels): string {
  const answers =
    slide.layout === "practice"
      ? slide.tasks.map((t, i) => `${i + 1}. ${t.answer}`).join("\n")
      : slide.layout === "check"
        ? `${"ABCD"[slide.answerIndex]}. ${slide.choices[slide.answerIndex]}\n${slide.explanation}`
        : "";
  return [slide.notes, answers && `${labels.answers}:\n${answers}`].filter(Boolean).join("\n\n");
}

// "grade-5-core-french-present-tense-of-er-ir-and-re-verbs-slideshow-lesson.pptx"
export function pptxFileName(meta: WorksheetMeta): string {
  const description = describeTopic(meta.grade, meta.subject, meta.topicId);
  const slug = [description.gradeLabel, description.subjectName, description.topicName, kindLabel("slides", "en")]
    .join(" ")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return `${slug || "lesson"}.pptx`;
}
