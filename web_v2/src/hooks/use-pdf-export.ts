import type { RefObject } from "react";
import { toast } from "sonner";
import { createCanvasRasterizer } from "@/lib/pdf-export/canvas-rasterizer";
import { buildPageImage } from "@/lib/pdf-export/page-image";
import type { Field } from "@/lib/pdf-export/types";
import type { ToolDict } from "@/lib/tool-i18n";

interface Options {
  pdfBytes: Uint8Array | null;
  pdfName: string;
  numPages: number;
  page: number;
  fields: readonly Field[];
  notes: Readonly<Record<number, string>>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  pageSizeRef: RefObject<{ w: number; h: number }>;
  scale: number;
  labels: Pick<
    ToolDict,
    "page" | "notesTitle" | "exportFailed" | "exportRetry" | "exportProtected"
  >;
}

export interface ExportOptions {
  includeNotes: boolean;
}

// A pdf-lib é pesada: só carrega quando alguém exporta.
const loadBuilder = () => import("@/lib/pdf-export/build-pdf");

/** As quatro exportações do editor. Se uma falhar, avisa na tela em vez de não fazer nada. */
export function usePdfExport(options: Options) {
  const { pdfBytes, pdfName, numPages, page, fields, labels } = options;
  const baseName = pdfName.replace(/\.pdf$/i, "");

  const run = async (action: () => Promise<void>) => {
    try {
      await action();
    } catch (error) {
      const isProtected = await loadBuilder().then(
        (builder) => builder.isProtectedPdfError(error),
        () => false,
      );
      toast.error(labels.exportFailed, {
        description: isProtected ? labels.exportProtected : labels.exportRetry,
      });
    }
  };

  const buildOptions = (bytes: Uint8Array, { includeNotes }: ExportOptions) => ({
    pdfBytes: bytes,
    fields,
    rasterizer: createCanvasRasterizer(),
    notes: includeNotes
      ? { byPage: options.notes, title: labels.notesTitle, pageLabel: labels.page }
      : undefined,
  });

  return {
    exportFilled: (exportOptions: ExportOptions) =>
      run(async () => {
        if (!pdfBytes) return;
        const { buildFilledPdf } = await loadBuilder();
        downloadPdf(
          await buildFilledPdf(buildOptions(pdfBytes, exportOptions)),
          `${baseName}-preenchido.pdf`,
        );
      }),

    exportRange: (from: number, to: number, exportOptions: ExportOptions) =>
      run(async () => {
        if (!pdfBytes || !numPages) return;
        const { buildFilledPdf, clampRange } = await loadBuilder();
        const range = clampRange(from, to, numPages);
        downloadPdf(
          await buildFilledPdf({ ...buildOptions(pdfBytes, exportOptions), range }),
          `${baseName}-paginas-${range.start}-${range.end}.pdf`,
        );
      }),

    exportTemplate: (exportOptions: ExportOptions) =>
      run(async () => {
        if (!pdfBytes) return;
        const { buildTemplatePdf } = await loadBuilder();
        downloadPdf(
          await buildTemplatePdf(buildOptions(pdfBytes, exportOptions)),
          `${baseName}-campos.pdf`,
        );
      }),

    exportPagePng: () =>
      run(async () => {
        const canvas = options.canvasRef.current;
        if (!canvas) return;
        const image = await buildPageImage({
          canvas,
          layoutWidth: options.pageSizeRef.current.w / options.scale,
          fields: fields.filter((field) => field.page === page),
        });
        downloadBlob(image, `${baseName}-pagina-${page}.png`);
      }),
  };
}

function downloadPdf(bytes: Uint8Array, filename: string) {
  downloadBlob(new Blob([bytes as BlobPart], { type: "application/pdf" }), filename);
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
