import type { PictureName } from "@/lib/pictures";
import type { Visual } from "@/lib/worksheet";

// Turns a visual (ten-frame, number line, clock…) into simple shapes:
// rectangles, circles, lines, paths, text and pictures. The web page and the
// PDF each draw these shapes their own way, so both always match.

export type Prim =
  // `opacity` applies to the fill only. Colours are always hex, because the
  // PDF renderer doesn't understand rgba().
  | { t: "rect"; x: number; y: number; w: number; h: number; fill?: string; stroke?: string; sw?: number; rx?: number; opacity?: number }
  | { t: "circle"; cx: number; cy: number; r: number; fill?: string; stroke?: string; sw?: number; opacity?: number }
  | { t: "line"; x1: number; y1: number; x2: number; y2: number; stroke: string; sw: number; dash?: string }
  | { t: "path"; d: string; fill?: string; stroke?: string; sw?: number; opacity?: number }
  | { t: "text"; x: number; y: number; text: string; size: number; anchor: "start" | "middle" | "end"; fill: string; bold?: boolean }
  | { t: "image"; x: number; y: number; w: number; h: number; picture: PictureName };

// `left` is where the drawing starts on the x axis (0 unless a label sticks
// out to the left); renderers use it in the viewBox so nothing is cut off.
export type Drawing = { width: number; height: number; prims: Prim[]; description: string; left?: number };

export function viewBoxOf(d: Drawing): string {
  return `${d.left ?? 0} 0 ${d.width} ${d.height}`;
}

// Roughly how far text reaches to the left of its anchor point.
function textLeft(p: Extract<Prim, { t: "text" }>): number {
  const w = p.text.length * p.size * 0.58;
  return p.anchor === "end" ? p.x - w : p.anchor === "middle" ? p.x - w / 2 : p.x;
}

// Widens the drawing to the left when a label would be clipped.
function fitLeft(d: Drawing): Drawing {
  const texts = d.prims.filter((p): p is Extract<Prim, { t: "text" }> => p.t === "text");
  const min = Math.min(0, ...texts.map(textLeft));
  if (min >= 0) return d;
  const left = Math.floor(min) - 2;
  return { ...d, left, width: d.width - left };
}

// Print-friendly colours from the brand palette.
const ink = "#004aad";
const text = "#241a4f";
const muted = "#625a8a";
const line = "#b9b0d6";
const counter = "#8c52ff";
const shade = "#e2a9f1";
const paper = "#fbf8ff";

export function drawVisual(v: Exclude<Visual, { kind: "pictures" } | { kind: "picture-cards" }>): Drawing {
  return fitLeft(drawRaw(v));
}

function drawRaw(v: Exclude<Visual, { kind: "pictures" } | { kind: "picture-cards" }>): Drawing {
  // Every kind of drawing is handled below; TypeScript checks none is missed.
  switch (v.kind) {
    case "ten-frame":
      return tenFrame(v.filled);
    case "number-line":
      return numberLine(v);
    case "fraction":
      return v.model === "bar" ? fractionBar(v.parts, v.shaded) : fractionCircle(v.parts, v.shaded);
    case "bar-graph":
      return barGraph(v);
    case "clock":
      return clock(v.hour, v.minute);
    case "grid-map":
      return gridMap(v);
    case "shapes":
      return shapes(v.shapes, v.labelled ?? false);
    case "array":
      return array(v.rows, v.columns, v.picture);
    case "base-ten":
      return baseTen(v.hundreds, v.tens, v.ones);
    case "coins":
      return coins(v.money);
    case "coordinate-plane":
      return coordinatePlane(v);
    case "angle":
      return angle(v.degrees, v.showMeasure ?? false);
    case "measured-shape":
      return measuredShape(v.shape, v.labels);
    case "circle-graph":
      return circleGraph(v);
    case "line-graph":
      return lineGraph(v);
    case "timeline":
      return timeline(v.title, v.events);
    case "venn":
      return venn(v);
    case "flow":
      return flow(v.style, v.steps);
  }
}

function tenFrame(filled: number): Drawing {
  const cell = 34;
  const frames = filled > 10 ? 2 : 1;
  const prims: Prim[] = [];
  for (let f = 0; f < frames; f++) {
    const ox = f * (cell * 5 + 18);
    for (let i = 0; i < 10; i++) {
      const x = ox + (i % 5) * cell;
      const y = Math.floor(i / 5) * cell;
      prims.push({ t: "rect", x, y, w: cell, h: cell, fill: "white", stroke: ink, sw: 2 });
      if (f * 10 + i < filled) {
        prims.push({ t: "circle", cx: x + cell / 2, cy: y + cell / 2, r: cell * 0.33, fill: counter });
      }
    }
  }
  return {
    width: frames * cell * 5 + (frames - 1) * 18 + 2,
    height: cell * 2 + 2,
    prims: prims.map((p) => shift(p, 1, 1)),
    description: `${frames === 2 ? "Two ten-frames" : "A ten-frame"} with ${filled} counters`,
  };
}

function numberLine(v: { start: number; end: number; step: number; marked?: number[]; hideLabels?: boolean }): Drawing {
  const width = 460;
  const left = 22;
  const right = width - 22;
  const y = 26;
  const steps = Math.round((v.end - v.start) / v.step);
  const xFor = (n: number) => left + ((n - v.start) / (v.end - v.start)) * (right - left);
  const prims: Prim[] = [
    { t: "line", x1: 4, y1: y, x2: width - 4, y2: y, stroke: ink, sw: 2 },
    { t: "path", d: `M4 ${y} l9 -6 v12 z`, fill: ink },
    { t: "path", d: `M${width - 4} ${y} l-9 -6 v12 z`, fill: ink },
  ];
  for (let i = 0; i <= steps; i++) {
    const n = round(v.start + i * v.step);
    const x = xFor(n);
    prims.push({ t: "line", x1: x, y1: y - 8, x2: x, y2: y + 8, stroke: ink, sw: 2 });
    if (!v.hideLabels) {
      prims.push({ t: "text", x, y: y + 24, text: formatNumber(n), size: 12, anchor: "middle", fill: text });
    } else {
      prims.push({ t: "line", x1: x - 10, y1: y + 26, x2: x + 10, y2: y + 26, stroke: line, sw: 1 });
    }
  }
  for (const m of v.marked ?? []) {
    prims.push({ t: "circle", cx: xFor(m), cy: y, r: 6, fill: counter });
  }
  return {
    width,
    height: 50,
    prims,
    description: `Number line from ${formatNumber(v.start)} to ${formatNumber(v.end)}, counting by ${formatNumber(v.step)}${
      v.marked?.length ? `, with points marked at ${v.marked.map(formatNumber).join(", ")}` : ""
    }`,
  };
}

