import type { HeroSheet } from "@/lib/i18n";
import { clamp01, type WorkState } from "./sheet-timeline";

export const SHEET_W = 960;
export const SHEET_H = 1280;

const M = 88;
const RIGHT = SHEET_W - M;
const SANS = "Inter, system-ui, sans-serif";
const FONTS = {
  tag: `500 24px "JetBrains Mono", monospace`,
  title: `400 86px "Archivo Black", Inter, sans-serif`,
  key: `500 40px ${SANS}`,
  prompt: `600 34px ${SANS}`,
  body: `400 38px ${SANS}`,
  answer: `600 38px ${SANS}`,
} as const;

/** Design tokens the canvas needs, already resolved to `r, g, b`. */
export interface Palette {
  readonly ink: string;
  readonly muted: string;
  readonly surface: string;
  readonly primary: string;
  readonly answer: string;
}

interface Rect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface SheetArt {
  /** The sheet as it comes out of the printer. */
  readonly printed: HTMLCanvasElement;
  readonly highlight: readonly Rect[];
  /** Two blanks followed by the two option boxes, in the order they are created. */
  readonly fields: readonly Rect[];
  readonly answers: readonly [string, string];
  readonly correct: 0 | 1;
}

/** Waits for the brand fonts, so the sheet is never printed with a fallback face. */
export async function loadSheetFonts(): Promise<void> {
  const loading = Promise.all(Object.values(FONTS).map((font) => document.fonts.load(font)));
  const timeout = new Promise((resolve) => setTimeout(resolve, 1500));
  await Promise.race([loading, timeout]).catch(() => undefined);
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  return [...lines, line];
}

/** Wraps into as few lines as possible, then evens them out so no word is left alone. */
function wrapBalanced(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  let best = wrap(ctx, text, maxWidth);
  if (best.length === 1) return best;
  const count = best.length;
  for (let width = maxWidth - 20; width > maxWidth / 2; width -= 20) {
    const lines = wrap(ctx, text, width);
    if (lines.length > count) break;
    best = lines;
  }
  return best;
}

/** Lays a sheet out once and prints its fixed part. */
export function printSheet(sheet: HeroSheet, palette: Palette): SheetArt {
  const printed = document.createElement("canvas");
  printed.width = SHEET_W;
  printed.height = SHEET_H;
  const ctx = printed.getContext("2d")!;
  const ink = `rgb(${palette.ink})`;
  const text = (value: string, x: number, y: number, font: string, color = ink) => {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
    return ctx.measureText(value).width;
  };

  ctx.fillStyle = `rgb(${palette.surface})`;
  ctx.fillRect(0, 0, SHEET_W, SHEET_H);
  ctx.textBaseline = "alphabetic";

  // Header
  text(sheet.tag.toUpperCase(), M, 108, FONTS.tag, `rgb(${palette.muted})`);
  ctx.fillStyle = ink;
  ctx.fillRect(M, 134, RIGHT - M, 3);
  // Long titles shrink to fit, so they never peek out from under the sheet above
  ctx.font = FONTS.title;
  const fit = Math.min(1, (RIGHT - M - 90) / ctx.measureText(sheet.title).width);
  text(sheet.title, M - 4, 252, FONTS.title.replace("86px", `${Math.floor(86 * fit)}px`));

  // Key sentence — the part that gets highlighted
  ctx.font = FONTS.key;
  const highlight = wrapBalanced(ctx, sheet.key, RIGHT - M).map((line, i) => {
    const y = 348 + i * 64;
    const w = text(line, M, y, FONTS.key);
    return { x: M - 10, y: y - 44, w: w + 20, h: 60 };
  });

  let y = 348 + highlight.length * 64 + 70;
  text(sheet.prompt, M, y, FONTS.prompt);
  y += 50;

  const blanks: Rect[] = [];
  if (sheet.layout === "figure") {
    printFigure(ctx, sheet, { x: M, y: y + 6, w: 330, h: 220 }, palette);
  }
  sheet.blanks.forEach((blank, i) => {
    if (sheet.layout === "form") {
      // Label above a full-width line, like a paper form
      text(blank.before, M, y + 30, FONTS.body, `rgb(${palette.muted})`);
      blanks.push({ x: M, y: y + 50, w: i === 0 ? RIGHT - M : 420, h: 72 });
      y += 160;
      return;
    }
    const left = sheet.layout === "figure" ? M + 384 : M;
    const top = y + i * (sheet.layout === "figure" ? 118 : 108) + 14;
    const before = `${blank.before} `;
    const w = text(before, left, top + 49, FONTS.body);
    ctx.font = FONTS.answer;
    const blankW = Math.max(160, ctx.measureText(blank.answer).width + 56);
    blanks.push({ x: left + w + 4, y: top, w: blankW, h: 70 });
    text(blank.after, left + w + blankW + 18, top + 49, FONTS.body);
  });
  if (sheet.layout !== "form") y += sheet.layout === "figure" ? 262 : 240;

  ctx.fillStyle = `rgba(${palette.ink}, 0.45)`;
  for (const b of blanks) ctx.fillRect(b.x, b.y + b.h - 8, b.w, 2);

  // Multiple choice
  y += 72;
  text(sheet.question, M, y, FONTS.prompt);
  const boxes = sheet.options.map((option, i) => {
    const box = { x: M, y: y + 38 + i * 84, w: 52, h: 52 };
    ctx.strokeStyle = `rgba(${palette.ink}, 0.45)`;
    ctx.lineWidth = 2;
    ctx.strokeRect(box.x + 7, box.y + 7, 38, 38);
    text(option, M + 74, box.y + 39, FONTS.body);
    return box;
  });

  // Ruled lines fill the rest of the sheet, as on any worksheet
  const lastBox = boxes[boxes.length - 1];
  ctx.fillStyle = `rgba(${palette.ink}, 0.12)`;
  for (let rule = lastBox.y + 150; rule < SHEET_H - 90; rule += 68) {
    ctx.fillRect(M, rule, RIGHT - M, 2);
  }

  return {
    printed,
    highlight,
    fields: [...blanks, ...boxes],
    answers: [sheet.blanks[0].answer, sheet.blanks[1].answer],
    correct: sheet.correct,
  };
}

