import { ArrowRight, Upload } from "lucide-react";
import { EditorLink } from "@/components/editor-link";
import { PdfPickerButton } from "@/components/pdf-picker-button";
import { Button } from "@/components/ui/button";
import type { Dict, Locale } from "@/lib/i18n";

interface Props {
  locale: Locale;
  t: Dict;
  onPick: (file: File) => void;
}

export function FinalCta({ locale, t, onPick }: Props) {
  return (
    <section className="bg-accent">
      <div data-reveal className="page-gutter py-20 text-center">
        <h2 className="font-display mx-auto max-w-3xl text-balance text-4xl text-ink md:text-6xl">
          {t.finalCta.heading}
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-lg text-ink/75">{t.finalCta.sub}</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <PdfPickerButton size="lg" onPick={onPick}>
            <Upload aria-hidden /> {t.hero.ctaPrimary}
          </PdfPickerButton>
          <Button asChild variant="outline" size="lg">
            <EditorLink locale={locale}>
              {t.finalCta.openEditor} <ArrowRight aria-hidden />
            </EditorLink>
          </Button>
        </div>
      </div>
    </section>
  );
}