function fractionBar(parts: number, shaded: number): Drawing {
  const width = 300;
  const h = 44;
  const w = width / parts;
  const prims: Prim[] = [];
  for (let i = 0; i < parts; i++) {
    prims.push({ t: "rect", x: 1 + i * w, y: 1, w, h, fill: i < shaded ? shade : "white", stroke: ink, sw: 2 });
  }
  return { width: width + 2, height: h + 2, prims, description: `A bar split into ${parts} equal parts, ${shaded} shaded` };
}

function fractionCircle(parts: number, shaded: number): Drawing {
  const r = 52;
  const c = r + 2;
  const prims: Prim[] = [];
  if (parts === 1) {
    prims.push({ t: "circle", cx: c, cy: c, r, fill: shaded ? shade : "white", stroke: ink, sw: 2 });
  } else {
    for (let i = 0; i < parts; i++) {
      const a1 = (i / parts) * Math.PI * 2 - Math.PI / 2;
      const a2 = ((i + 1) / parts) * Math.PI * 2 - Math.PI / 2;
      const large = a2 - a1 > Math.PI ? 1 : 0;
      const d = `M${c} ${c} L${round(c + r * Math.cos(a1))} ${round(c + r * Math.sin(a1))} A${r} ${r} 0 ${large} 1 ${round(
        c + r * Math.cos(a2),
      )} ${round(c + r * Math.sin(a2))} Z`;
      prims.push({ t: "path", d, fill: i < shaded ? shade : "white", stroke: ink, sw: 2 });
    }
  }
  return { width: c * 2, height: c * 2, prims, description: `A circle split into ${parts} equal parts, ${shaded} shaded` };
}

function barGraph(v: { title: string; categories: string[]; values: number[]; valueLabel: string }): Drawing {
  const max = Math.max(...v.values);
  const step = niceStep(max);
  const top = Math.ceil(max / step) * step;
  const plotLeft = 44;
  const plotTop = 30;
  const plotHeight = 150;
  const barSpace = Math.min(70, 380 / v.categories.length);
  const plotWidth = barSpace * v.categories.length;
  const width = plotLeft + plotWidth + 10;
  const height = plotTop + plotHeight + 40;
  const yFor = (n: number) => plotTop + plotHeight - (n / top) * plotHeight;
  const prims: Prim[] = [
    { t: "text", x: plotLeft + plotWidth / 2, y: 13, text: v.title, size: 13, anchor: "middle", fill: ink, bold: true },
    { t: "text", x: 2, y: plotTop - 10, text: v.valueLabel, size: 10, anchor: "start", fill: muted },
  ];
  for (let n = 0; n <= top + 1e-9; n += step) {
    const y = yFor(n);
    prims.push({ t: "line", x1: plotLeft, y1: y, x2: plotLeft + plotWidth, y2: y, stroke: "#e4def3", sw: 1 });
    prims.push({ t: "text", x: plotLeft - 6, y: y + 4, text: formatNumber(round(n)), size: 10, anchor: "end", fill: text });
  }
  v.categories.forEach((category, i) => {
    const x = plotLeft + i * barSpace + barSpace * 0.18;
    const w = barSpace * 0.64;
    const y = yFor(v.values[i]);
    prims.push({ t: "rect", x, y, w, h: plotTop + plotHeight - y, fill: i % 2 ? shade : counter, stroke: ink, sw: 1 });
    prims.push({ t: "text", x: x + w / 2, y: plotTop + plotHeight + 16, text: category, size: 10, anchor: "middle", fill: text });
  });
  prims.push({ t: "line", x1: plotLeft, y1: plotTop, x2: plotLeft, y2: plotTop + plotHeight, stroke: ink, sw: 2 });
  prims.push({ t: "line", x1: plotLeft, y1: plotTop + plotHeight, x2: plotLeft + plotWidth, y2: plotTop + plotHeight, stroke: ink, sw: 2 });
  return {
    width,
    height,
    prims,
    description: `Bar graph, ${v.title}: ${v.categories.map((c, i) => `${c} ${formatNumber(v.values[i])}`).join(", ")}`,
  };
}

function clock(hour: number, minute: number): Drawing {
  const r = 62;
  const c = r + 4;
  const prims: Prim[] = [{ t: "circle", cx: c, cy: c, r, fill: "white", stroke: ink, sw: 3 }];
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const inner = i % 5 === 0 ? r - 9 : r - 4;
    prims.push({
      t: "line",
      x1: c + inner * Math.sin(a),
      y1: c - inner * Math.cos(a),
      x2: c + (r - 1) * Math.sin(a),
      y2: c - (r - 1) * Math.cos(a),
      stroke: i % 5 === 0 ? ink : line,
      sw: i % 5 === 0 ? 2 : 1,
    });
  }
  for (let n = 1; n <= 12; n++) {
    const a = (n / 12) * Math.PI * 2;
    prims.push({ t: "text", x: c + (r - 20) * Math.sin(a), y: c - (r - 20) * Math.cos(a) + 4.5, text: String(n), size: 12, anchor: "middle", fill: text });
  }
  const hourAngle = (((hour % 12) + minute / 60) / 12) * Math.PI * 2;
  const minuteAngle = (minute / 60) * Math.PI * 2;
  prims.push({ t: "line", x1: c, y1: c, x2: c + 32 * Math.sin(hourAngle), y2: c - 32 * Math.cos(hourAngle), stroke: ink, sw: 5 });
  prims.push({ t: "line", x1: c, y1: c, x2: c + 50 * Math.sin(minuteAngle), y2: c - 50 * Math.cos(minuteAngle), stroke: counter, sw: 3 });
  prims.push({ t: "circle", cx: c, cy: c, r: 4, fill: ink });
  return {
    width: c * 2,
    height: c * 2,
    prims,
    description: `Analog clock showing ${hour}:${String(minute).padStart(2, "0")}`,
  };
}