function printFigure(
  ctx: CanvasRenderingContext2D,
  sheet: HeroSheet,
  rect: Rect,
  palette: Palette,
): void {
  ctx.fillStyle = `rgba(${palette.ink}, 0.06)`;
  ctx.fillRect(rect.x + 44, rect.y, rect.w - 44, rect.h - 40);
  ctx.strokeStyle = `rgb(${palette.ink})`;
  ctx.lineWidth = 3;
  ctx.strokeRect(rect.x + 44, rect.y, rect.w - 44, rect.h - 40);
  const [width, height] = sheet.figure ?? ["", ""];
  ctx.fillStyle = `rgb(${palette.ink})`;
  ctx.font = FONTS.tag;
  ctx.textAlign = "center";
  ctx.fillText(width, rect.x + 44 + (rect.w - 44) / 2, rect.y + rect.h - 8);
  ctx.save();
  ctx.translate(rect.x + 24, rect.y + (rect.h - 40) / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(height, 0, 0);
  ctx.restore();
  ctx.textAlign = "left";
}

/** Draws the sheet at a given moment of its timeline. */
export function paintSheet(
  ctx: CanvasRenderingContext2D,
  art: SheetArt,
  state: WorkState,
  palette: Palette,
): void {
  ctx.globalAlpha = 1;
  ctx.drawImage(art.printed, 0, 0);
  paintHighlight(ctx, art.highlight, state.marker, palette);
  art.fields.forEach((rect, i) => paintField(ctx, rect, state.fields[i], state.fillMode, palette));
  paintAnswers(ctx, art, state, palette);
  if (state.pointer) paintPointer(ctx, art.fields, state, palette);
}

function paintHighlight(
  ctx: CanvasRenderingContext2D,
  lines: readonly Rect[],
  progress: number,
  palette: Palette,
): void {
  if (progress <= 0) return;
  const total = lines.reduce((sum, l) => sum + l.w, 0);
  let left = total * progress;
  ctx.save();
  // Multiply keeps the printed words readable, like real marker ink.
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = `rgba(${palette.primary}, 0.3)`;
  for (const l of lines) {
    const w = Math.min(l.w, left);
    if (w <= 0) break;
    ctx.fillRect(l.x, l.y, w, l.h);
    left -= w;
  }
  ctx.restore();
}

function paintField(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  drag: number,
  fillMode: number,
  palette: Palette,
): void {
  if (drag <= 0) return;
  const w = rect.w * drag;
  const h = rect.h * drag;
  const draw = (color: string, alpha: number) => {
    if (alpha <= 0) return;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = `rgba(${color}, 0.09)`;
    ctx.fillRect(rect.x, rect.y, w, h);
    ctx.strokeStyle = `rgb(${color})`;
    ctx.lineWidth = 3;
    ctx.strokeRect(rect.x, rect.y, w, h);
  };
  draw(palette.primary, 1 - fillMode);
  draw(palette.answer, fillMode);
  ctx.globalAlpha = 1;
}

function paintAnswers(
  ctx: CanvasRenderingContext2D,
  art: SheetArt,
  state: WorkState,
  palette: Palette,
): void {
  const color = `rgb(${palette.answer})`;
  ctx.font = FONTS.answer;
  art.answers.forEach((answer, i) => {
    const progress = state.answers[i];
    if (progress <= 0) return;
    const { x, y, h } = art.fields[i];
    const typed = answer.slice(0, Math.ceil(answer.length * progress));
    ctx.fillStyle = color;
    ctx.fillText(typed, x + 18, y + h / 2 + 14);
    if (progress < 1) {
      ctx.fillRect(x + 22 + ctx.measureText(typed).width, y + 13, 3, h - 26);
    }
  });

  const tick = clamp01(state.answers[2] * 2);
  if (tick <= 0) return;
  const box = art.fields[2 + art.correct];
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.setLineDash([50]);
  ctx.lineDashOffset = 50 * (1 - tick);
  ctx.beginPath();
  ctx.moveTo(box.x + 14, box.y + 27);
  ctx.lineTo(box.x + 23, box.y + 37);
  ctx.lineTo(box.x + 39, box.y + 15);
  ctx.stroke();
  ctx.setLineDash([]);
}

function paintPointer(
  ctx: CanvasRenderingContext2D,
  fields: readonly Rect[],
  state: WorkState,
  palette: Palette,
): void {
  if (!state.pointer) return;
  const { field, travel } = state.pointer;
  const to = fields[field];
  const prev = field > 0 ? fields[field - 1] : { x: RIGHT - 60, y: 420, w: 0, h: 0 };
  const from = { x: prev.x + prev.w, y: prev.y + prev.h };
  const drag = state.fields[field];
  const x = from.x + (to.x - from.x) * travel + to.w * drag;
  const y = from.y + (to.y - from.y) * travel + to.h * drag;
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (const [px, py] of [
    [0, 0],
    [0, 40],
    [10, 31],
    [17, 47],
    [25, 43],
    [18, 28],
    [31, 28],
  ]) {
    ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.lineJoin = "round";
  ctx.lineWidth = 7;
  ctx.strokeStyle = `rgb(${palette.surface})`;
  ctx.stroke();
  ctx.fillStyle = `rgb(${palette.ink})`;
  ctx.fill();
  ctx.restore();
}
