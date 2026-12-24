import type { PDFPage } from "pdf-lib";

type Box = { x: number; y: number; width: number; height: number };
type Matrix = readonly [number, number, number, number, number, number];

/**
 * A página como o leitor a vê: já recortada (CropBox) e girada (/Rotate).
 * `matrix` leva desse espaço (origem embaixo à esquerda, em pontos) para o do PDF.
 */
export interface PageFrame {
  width: number;
  height: number;
  rotation: 0 | 90 | 180 | 270;
  matrix: Matrix;
}

export function getPageFrame(page: PDFPage): PageFrame {
  const { x, y, width, height } = visibleBox(page);
  const rotation = (((page.getRotation().angle % 360) + 360) % 360) as PageFrame["rotation"];
  switch (rotation) {
    case 90:
      return { width: height, height: width, rotation, matrix: [0, 1, -1, 0, x + width, y] };
    case 180:
      return { width, height, rotation, matrix: [-1, 0, 0, -1, x + width, y + height] };
    case 270:
      return { width: height, height: width, rotation, matrix: [0, -1, 1, 0, x, y + height] };
    default:
      return { width, height, rotation: 0, matrix: [1, 0, 0, 1, x, y] };
  }
}

export function toPdfPoint({ matrix: [a, b, c, d, e, f] }: PageFrame, x: number, y: number) {
  return { x: a * x + c * y + e, y: b * x + d * y + f };
}

export function isIdentity({ matrix }: PageFrame): boolean {
  return [1, 0, 0, 1, 0, 0].every((value, i) => matrix[i] === value);
}

/** Mesma regra do pdf.js: a parte do CropBox que cai dentro do MediaBox. */
function visibleBox(page: PDFPage): Box {
  const media = normalize(page.getMediaBox());
  const crop = normalize(page.getCropBox());
  const x = Math.max(media.x, crop.x);
  const y = Math.max(media.y, crop.y);
  const width = Math.min(media.x + media.width, crop.x + crop.width) - x;
  const height = Math.min(media.y + media.height, crop.y + crop.height) - y;
  return width > 0 && height > 0 ? { x, y, width, height } : media;
}

function normalize({ x, y, width, height }: Box): Box {
  return {
    x: Math.min(x, x + width),
    y: Math.min(y, y + height),
    width: Math.abs(width),
    height: Math.abs(height),
  };
}