function gridMap(v: {
  title: string;
  columns: number;
  rows: number;
  places: { label: string; picture?: PictureName; column: number; row: number }[];
  compass?: boolean;
}): Drawing {
  const cell = 56;
  const left = 20;
  const top = 38;
  const prims: Prim[] = [
    { t: "text", x: left + (v.columns * cell) / 2, y: 13, text: v.title, size: 13, anchor: "middle", fill: ink, bold: true },
  ];
  for (let c = 0; c < v.columns; c++) {
    prims.push({ t: "text", x: left + c * cell + cell / 2, y: top - 6, text: String.fromCharCode(65 + c), size: 11, anchor: "middle", fill: muted, bold: true });
  }
  for (let r = 0; r < v.rows; r++) {
    prims.push({ t: "text", x: left - 8, y: top + r * cell + cell / 2 + 4, text: String(r + 1), size: 11, anchor: "middle", fill: muted, bold: true });
    for (let c = 0; c < v.columns; c++) {
      prims.push({ t: "rect", x: left + c * cell, y: top + r * cell, w: cell, h: cell, fill: (r + c) % 2 ? paper : "white", stroke: line, sw: 1 });
    }
  }
  for (const place of v.places) {
    const x = left + (place.column - 1) * cell;
    const y = top + (place.row - 1) * cell;
    if (place.picture) {
      prims.push({ t: "image", x: x + cell / 2 - 14, y: y + 5, w: 28, h: 28, picture: place.picture });
      prims.push({ t: "text", x: x + cell / 2, y: y + cell - 8, text: shorten(place.label, 10), size: 9, anchor: "middle", fill: text });
    } else {
      prims.push({ t: "circle", cx: x + cell / 2, cy: y + cell / 2 - 6, r: 5, fill: counter });
      prims.push({ t: "text", x: x + cell / 2, y: y + cell - 10, text: shorten(place.label, 10), size: 9, anchor: "middle", fill: text });
    }
  }
  let width = left + v.columns * cell + 4;
  if (v.compass) {
    const cx = width + 34;
    const cy = top + 40;
    prims.push({ t: "path", d: `M${cx} ${cy - 26} l7 20 h-14 z`, fill: ink });
    prims.push({ t: "path", d: `M${cx} ${cy + 26} l7 -20 h-14 z`, fill: "white", stroke: ink, sw: 1.5 });
    prims.push({ t: "line", x1: cx - 24, y1: cy, x2: cx + 24, y2: cy, stroke: ink, sw: 1.5 });
    prims.push({ t: "text", x: cx, y: cy - 30, text: "N", size: 12, anchor: "middle", fill: ink, bold: true });
    prims.push({ t: "text", x: cx, y: cy + 40, text: "S", size: 11, anchor: "middle", fill: muted });
    prims.push({ t: "text", x: cx - 32, y: cy + 4, text: "W", size: 11, anchor: "middle", fill: muted });
    prims.push({ t: "text", x: cx + 32, y: cy + 4, text: "E", size: 11, anchor: "middle", fill: muted });
    width += 76;
  }
  return {
    width,
    height: top + v.rows * cell + 4,
    prims,
    description: `Grid map, ${v.title}, ${v.columns} columns (A to ${String.fromCharCode(64 + v.columns)}) and ${v.rows} rows: ${v.places
      .map((p) => `${p.label} at ${String.fromCharCode(64 + p.column)}${p.row}`)
      .join(", ")}${v.compass ? ". North is at the top." : ""}`,
  };
}

const shapeLabels: Record<string, string> = {
  circle: "circle",
  triangle: "triangle",
  square: "square",
  rectangle: "rectangle",
  pentagon: "pentagon",
  hexagon: "hexagon",
  octagon: "octagon",
  rhombus: "rhombus",
  trapezoid: "trapezoid",
  parallelogram: "parallelogram",
};

function shapes(list: string[], labelled: boolean): Drawing {
  const box = 92;
  const prims: Prim[] = [];
  list.forEach((name, i) => {
    const ox = i * (box + 12);
    const cx = ox + box / 2;
    const cy = 44;
    const style = { fill: i % 2 ? "#f6e9fb" : "#efe7ff", stroke: ink, sw: 2.5 };
    if (name === "circle") prims.push({ t: "circle", cx, cy, r: 36, ...style });
    else prims.push({ t: "path", d: shapePath(name, cx, cy), ...style });
    if (labelled) prims.push({ t: "text", x: cx, y: 102, text: shapeLabels[name], size: 11, anchor: "middle", fill: text });
    else prims.push({ t: "line", x1: cx - 34, y1: 104, x2: cx + 34, y2: 104, stroke: line, sw: 1 });
  });
  return {
    width: list.length * (box + 12) - 12,
    height: 110,
    prims,
    description: labelled ? `Shapes: ${list.join(", ")}` : `${list.length} shapes to name`,
  };
}

