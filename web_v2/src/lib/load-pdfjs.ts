/**
 * Carrega a pdf.js já com o worker configurado. Use sempre esta função: sem o
 * worker, `getDocument` falha, e um PDF vindo da página inicial chega antes de
 * qualquer configuração feita à parte.
 */
export async function loadPdfjs() {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url,
  ).toString();
  return pdfjs;
}
