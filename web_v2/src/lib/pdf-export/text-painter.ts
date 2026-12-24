import { StandardFonts, type Color, type PDFDocument, type PDFFont, type PDFPage } from "pdf-lib";
import type { RasterText, TextRasterizer, TextRun, TextStyle } from "./types.ts";

type Segment = { text: string; style: TextStyle; vector: boolean };
/** `spaces`: quantos espaços separam este trecho do anterior (0 = mesma palavra). */
type Atom = Segment & { spaces: number };
export type TextLine = Array<Segment & { x: number }>;

export interface TextPainter {
  /** A fonte padrão do PDF tem todos os caracteres deste texto? */
  canDraw(text: string): boolean;
  layout(runs: readonly TextRun[], size: number, maxWidth: number): TextLine[];
  drawLine(page: PDFPage, line: TextLine, x: number, baseline: number, color: Color): Promise<void>;
  regular: PDFFont;
}

/**
 * Escreve texto no PDF com as fontes padrão (Helvetica), que só cobrem o alfabeto
 * latino. O trecho que elas não têm (√, π, →, emoji, cirílico, CJK…) entra como
 * imagem, em vez de derrubar a exportação.
 */
export async function createTextPainter(
  doc: PDFDocument,
  rasterizer: TextRasterizer,
): Promise<TextPainter> {
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const italic = await doc.embedFont(StandardFonts.HelveticaOblique);
  const boldItalic = await doc.embedFont(StandardFonts.HelveticaBoldOblique);
  const supported = new Set(regular.getCharacterSet());

  const fontFor = (style: TextStyle) =>
    style.bold ? (style.italic ? boldItalic : bold) : style.italic ? italic : regular;

  const canDraw = (text: string) =>
    Array.from(text).every((char) => /\s/.test(char) || supported.has(char.codePointAt(0)!));

  const widthOf = ({ text, style, vector }: Segment) => {
    if (!vector) return rasterizer.measure(text, style);
    // Letra a letra: drawText não aplica o kerning que a medida do texto inteiro desconta.
    const font = fontFor(style);
    return Array.from(text).reduce((sum, ch) => sum + font.widthOfTextAtSize(ch, style.size), 0);
  };

  const layout = (runs: readonly TextRun[], size: number, maxWidth: number): TextLine[] => {
    const space = regular.widthOfTextAtSize(" ", size);
    const lines: Atom[][] = [];
    let line: Atom[] = [];
    let width = 0;
    const breakLine = () => {
      if (line.length) lines.push(line);
      line = [];
      width = 0;
    };
    const place = (atom: Atom) => {
      width += (line.length ? atom.spaces * space : 0) + widthOf(atom);
      line.push(atom);
    };

    for (const word of toWords(runs, size, canDraw)) {
      const wordWidth = word.reduce((sum, atom) => sum + widthOf(atom), 0);
      const gap = line.length ? word[0].spaces * space : 0;
      if (width + gap + wordWidth <= maxWidth) {
        word.forEach(place);
        continue;
      }
      breakLine();
      if (wordWidth <= maxWidth) {
        word.forEach(place);
        continue;
      }
      // Palavra maior que a linha (URL, texto sem espaços como em chinês): quebra por letra.
      for (const atom of word.flatMap(splitGraphemes)) {
        if (line.length && width + widthOf(atom) > maxWidth) breakLine();
        place(atom);
      }
    }
    breakLine();

    return lines.map((atoms) => {
      let x = 0;
      return mergeAtoms(atoms).map(({ spaces, ...segment }, i) => {
        if (i > 0) x += spaces * space;
        const placed = { ...segment, x };
        x += widthOf(segment);
        return placed;
      });
    });
  };

  const drawLine: TextPainter["drawLine"] = async (page, line, x, baseline, color) => {
    for (const { text, style, vector, x: offset } of line) {
      if (vector) {
        page.drawText(text, {
          x: x + offset,
          y: baseline,
          size: style.size,
          font: fontFor(style),
          color,
        });
        continue;
      }
      const raster: RasterText = await rasterizer.rasterize(text, style);
      page.drawImage(await doc.embedPng(raster.png), {
        x: x + offset - raster.left,
        y: baseline - (raster.height - raster.baseline),
        width: raster.width,
        height: raster.height,
      });
    }
  };

  return { canDraw, layout, drawLine, regular };
}

/** Agrupa os trechos em palavras; uma palavra pode misturar estilos ("<b>ol</b>á"). */
function toWords(
  runs: readonly TextRun[],
  size: number,
  canDraw: (text: string) => boolean,
): Atom[][] {
  const words: Atom[][] = [];
  let spaces = 0;
  for (const { text, bold, italic } of runs) {
    for (const part of text.normalize("NFC").split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s/.test(part)) {
        spaces += part.length;
        continue;
      }
      const atom = { text: part, style: { size, bold, italic }, vector: canDraw(part), spaces };
      if (spaces || !words.length) words.push([atom]);
      else words[words.length - 1].push(atom);
      spaces = 0;
    }
  }
  return words;
}

function splitGraphemes(atom: Atom): Atom[] {
  const segments = new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(atom.text);
  return Array.from(segments, ({ segment }, i) => ({
    ...atom,
    text: segment,
    spaces: i === 0 ? atom.spaces : 0,
  }));
}

/** Junta vizinhos do mesmo tipo: menos operações e texto contínuo ao selecionar. */
function mergeAtoms(atoms: readonly Atom[]): Atom[] {
  const merged: Atom[] = [];
  for (const atom of atoms) {
    const last = merged[merged.length - 1];
    if (
      last &&
      last.vector === atom.vector &&
      last.style.bold === atom.style.bold &&
      last.style.italic === atom.style.italic
    ) {
      last.text += " ".repeat(atom.spaces) + atom.text;
    } else {
      merged.push({ ...atom });
    }
  }
  return merged;
}
