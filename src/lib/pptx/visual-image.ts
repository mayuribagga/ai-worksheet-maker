import { readFileSync } from "node:fs";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";
import { drawVisual, viewBoxOf, type Prim } from "@/components/worksheet/visual-geometry";
import { picturePath, type PictureName } from "@/lib/pictures";
import type { Visual } from "@/lib/worksheet";

// Turns a drawing into a PNG for PowerPoint. PowerPoint, Keynote and Google
// Slides all show PNGs the same way, so drawings look exactly like they do
// on the site. The brand fonts are loaded from TrueType copies, because the
// renderer can't read the web fonts.

const fontDir = path.join(process.cwd(), "src/assets/fonts");
const fontFiles = [
  "sniglet-latin-400-normal.ttf",
  "sniglet-latin-800-normal.ttf",
  "fraunces-latin-700-normal.ttf",
  "noto-sans-math-latin-400-normal.ttf",
].map((f) => path.join(fontDir, f));

export function pictureFile(name: PictureName): string {
  return path.join(process.cwd(), "public", picturePath(name));
}

const pictureData = new Map<PictureName, string>();
function pictureUri(name: PictureName): string {
  let uri = pictureData.get(name);
  if (!uri) {
    uri = `data:image/png;base64,${readFileSync(pictureFile(name)).toString("base64")}`;
    pictureData.set(name, uri);
  }
  return uri;
}

const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function primSvg(p: Prim): string {
  const opacity = "opacity" in p && p.opacity !== undefined ? ` fill-opacity="${p.opacity}"` : "";
  const fill = (f?: string) => `fill="${f ?? "none"}"${opacity}`;
  const stroke = (s?: string, w?: number) => (s ? ` stroke="${s}" stroke-width="${w ?? 1}"` : "");
  switch (p.t) {
    case "rect":
      return `<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="${p.rx ?? 0}" ${fill(p.fill)}${stroke(p.stroke, p.sw)}/>`;
    case "circle":
      return `<circle cx="${p.cx}" cy="${p.cy}" r="${p.r}" ${fill(p.fill)}${stroke(p.stroke, p.sw)}/>`;
    case "line":
      return `<line x1="${p.x1}" y1="${p.y1}" x2="${p.x2}" y2="${p.y2}" stroke="${p.stroke}" stroke-width="${p.sw}" stroke-linecap="round"${p.dash ? ` stroke-dasharray="${p.dash}"` : ""}/>`;
    case "path":
      return `<path d="${p.d}" ${fill(p.fill)}${stroke(p.stroke, p.sw)} stroke-linejoin="round"/>`;
    case "text":
      return `<text x="${p.x}" y="${p.y}" font-size="${p.size}" text-anchor="${p.anchor}" fill="${p.fill}" font-family="${p.bold ? "Fraunces" : "Sniglet"}, Noto Sans Math" font-weight="${p.bold ? 700 : 400}">${escape(p.text)}</text>`;
    case "image":
      return `<image href="${pictureUri(p.picture)}" x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}"/>`;
  }
}

// The drawing as SVG markup, with its size. Picture groups and picture cards
// are laid out here, since the site draws those with HTML.
export function visualSvg(visual: Visual): { svg: string; width: number; height: number } {
  let width: number;
  let height: number;
  let viewBox: string;
  let body: string;

  if (visual.kind === "pictures") {
    const size = 40;
    const perRow = 5;
    let x = 0;
    const parts: string[] = [];
    let tallest = 0;
    visual.groups.forEach((group, g) => {
      if (g > 0 && visual.operator) {
        parts.push(`<text x="${x + 18}" y="${tallest / 2 + 50}" font-size="40" text-anchor="middle" fill="#004aad" font-family="Fraunces" font-weight="700">${visual.operator === "-" ? "−" : "+"}</text>`);
        x += 36;
      }
      const columns = Math.min(group.count, perRow);
      const rows = Math.ceil(group.count / perRow);
      const w = columns * (size + 4) + 16;
      const h = rows * (size + 4) + 16;
      tallest = Math.max(tallest, h);
      parts.push(`<rect x="${x}" y="2" width="${w}" height="${h}" rx="14" fill="none" stroke="#e2a9f1" stroke-width="2.5" stroke-dasharray="6 5"/>`);
      for (let i = 0; i < group.count; i++) {
        parts.push(`<image href="${pictureUri(group.picture)}" x="${x + 8 + (i % perRow) * (size + 4)}" y="${10 + Math.floor(i / perRow) * (size + 4)}" width="${size}" height="${size}"/>`);
      }
      x += w + 12;
    });
    width = x;
    height = tallest + 6;
    viewBox = `0 0 ${width} ${height}`;
    body = parts.join("");
  } else if (visual.kind === "picture-cards") {
    const w = 120;
    const h = 140;
    const perRow = 5;
    const parts = visual.cards.map((card, i) => {
      const x = (i % perRow) * (w + 12) + 2;
      const y = Math.floor(i / perRow) * (h + 12) + 2;
      const label = card.label
        ? `<text x="${x + w / 2}" y="${y + h - 18}" font-size="16" text-anchor="middle" fill="#004aad" font-family="Sniglet">${escape(card.label)}</text>`
        : `<line x1="${x + 14}" y1="${y + h - 20}" x2="${x + w - 14}" y2="${y + h - 20}" stroke="#241a4f" stroke-width="1.2"/>`;
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="white" stroke="#e9e1fb" stroke-width="2.5"/><image href="${pictureUri(card.picture)}" x="${x + 28}" y="${y + 14}" width="64" height="64"/>${label}`;
    });
    width = Math.min(visual.cards.length, perRow) * (w + 12) - 8;
    height = Math.ceil(visual.cards.length / perRow) * (h + 12) - 8;
    viewBox = `0 0 ${width} ${height}`;
    body = parts.join("");
  } else {
    const drawing = drawVisual(visual);
    width = drawing.width;
    height = drawing.height;
    viewBox = viewBoxOf(drawing);
    body = drawing.prims.map(primSvg).join("");
  }

  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${viewBox}">${body}</svg>`,
    width,
    height,
  };
}

// The drawing as a sharp PNG (3 times its size), as a data URI.
export function visualPng(visual: Visual): { data: string; width: number; height: number } {
  const { svg, width, height } = visualSvg(visual);
  const png = new Resvg(svg, {
    fitTo: { mode: "zoom", value: 3 },
    font: { fontFiles, loadSystemFonts: false, defaultFontFamily: "Sniglet" },
  })
    .render()
    .asPng();
  return { data: `data:image/png;base64,${Buffer.from(png).toString("base64")}`, width, height };
}