function shapePath(name: string, cx: number, cy: number): string {
  const regular = (n: number, r: number, rotate = -Math.PI / 2) =>
    Array.from({ length: n }, (_, i) => {
      const a = rotate + (i / n) * Math.PI * 2;
      return `${round(cx + r * Math.cos(a))} ${round(cy + r * Math.sin(a))}`;
    });
  const pts = (() => {
    switch (name) {
      case "triangle":
        return regular(3, 42).map((p) => p);
      case "square":
        return [`${cx - 34} ${cy - 34}`, `${cx + 34} ${cy - 34}`, `${cx + 34} ${cy + 34}`, `${cx - 34} ${cy + 34}`];
      case "rectangle":
        return [`${cx - 44} ${cy - 26}`, `${cx + 44} ${cy - 26}`, `${cx + 44} ${cy + 26}`, `${cx - 44} ${cy + 26}`];
      case "pentagon":
        return regular(5, 38);
      case "hexagon":
        return regular(6, 38, 0);
      case "octagon":
        return regular(8, 38, Math.PI / 8);
      case "rhombus":
        return [`${cx} ${cy - 40}`, `${cx + 30} ${cy}`, `${cx} ${cy + 40}`, `${cx - 30} ${cy}`];
      case "trapezoid":
        return [`${cx - 24} ${cy - 26}`, `${cx + 24} ${cy - 26}`, `${cx + 44} ${cy + 26}`, `${cx - 44} ${cy + 26}`];
      default: // parallelogram
        return [`${cx - 26} ${cy - 26}`, `${cx + 44} ${cy - 26}`, `${cx + 26} ${cy + 26}`, `${cx - 44} ${cy + 26}`];
    }
  })();
  return `M${pts.join(" L")} Z`;
}

// Chooses a tidy scale for a graph's axis: 1, 2, 5, 10, 20, 50…
function niceStep(max: number): number {
  const rough = max / 5;
  const power = 10 ** Math.floor(Math.log10(rough || 1));
  for (const m of [1, 2, 5, 10]) if (m * power >= rough) return m * power;
  return 10 * power;
}

function shift(p: Prim, dx: number, dy: number): Prim {
  if (p.t === "rect" || p.t === "image" || p.t === "text") return { ...p, x: p.x + dx, y: p.y + dy };
  if (p.t === "circle") return { ...p, cx: p.cx + dx, cy: p.cy + dy };
  return p;
}

function round(n: number): number {
  return Math.round(n * 1000) / 1000;
}

function formatNumber(n: number): string {
  return Number.isInteger(n) ? n.toLocaleString("en-CA") : String(n);
}

function shorten(label: string, max: number): string {
  return label.length > max ? `${label.slice(0, max - 1)}…` : label;
}

