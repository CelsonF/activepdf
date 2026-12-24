import { ShieldCheck, Upload } from "lucide-react";
import { PdfPickerButton } from "@/components/pdf-picker-button";
import type { ToolDict } from "@/lib/tool-i18n";

interface Props {
  onPick: (file: File) => void;
  labels: ToolDict;
  /** Lista de trabalhos salvos, quando há algum. */
  savedDocs?: React.ReactNode;
}

/** Editor sem PDF: a única coisa a fazer é abrir um, ou continuar um que ficou salvo. */
export function EmptyState({ onPick, labels, savedDocs }: Props) {
  return (
    <div className="flex min-h-full items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-border bg-surface shadow-xl">
        <div className="px-6 py-10 sm:px-12 sm:py-14">
          <h1 className="font-display text-balance text-4xl text-ink sm:text-5xl">
            {labels.emptyTitle}
          </h1>
          <p className="mt-5 max-w-md text-lg text-muted-foreground">{labels.emptyDesc}</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-3">
            <PdfPickerButton size="lg" onPick={onPick}>
              <Upload aria-hidden /> {labels.selectPdf}
            </PdfPickerButton>
            <span className="text-sm text-muted-foreground pointer-coarse:hidden">
              {labels.dropHint}
            </span>
          </div>
          <p className="mt-8 flex items-center gap-2 text-sm text-muted-foreground">
            <ShieldCheck className="h-4 w-4 shrink-0 text-pen-green" aria-hidden />
            {labels.localOnly}
          </p>
        </div>
        {savedDocs && (
          <div className="border-t border-border bg-background px-6 py-6 sm:px-12">
            <h2 className="eyebrow mb-3">{labels.resumeTitle}</h2>
            <div className="-mx-3">{savedDocs}</div>
          </div>
        )}
      </div>
    </div>
  );
}
