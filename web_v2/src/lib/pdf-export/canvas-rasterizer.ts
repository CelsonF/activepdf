import type { TextRasterizer, TextStyle } from "./types.ts";

/** 4 pixels por ponto = 288 dpi, nítido também no papel. */
const PIXELS_PER_POINT = 4;
const PADDING = 1;

/** Usa as fontes do próprio dispositivo: cobre qualquer escrita sem baixar nada. */
export function createCanvasRasterizer(): TextRasterizer {
  const canvas = document.createElement("canvas");

  const prepare = (style: TextStyle) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D indisponível");
    ctx.font = `${style.italic ? "italic " : ""}${style.bold ? "bold " : ""}${style.size}px Helvetica, Arial, sans-serif`;
    return ctx;
  };

  return {
    measure: (text, style) => prepare(style).measureText(text).width,

    async rasterize(text, style) {
      const metrics = prepare(style).measureText(text);
      const left = Math.max(0, metrics.actualBoundingBoxLeft) + PADDING;
      const baseline = Math.max(0, metrics.actualBoundingBoxAscent) + PADDING;
      const right = Math.max(metrics.width, metrics.actualBoundingBoxRight) + PADDING;
      const bottom = Math.max(0, metrics.actualBoundingBoxDescent) + PADDING;

      canvas.width = Math.ceil((left + right) * PIXELS_PER_POINT);
      canvas.height = Math.ceil((baseline + bottom) * PIXELS_PER_POINT);
      // Mudar o tamanho limpa o contexto, inclusive a fonte.
      const ctx = prepare(style);
      ctx.scale(PIXELS_PER_POINT, PIXELS_PER_POINT);
      ctx.fillStyle = "rgb(13 20 51)";
      ctx.fillText(text, left, baseline);

      const blob = await toPngBlob(canvas);
      return {
        png: new Uint8Array(await blob.arrayBuffer()),
        width: canvas.width / PIXELS_PER_POINT,
        height: canvas.height / PIXELS_PER_POINT,
        baseline,
        left,
      };
    },
  };
}

export function toPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Não foi possível gerar o PNG"))),
      "image/png",
    );
  });
}
