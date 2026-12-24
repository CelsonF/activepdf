import { rgb, type PDFDocument } from "pdf-lib";
import { parseNotesHtml } from "./notes-html.ts";
import type { TextPainter } from "./text-painter.ts";
import type { PageRange, TextRun } from "./types.ts";

export interface NotesSection {
  /** Número da página -> HTML da anotação. */
  byPage: Readonly<Record<number, string>>;
  title: string;
  pageLabel: string;
}

const A4: [number, number] = [595.28, 841.89];
const MARGIN = 56;
const INDENT = 16;
const INK = rgb(0.05, 0.08, 0.2);

/** Acrescenta as anotações no fim do documento, agrupadas pela página a que se referem. */
export async function appendNotesPages(
  doc: PDFDocument,
  painter: TextPainter,
  notes: NotesSection,
  range: PageRange,
): Promise<void> {
  const sections = Object.entries(notes.byPage)
    .map(([page, html]) => ({ page: Number(page), blocks: parseNotesHtml(html) }))
    .filter(({ page, blocks }) => page >= range.start && page <= range.end && blocks.length > 0)
    .sort((a, b) => a.page - b.page);
  if (!sections.length) return;

  let page = doc.addPage(A4);
  let y = A4[1] - MARGIN;
  const contentWidth = A4[0] - MARGIN * 2;

  const write = async (
    runs: readonly TextRun[],
    { size, indent = 0, marker, keepWithNext = 0 }: WriteOptions,
  ) => {
    const lineHeight = size * 1.45;
    const lines = painter.layout(runs, size, contentWidth - indent);
    for (const [i, line] of lines.entries()) {
      if (y - lineHeight - keepWithNext < MARGIN) {
        page = doc.addPage(A4);
        y = A4[1] - MARGIN;
      }
      y -= lineHeight;
      if (i === 0 && marker) {
        const [markerLine] = painter.layout([{ text: marker }], size, INDENT);
        await painter.drawLine(page, markerLine, MARGIN + indent - INDENT, y, INK);
      }
      await painter.drawLine(page, line, MARGIN + indent, y, INK);
    }
  };

  await write([{ text: notes.title, bold: true }], { size: 18 });
  for (const section of sections) {
    y -= 14;
    await write([{ text: `${notes.pageLabel} ${section.page}`, bold: true }], {
      size: 12,
      keepWithNext: 20,
    });
    y -= 2;
    for (const { runs, depth, marker } of section.blocks) {
      if (runs.length) await write(runs, { size: 11, indent: depth * INDENT, marker });
      else y -= 11;
    }
  }
}

interface WriteOptions {
  size: number;
  indent?: number;
  marker?: string;
  /** Espaço que precisa sobrar abaixo, para o título não ficar sozinho no pé da página. */
  keepWithNext?: number;
}
