import {
  concatTransformationMatrix,
  degrees,
  PDFDocument,
  PDFName,
  popGraphicsState,
  pushGraphicsState,
  rgb,
  StandardFonts,
  TextAlignment,
  type PDFField,
  type PDFForm,
  type PDFPage,
} from "pdf-lib";
import { appendNotesPages, type NotesSection } from "./notes-pages.ts";
import { getPageFrame, isIdentity, toPdfPoint, type PageFrame } from "./page-frame.ts";
import { createTextPainter, type TextPainter } from "./text-painter.ts";
import type { Field, PageRange, TextRasterizer } from "./types.ts";

interface BuildOptions {
  pdfBytes: Uint8Array;
  fields: readonly Field[];
  rasterizer: TextRasterizer;
  /** Sem isto, as anotações não entram no arquivo. */
  notes?: NotesSection;
}

const BORDER = { borderColor: rgb(0.33, 0.45, 0.92), borderWidth: 0.8 };
const LINE_HEIGHT = 24;

/** PDF com as respostas desenhadas na página. Com `range`, só as páginas do intervalo. */
export async function buildFilledPdf(
  options: BuildOptions & { range?: PageRange },
): Promise<Uint8Array> {
  const source = await PDFDocument.load(options.pdfBytes);
  const range = options.range ?? { start: 1, end: source.getPageCount() };
  const doc = options.range ? await copyRange(source, range) : source;
  const painter = await createTextPainter(doc, options.rasterizer);

  const pages = doc.getPages();
  for (const field of options.fields) {
    const page = pages[field.page - range.start];
    if (page) await drawFilledField(page, field, painter);
  }
  if (options.notes) await appendNotesPages(doc, painter, options.notes, range);
  return doc.save();
}

/** PDF com campos de formulário vazios, para preencher em qualquer leitor. */
export async function buildTemplatePdf(options: BuildOptions): Promise<Uint8Array> {
  const doc = await PDFDocument.load(options.pdfBytes);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const form = doc.getForm();
  const nextName = createFieldNamer(form);

  const pages = doc.getPages();
  options.fields.forEach((field, index) => {
    const page = pages[field.page - 1];
    if (!page) return;
    const name = nextName(field.label, index);
    const frame = getPageFrame(page);
    const { x, y, width, height } = fieldRect(field, frame);
    const appearance = {
      ...toPdfPoint(frame, x, y),
      width,
      height,
      rotate: degrees(frame.rotation),
      textColor: rgb(0, 0, 0),
      backgroundColor: undefined,
      ...BORDER,
    };
    if (field.type === "checkbox") {
      const checkbox = form.createCheckBox(name);
      checkbox.addToPage(page, appearance);
      clearWidgetChrome(checkbox);
      return;
    }
    const text = form.createTextField(name);
    text.setAlignment(TextAlignment.Left);
    text.addToPage(page, { ...appearance, font });
    text.setFontSize(field.fontSize ?? 11);
    text.updateAppearances(font);
    clearWidgetChrome(text);
  });
  form.acroForm.dict.delete(PDFName.of("NeedAppearances"));

  if (options.notes) {
    const painter = await createTextPainter(doc, options.rasterizer);
    const range = { start: 1, end: pages.length };
    await appendNotesPages(doc, painter, options.notes, range);
  }
  return doc.save({ updateFieldAppearances: false });
}

export function clampRange(start: number, end: number, numPages: number): PageRange {
  const first = Math.max(1, Math.min(numPages, Math.floor(start)));
  return { start: first, end: Math.max(first, Math.min(numPages, Math.floor(end))) };
}

/** A pdf-lib não abre PDF protegido, mesmo quando o leitor abre sem pedir senha. */
export function isProtectedPdfError(error: unknown): boolean {
  return error instanceof Error && /is encrypted/i.test(error.message);
}

async function copyRange(source: PDFDocument, { start, end }: PageRange): Promise<PDFDocument> {
  const doc = await PDFDocument.create();
  const indices = Array.from({ length: end - start + 1 }, (_, i) => start - 1 + i);
  for (const page of await doc.copyPages(source, indices)) doc.addPage(page);
  return doc;
}

function fieldRect(field: Field, frame: PageFrame) {
  return {
    x: field.x * frame.width,
    y: (1 - field.y - field.h) * frame.height,
    width: field.w * frame.width,
    height: field.h * frame.height,
  };
}

async function drawFilledField(page: PDFPage, field: Field, painter: TextPainter): Promise<void> {
  const frame = getPageFrame(page);
  const { x, y, width, height } = fieldRect(field, frame);
  const transformed = !isIdentity(frame);
  if (transformed) {
    page.pushOperators(pushGraphicsState(), concatTransformationMatrix(...frame.matrix));
  }

  page.drawRectangle({ x, y, width, height, ...BORDER });
  if (field.type === "checkbox") {
    if (field.value === "true" || field.value === "1") {
      page.drawText("X", {
        x: x + width * 0.2,
        y: y + height * 0.2,
        size: Math.min(height, width) * 0.7,
        font: painter.regular,
        color: rgb(0.1, 0.1, 0.15),
      });
    }
  } else if (field.value) {
    const size = Math.max(8, Math.min(height * 0.6, field.fontSize ?? 14));
    const color = rgb(0.05, 0.08, 0.2);
    const baseline = y + height * 0.25;
    const text = field.value.normalize("NFC");
    if (painter.canDraw(text)) {
      page.drawText(text, {
        x: x + 2,
        y: baseline,
        size,
        font: painter.regular,
        color,
        maxWidth: width - 4,
        lineHeight: LINE_HEIGHT,
      });
    } else {
      const lines = painter.layout([{ text }], size, width - 4);
      for (const [i, line] of lines.entries()) {
        await painter.drawLine(page, line, x + 2, baseline - i * LINE_HEIGHT, color);
      }
    }
  }

  if (transformed) page.pushOperators(popGraphicsState());
}

/**
 * Nomes únicos dentro do PDF, contando os campos que ele já trazia: a pdf-lib
 * recusa um nome repetido, o que acontecia ao reexportar um arquivo do próprio Grifo.
 */
function createFieldNamer(form: PDFForm): (label: string, index: number) => string {
  const used = new Set(form.acroForm.getFields().map(([field]) => field.getPartialName()));
  return (label, index) => {
    const base = `${(label || "campo").replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 40)}_${index}`;
    let name = base;
    for (let i = 1; used.has(name); i++) name = `${base}_${i}`;
    used.add(name);
    return name;
  };
}

/** Sem realce ao clicar e sem fundo: o campo fica transparente sobre a página. */
function clearWidgetChrome(field: PDFField): void {
  for (const widget of field.acroField.getWidgets()) {
    widget.dict.set(PDFName.of("H"), PDFName.of("N"));
    widget.getAppearanceCharacteristics()?.dict.delete(PDFName.of("BG"));
  }
}
