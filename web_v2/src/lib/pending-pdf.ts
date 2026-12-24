/**
 * Leva o PDF escolhido na página inicial até o editor. Fica só na memória desta
 * aba: o arquivo não é enviado nem salvo em lugar nenhum.
 */
let pending: File | null = null;

export function keepPendingPdf(file: File): void {
  pending = file;
}

export function hasPendingPdf(): boolean {
  return pending !== null;
}

/** Entrega o arquivo uma única vez, para ele não reabrir ao voltar ao editor. */
export function takePendingPdf(): File | null {
  const file = pending;
  pending = null;
  return file;
}