// Splits text into lines of about `max` characters, for labels in boxes.
function wrap(text: string, max: number): string[] {
  const lines: string[] = [];
  let current = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (current && (current + " " + word).length > max) {
      lines.push(current);
      current = word;
    } else {
      current = current ? `${current} ${word}` : word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function textLines(lines: string[], x: number, y: number, size: number, fill = text, anchor: "start" | "middle" | "end" = "middle"): Prim[] {
  return lines.map((t, i) => ({ t: "text" as const, x, y: y + i * (size + 3), text: t, size, anchor, fill }));
}

const palette = ["#8c52ff", "#e2a9f1", "#004aad", "#cb6ce6", "#4513a8", "#f6b4ef"];

function array(rows: number, columns: number, picture?: PictureName): Drawing {
  const cell = picture ? 30 : 22;
  const prims: Prim[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      const x = c * cell + 2;
      const y = r * cell + 2;
      prims.push(
        picture
          ? { t: "image", x, y, w: cell - 4, h: cell - 4, picture }
          : { t: "circle", cx: x + cell / 2 - 2, cy: y + cell / 2 - 2, r: cell * 0.32, fill: counter },
      );
    }
  }
  return {
    width: columns * cell + 2,
    height: rows * cell + 2,
    prims,
    description: `An array of ${rows} rows and ${columns} columns${picture ? ` of ${picture.replace(/-/g, " ")}` : ""}`,
  };
}

function baseTen(hundreds: number, tens: number, ones: number): Drawing {
  const u = 9; // one unit cube
  const prims: Prim[] = [];
  let x = 2;
  const block = { fill: "#efe7ff", stroke: ink, sw: 1 };
  for (let h = 0; h < hundreds; h++) {
    prims.push({ t: "rect", x, y: 2, w: u * 10, h: u * 10, ...block });
    for (let i = 1; i < 10; i++) {
      prims.push({ t: "line", x1: x + i * u, y1: 2, x2: x + i * u, y2: 2 + u * 10, stroke: line, sw: 0.7 });
      prims.push({ t: "line", x1: x, y1: 2 + i * u, x2: x + u * 10, y2: 2 + i * u, stroke: line, sw: 0.7 });
    }
    x += u * 10 + 8;
  }
  for (let t = 0; t < tens; t++) {
    prims.push({ t: "rect", x, y: 2, w: u, h: u * 10, fill: shade, stroke: ink, sw: 1 });
    for (let i = 1; i < 10; i++) prims.push({ t: "line", x1: x, y1: 2 + i * u, x2: x + u, y2: 2 + i * u, stroke: ink, sw: 0.5 });
    x += u + 5;
  }
  if (tens) x += 4;
  for (let o = 0; o < ones; o++) {
    const col = Math.floor(o / 5);
    const row = o % 5;
    prims.push({ t: "rect", x: x + col * (u + 4), y: 2 + u * 10 - (row + 1) * (u + 4) + 4, w: u, h: u, fill: counter, stroke: ink, sw: 1 });
  }
  if (ones) x += Math.ceil(ones / 5) * (u + 4);
  return {
    width: Math.max(x, 20),
    height: u * 10 + 4,
    prims,
    description: `Base-ten blocks: ${hundreds} hundreds, ${tens} tens and ${ones} ones`,
  };
}

const coinStyles: Record<string, { r: number; fill: string; label: string; bill?: boolean }> = {
  nickel: { r: 21, fill: "#d9d9df", label: "5¢" },
  dime: { r: 18, fill: "#d9d9df", label: "10¢" },
  quarter: { r: 24, fill: "#d9d9df", label: "25¢" },
  loonie: { r: 27, fill: "#e8c766", label: "$1" },
  toonie: { r: 28, fill: "#e8c766", label: "$2" },
  five: { r: 0, fill: "#a9c8ec", label: "$5", bill: true },
  ten: { r: 0, fill: "#c9b3e6", label: "$10", bill: true },
  twenty: { r: 0, fill: "#a8d8b0", label: "$20", bill: true },
};

function coins(money: string[]): Drawing {
  const prims: Prim[] = [];
  let x = 2;
  for (const name of money) {
    const style = coinStyles[name];
    if (style.bill) {
      prims.push({ t: "rect", x, y: 6, w: 92, h: 46, rx: 4, fill: style.fill, stroke: ink, sw: 1.5 });
      prims.push({ t: "text", x: x + 46, y: 36, text: style.label, size: 15, anchor: "middle", fill: ink, bold: true });
      x += 100;
    } else {
      const cx = x + style.r;
      prims.push({ t: "circle", cx, cy: 30, r: style.r, fill: style.fill, stroke: ink, sw: 1.5 });
      prims.push({ t: "circle", cx, cy: 30, r: style.r - 4, stroke: "#8a8a99", sw: 0.6 });
      prims.push({ t: "text", x: cx, y: 34.5, text: style.label, size: style.r > 22 ? 12 : 10.5, anchor: "middle", fill: text, bold: true });
      x += style.r * 2 + 8;
    }
  }
  return {
    width: x,
    height: 60,
    prims,
    description: `Canadian money: ${money.map((m) => (coinStyles[m].bill ? `${coinStyles[m].label} bill` : m)).join(", ")}`,
  };
}

function coordinatePlane(v: {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  points: { label: string; x: number; y: number }[];
  connect?: boolean;
}): Drawing {
  const cell = Math.min(26, 300 / Math.max(v.xMax - v.xMin, v.yMax - v.yMin));
  const left = 24;
  const top = 14;
  const X = (x: number) => left + (x - v.xMin) * cell;
  const Y = (y: number) => top + (v.yMax - y) * cell;
  const prims: Prim[] = [];
  for (let x = v.xMin; x <= v.xMax; x++) {
    prims.push({ t: "line", x1: X(x), y1: Y(v.yMax), x2: X(x), y2: Y(v.yMin), stroke: x === 0 ? ink : "#e1dbf0", sw: x === 0 ? 2 : 1 });
    if (x !== 0) prims.push({ t: "text", x: X(x), y: Y(Math.max(0, v.yMin)) + 13, text: String(x), size: 9, anchor: "middle", fill: muted });
  }
  for (let y = v.yMin; y <= v.yMax; y++) {
    prims.push({ t: "line", x1: X(v.xMin), y1: Y(y), x2: X(v.xMax), y2: Y(y), stroke: y === 0 ? ink : "#e1dbf0", sw: y === 0 ? 2 : 1 });
    if (y !== 0) prims.push({ t: "text", x: X(Math.max(0, v.xMin)) - 5, y: Y(y) + 3, text: String(y), size: 9, anchor: "end", fill: muted });
  }
  prims.push({ t: "text", x: X(v.xMax) + 10, y: Y(Math.max(0, v.yMin)) + 4, text: "x", size: 11, anchor: "middle", fill: ink, bold: true });
  prims.push({ t: "text", x: X(Math.max(0, v.xMin)), y: top - 4, text: "y", size: 11, anchor: "middle", fill: ink, bold: true });
  if (v.connect && v.points.length > 2) {
    const d = v.points.map((p, i) => `${i ? "L" : "M"}${X(p.x)} ${Y(p.y)}`).join(" ") + " Z";
    prims.push({ t: "path", d, fill: "#e2a9f1", opacity: 0.35, stroke: counter, sw: 2 });
  }
  for (const p of v.points) {
    prims.push({ t: "circle", cx: X(p.x), cy: Y(p.y), r: 4, fill: counter });
    prims.push({ t: "text", x: X(p.x) + 6, y: Y(p.y) - 6, text: p.label, size: 11, anchor: "start", fill: ink, bold: true });
  }
  return {
    width: X(v.xMax) + 20,
    height: Y(v.yMin) + 18,
    prims,
    description: `Coordinate plane from ${v.xMin} to ${v.xMax} across and ${v.yMin} to ${v.yMax} up${
      v.points.length ? `, with points ${v.points.map((p) => `${p.label}(${p.x}, ${p.y})`).join(", ")}` : ""
    }`,
  };
}

function angle(degrees: number, showMeasure: boolean): Drawing {
  const len = 90;
  const cx = 110;
  const cy = 105;
  const a = (degrees * Math.PI) / 180;
  const ex = cx + len * Math.cos(a);
  const ey = cy - len * Math.sin(a);
  const r = 28;
  const large = degrees > 180 ? 1 : 0;
  const prims: Prim[] = [
    { t: "line", x1: cx, y1: cy, x2: cx + len, y2: cy, stroke: ink, sw: 2.5 },
    { t: "line", x1: cx, y1: cy, x2: ex, y2: ey, stroke: ink, sw: 2.5 },
  ];
  if (degrees === 90) {
    prims.push({ t: "path", d: `M${cx + 14} ${cy} V${cy - 14} H${cx}`, stroke: counter, sw: 2 });
  } else {
    prims.push({ t: "path", d: `M${cx + r} ${cy} A${r} ${r} 0 ${large} 0 ${cx + r * Math.cos(a)} ${cy - r * Math.sin(a)}`, stroke: counter, sw: 2 });
  }
  if (showMeasure) {
    const mid = a / 2;
    prims.push({ t: "text", x: cx + (r + 18) * Math.cos(mid), y: cy - (r + 18) * Math.sin(mid) + 4, text: `${degrees}°`, size: 12, anchor: "middle", fill: ink, bold: true });
  }
  return { width: 220, height: degrees > 180 ? 215 : 120, prims, description: showMeasure ? `An angle of ${degrees}°` : "An angle to measure or classify" };
}

function measuredShape(shape: string, labels: Record<string, string | undefined>): Drawing {
  const prims: Prim[] = [];
  const style = { fill: "#efe7ff", stroke: ink, sw: 2.5 };
  const label = (key: string, x: number, y: number, anchor: "start" | "middle" | "end" = "middle") => {
    const value = labels[key];
    if (value) prims.push({ t: "text", x, y, text: value, size: 13, anchor, fill: ink, bold: true });
  };
  const dashed = (x1: number, y1: number, x2: number, y2: number) =>
    prims.push({ t: "line", x1, y1, x2, y2, stroke: counter, sw: 1.5, dash: "5 4" });
  let width = 240;
  let height = 170;
  switch (shape) {
    case "rectangle":
    case "square": {
      const w = shape === "square" ? 110 : 160;
      const h = shape === "square" ? 110 : 90;
      prims.push({ t: "rect", x: 40, y: 20, w, h, ...style });
      label("width", 40 + w / 2, 20 + h + 20);
      label("height", 40 + w + 8, 20 + h / 2 + 4, "start");
      width = 40 + w + 70;
      height = h + 50;
      break;
    }
    case "triangle":
      prims.push({ t: "path", d: "M30 130 L190 130 L120 20 Z", ...style });
      dashed(120, 20, 120, 130);
      label("width", 110, 150);
      label("height", 126, 82, "start");
      break;
    case "right-triangle":
      prims.push({ t: "path", d: "M40 130 L190 130 L40 30 Z", ...style });
      prims.push({ t: "path", d: "M40 116 H54 V130", stroke: ink, sw: 1.5 });
      label("width", 115, 150);
      label("height", 32, 84, "end");
      label("hypotenuse", 124, 72, "start");
      width = 250;
      break;
    case "parallelogram":
      prims.push({ t: "path", d: "M70 30 L210 30 L170 130 L30 130 Z", ...style });
      dashed(70, 30, 70, 130);
      label("width", 100, 150);
      label("height", 76, 84, "start");
      break;
    case "trapezoid":
      prims.push({ t: "path", d: "M80 30 L170 30 L210 130 L30 130 Z", ...style });
      dashed(80, 30, 80, 130);
      label("top", 125, 22);
      label("width", 120, 150);
      label("height", 86, 84, "start");
      break;
    case "circle":
      prims.push({ t: "circle", cx: 110, cy: 85, r: 65, ...style });
      prims.push({ t: "circle", cx: 110, cy: 85, r: 3, fill: ink });
      if (labels.diameter) {
        prims.push({ t: "line", x1: 45, y1: 85, x2: 175, y2: 85, stroke: counter, sw: 2 });
        label("diameter", 110, 78);
      } else {
        prims.push({ t: "line", x1: 110, y1: 85, x2: 175, y2: 85, stroke: counter, sw: 2 });
        label("radius", 142, 78);
      }
      break;
    case "rectangular-prism": {
      const front = { x: 30, y: 60, w: 130, h: 80 };
      const off = 38;
      prims.push({ t: "path", d: `M${front.x} ${front.y} L${front.x + off} ${front.y - off} L${front.x + front.w + off} ${front.y - off} L${front.x + front.w} ${front.y} Z`, fill: "#f6e9fb", stroke: ink, sw: 2 });
      prims.push({ t: "path", d: `M${front.x + front.w} ${front.y} L${front.x + front.w + off} ${front.y - off} L${front.x + front.w + off} ${front.y + front.h - off} L${front.x + front.w} ${front.y + front.h} Z`, fill: "#e4d6fb", stroke: ink, sw: 2 });
      prims.push({ t: "rect", x: front.x, y: front.y, w: front.w, h: front.h, ...style });
      label("width", front.x + front.w / 2, front.y + front.h + 20);
      label("height", front.x - 6, front.y + front.h / 2 + 4, "end");
      label("depth", front.x + front.w + off / 2 + 10, front.y + front.h - off / 2 + 18, "start");
      width = 260;
      break;
    }
    case "cylinder":
      prims.push({ t: "rect", x: 50, y: 40, w: 120, h: 100, fill: "#efe7ff" });
      prims.push({ t: "line", x1: 50, y1: 40, x2: 50, y2: 140, stroke: ink, sw: 2.5 });
      prims.push({ t: "line", x1: 170, y1: 40, x2: 170, y2: 140, stroke: ink, sw: 2.5 });
      prims.push({ t: "path", d: "M50 140 A60 16 0 0 0 170 140", fill: "#efe7ff", stroke: ink, sw: 2.5 });
      prims.push({ t: "path", d: "M50 140 A60 16 0 0 1 170 140", stroke: ink, sw: 1, });
      prims.push({ t: "path", d: "M50 40 A60 16 0 1 0 170 40 A60 16 0 1 0 50 40 Z", fill: "#f6e9fb", stroke: ink, sw: 2.5 });
      prims.push({ t: "line", x1: 110, y1: 40, x2: 170, y2: 40, stroke: counter, sw: 2 });
      label("radius", 140, 34);
      label("diameter", 110, 34);
      label("height", 178, 94, "start");
      height = 175;
      break;
  }
  const given = Object.entries(labels)
    .filter(([, v]) => v)
    .map(([k, v]) => `${k === "width" ? "base" : k} ${v}`)
    .join(", ");
  return { width, height, prims, description: `A ${shape.replace("-", " ")}${given ? ` with ${given}` : ""}` };
}

function circleGraph(v: { title: string; categories: string[]; values: number[] }): Drawing {
  const total = v.values.reduce((a, b) => a + b, 0);
  const r = 70;
  const cx = r + 4;
  const cy = r + 26;
  const prims: Prim[] = [{ t: "text", x: 150, y: 14, text: v.title, size: 13, anchor: "middle", fill: ink, bold: true }];
  let start = -Math.PI / 2;
  v.values.forEach((value, i) => {
    const sweep = (value / total) * Math.PI * 2;
    const end = start + sweep;
    const fill = palette[i % palette.length];
    if (v.values.length === 1 || sweep >= Math.PI * 2 - 1e-6) {
      prims.push({ t: "circle", cx, cy, r, fill, stroke: "white", sw: 2 });
    } else {
      const large = sweep > Math.PI ? 1 : 0;
      prims.push({
        t: "path",
        d: `M${cx} ${cy} L${round(cx + r * Math.cos(start))} ${round(cy + r * Math.sin(start))} A${r} ${r} 0 ${large} 1 ${round(cx + r * Math.cos(end))} ${round(cy + r * Math.sin(end))} Z`,
        fill,
        stroke: "white",
        sw: 2,
      });
    }
    const ly = 40 + i * 22;
    prims.push({ t: "rect", x: cx + r + 22, y: ly - 10, w: 12, h: 12, fill, stroke: ink, sw: 0.5 });
    prims.push({ t: "text", x: cx + r + 40, y: ly, text: `${v.categories[i]} (${Math.round((value / total) * 100)}%)`, size: 11, anchor: "start", fill: text });
    start = end;
  });
  return {
    width: 330,
    height: cy + r + 6,
    prims,
    description: `Circle graph, ${v.title}: ${v.categories.map((c, i) => `${c} ${Math.round((v.values[i] / total) * 100)}%`).join(", ")}`,
  };
}

function lineGraph(v: { title: string; xLabels: string[]; series: { name: string; values: number[] }[]; valueLabel: string }): Drawing {
  const all = v.series.flatMap((s) => s.values);
  const minValue = Math.min(0, ...all);
  const maxValue = Math.max(...all);
  const step = niceStep(maxValue - minValue || 1);
  const bottom = Math.floor(minValue / step) * step;
  const topValue = Math.ceil(maxValue / step) * step || step;
  const left = 46;
  const top = 32;
  const plotW = Math.min(420, 44 * v.xLabels.length);
  const plotH = 150;
  const X = (i: number) => left + (i + 0.5) * (plotW / v.xLabels.length);
  const Y = (n: number) => top + plotH - ((n - bottom) / (topValue - bottom)) * plotH;
  const prims: Prim[] = [
    { t: "text", x: left + plotW / 2, y: 13, text: v.title, size: 13, anchor: "middle", fill: ink, bold: true },
    { t: "text", x: 2, y: top - 10, text: v.valueLabel, size: 10, anchor: "start", fill: muted },
  ];
  for (let n = bottom; n <= topValue + 1e-9; n += step) {
    prims.push({ t: "line", x1: left, y1: Y(n), x2: left + plotW, y2: Y(n), stroke: n === 0 ? line : "#e4def3", sw: 1 });
    prims.push({ t: "text", x: left - 6, y: Y(n) + 4, text: formatNumber(round(n)), size: 10, anchor: "end", fill: text });
  }
  v.xLabels.forEach((label, i) => prims.push({ t: "text", x: X(i), y: top + plotH + 16, text: label, size: 10, anchor: "middle", fill: text }));
  v.series.forEach((s, k) => {
    const color = k === 0 ? counter : ink;
    prims.push({ t: "path", d: s.values.map((n, i) => `${i ? "L" : "M"}${X(i)} ${Y(n)}`).join(" "), stroke: color, sw: 2.5 });
    s.values.forEach((n, i) => prims.push({ t: "circle", cx: X(i), cy: Y(n), r: 3.5, fill: color }));
  });
  prims.push({ t: "line", x1: left, y1: top, x2: left, y2: top + plotH, stroke: ink, sw: 2 });
  prims.push({ t: "line", x1: left, y1: Y(Math.max(bottom, 0)), x2: left + plotW, y2: Y(Math.max(bottom, 0)), stroke: ink, sw: 2 });
  if (v.series.length > 1) {
    v.series.forEach((s, k) => {
      const lx = left + k * 150;
      prims.push({ t: "line", x1: lx, y1: top + plotH + 34, x2: lx + 18, y2: top + plotH + 34, stroke: k === 0 ? counter : ink, sw: 2.5 });
      prims.push({ t: "text", x: lx + 24, y: top + plotH + 38, text: s.name, size: 10, anchor: "start", fill: text });
    });
  }
  return {
    width: left + plotW + 10,
    height: top + plotH + (v.series.length > 1 ? 46 : 26),
    prims,
    description: `Line graph, ${v.title}: ${v.series.map((s) => `${s.name}: ${s.values.map((n, i) => `${v.xLabels[i]} ${formatNumber(n)}`).join(", ")}`).join("; ")}`,
  };
}

function timeline(title: string, events: { date: string; label: string }[]): Drawing {
  const width = 480;
  // Labels alternate above and below the line so neighbours don't collide;
  // the title sits clear of the top labels.
  const y = 104;
  const gap = (width - 60) / Math.max(events.length - 1, 1);
  const labelSize = 9.5;
  const step = labelSize + 3;
  const prims: Prim[] = [
    { t: "text", x: width / 2, y: 14, text: title, size: 13, anchor: "middle", fill: ink, bold: true },
    { t: "line", x1: 10, y1: y, x2: width - 10, y2: y, stroke: ink, sw: 3 },
    { t: "path", d: `M${width - 4} ${y} l-10 -6 v12 z`, fill: ink },
  ];
  events.forEach((e, i) => {
    const x = 30 + i * gap;
    const above = i % 2 === 0;
    prims.push({ t: "line", x1: x, y1: y, x2: x, y2: above ? y - 10 : y + 10, stroke: ink, sw: 1.5 });
    prims.push({ t: "circle", cx: x, cy: y, r: 6, fill: counter, stroke: "white", sw: 1.5 });
    prims.push({ t: "text", x, y: above ? y - 16 : y + 26, text: e.date, size: 11, anchor: "middle", fill: ink, bold: true });
    if (e.label) {
      const lines = wrap(e.label, 16).slice(0, 3);
      // Above the line, the last label line sits just over the date.
      const start = above ? y - 32 - (lines.length - 1) * step : y + 42;
      prims.push(...textLines(lines, x, start, labelSize));
    } else {
      const ly = above ? y - 34 : y + 46;
      prims.push({ t: "line", x1: x - 30, y1: ly, x2: x + 30, y2: ly, stroke: line, sw: 1 });
    }
  });
  return {
    width,
    height: 178,
    prims,
    description: `Timeline, ${title}: ${events.map((e) => `${e.date} ${e.label || "(blank)"}`).join("; ")}`,
  };
}

function venn(v: { leftTitle: string; rightTitle: string; left: string[]; both: string[]; right: string[] }): Drawing {
  const prims: Prim[] = [
    { t: "circle", cx: 150, cy: 120, r: 100, fill: "#8c52ff", opacity: 0.12, stroke: ink, sw: 2 },
    { t: "circle", cx: 280, cy: 120, r: 100, fill: "#e2a9f1", opacity: 0.25, stroke: ink, sw: 2 },
    { t: "text", x: 120, y: 12, text: v.leftTitle, size: 12, anchor: "middle", fill: ink, bold: true },
    { t: "text", x: 310, y: 12, text: v.rightTitle, size: 12, anchor: "middle", fill: ink, bold: true },
  ];
  const column = (items: string[], x: number, max: number) =>
    items.forEach((item, i) => {
      // Each item gets room for two lines, so short phrases aren't cut off.
      const y = 70 + i * 30;
      if (item) prims.push(...textLines(wrap(item, max).slice(0, 2), x, y, 10));
      else prims.push({ t: "line", x1: x - 30, y1: y + 2, x2: x + 30, y2: y + 2, stroke: line, sw: 1 });
    });
  column(v.left, 105, 14);
  column(v.both, 215, 9);
  column(v.right, 325, 14);
  return {
    width: 432,
    height: 224,
    prims,
    description: `Venn diagram comparing ${v.leftTitle} and ${v.rightTitle}. Only ${v.leftTitle}: ${v.left.filter(Boolean).join(", ") || "blank"}. Both: ${v.both.filter(Boolean).join(", ") || "blank"}. Only ${v.rightTitle}: ${v.right.filter(Boolean).join(", ") || "blank"}.`,
  };
}

function flow(style: "chain" | "cycle", steps: string[]): Drawing {
  const boxW = 112;
  const boxH = 52;
  const prims: Prim[] = [];
  const box = (x: number, y: number, label: string) => {
    prims.push({ t: "rect", x, y, w: boxW, h: boxH, rx: 10, fill: label ? "#f3eeff" : "white", stroke: ink, sw: 2 });
    if (label) {
      const lines = wrap(label, 15).slice(0, 3);
      prims.push(...textLines(lines, x + boxW / 2, y + boxH / 2 + 4 - ((lines.length - 1) * 13) / 2, 10.5));
    }
  };
  const arrow = (x1: number, y1: number, x2: number, y2: number) => {
    prims.push({ t: "line", x1, y1, x2, y2, stroke: counter, sw: 2.5 });
    const a = Math.atan2(y2 - y1, x2 - x1);
    const p = (d: number, s: number) => `${round(x2 - 9 * Math.cos(a) + s * 5 * Math.sin(a) * d)} ${round(y2 - 9 * Math.sin(a) - s * 5 * Math.cos(a) * d)}`;
    prims.push({ t: "path", d: `M${x2} ${y2} L${p(1, 1)} L${p(1, -1)} Z`, fill: counter });
  };
  if (style === "chain") {
    // Wraps onto a second row after three boxes.
    const perRow = 3;
    steps.forEach((label, i) => {
      const row = Math.floor(i / perRow);
      const col = i % perRow;
      const x = 4 + col * (boxW + 40);
      const y = 4 + row * (boxH + 36);
      box(x, y, label);
      if (i < steps.length - 1) {
        if (col < perRow - 1) arrow(x + boxW + 4, y + boxH / 2, x + boxW + 36, y + boxH / 2);
        else arrow(x + boxW / 2, y + boxH + 4, 4 + boxW / 2, y + boxH + 32);
      }
    });
    const rows = Math.ceil(steps.length / perRow);
    return {
      width: Math.min(steps.length, perRow) * (boxW + 40) - 32,
      height: rows * (boxH + 36) - 28,
      prims,
      description: `Flow chart: ${steps.map((s) => s || "(blank)").join(", then ")}`,
    };
  }
  const n = steps.length;
  const cx = 230;
  const cy = 150;
  const R = 108;
  const centres = steps.map((_, i) => {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
    return { x: cx + R * Math.cos(a) * 1.35, y: cy + R * Math.sin(a) };
  });
  centres.forEach((c, i) => box(c.x - boxW / 2, c.y - boxH / 2, steps[i]));
  centres.forEach((c, i) => {
    const next = centres[(i + 1) % n];
    const dx = next.x - c.x;
    const dy = next.y - c.y;
    const len = Math.hypot(dx, dy);
    const pad = 44;
    arrow(c.x + (dx / len) * pad, c.y + (dy / len) * (pad * 0.7), next.x - (dx / len) * pad, next.y - (dy / len) * (pad * 0.7));
  });
  return {
    width: 460,
    height: 300,
    prims,
    description: `Cycle: ${steps.map((s) => s || "(blank)").join(", then ")}, then back to the start`,
  };
}
