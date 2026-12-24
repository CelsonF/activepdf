import { toPngBlob } from "./canvas-rasterizer.ts";
import type { Field } from "./types.ts";

interface Options {
  /** Canvas já renderizado da página (em devicePixelRatio). */
  canvas: HTMLCanvasElement;
  /** Largura da página com zoom de 100%, a medida em que a fonte dos campos é definida. */
  layoutWidth: number;
  fields: readonly Field[];
}

/** Imagem PNG da página na tela com os campos por cima. */
export function buildPageImage({ canvas, layoutWidth, fields }: Options): Promise<Blob> {
  const out = document.createElement("canvas");
  out.width = canvas.width;
  out.height = canvas.height;
  const ctx = out.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponível");
  ctx.drawImage(canvas, 0, 0);
  // O canvas está no zoom e no devicePixelRatio da tela; a fonte dos campos acompanha.
  const ratio = canvas.width / (layoutWidth || canvas.width);

  ctx.textBaseline = "middle";
  for (const field of fields) {
    const x = field.x * canvas.width;
    const y = field.y * canvas.height;
    const w = field.w * canvas.width;
    const h = field.h * canvas.height;
    ctx.strokeStyle = "rgba(64,90,210,0.9)";
    ctx.lineWidth = ratio;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = "#101427";
    if (field.type === "checkbox") {
      if (field.value === "true" || field.value === "1") {
        ctx.font = `${14 * ratio}px Inter, sans-serif`;
        ctx.fillText("✓", x + w * 0.2, y + h / 2);
      }
    } else if (field.value) {
      ctx.font = `${(field.fontSize ?? 14) * ratio}px Inter, sans-serif`;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x + 2 * ratio, y, w - 4 * ratio, h);
      ctx.clip();
      ctx.fillText(field.value, x + 4 * ratio, y + h / 2);
      ctx.restore();
    }
  }
  return toPngBlob(out);
}
