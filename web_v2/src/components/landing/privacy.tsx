import { ShieldCheck, Upload } from "lucide-react";
import { PdfPickerButton } from "@/components/pdf-picker-button";
import type { Dict } from "@/lib/i18n";

interface Props {
  t: Dict;
  onPick: (file: File) => void;
}

export function Privacy({ t, onPick }: Props) {
  return (
    <section className="bg-primary text-primary-foreground">
      <div className="page-gutter grid gap-12 py-20 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-20">
        <div data-reveal>
          <p className="eyebrow text-primary-foreground/80">{t.privacy.eyebrow}</p>
          <h2 className="font-display mt-3 text-balance text-4xl md:text-5xl">
            {t.privacy.heading}
          </h2>
          <p className="mt-6 max-w-xl text-lg text-primary-foreground/90">{t.privacy.desc}</p>
          <PdfPickerButton variant="outline" size="lg" className="mt-8" onPick={onPick}>
            <Upload aria-hidden /> {t.privacy.cta}
          </PdfPickerButton>
        </div>
        <ul
          data-stagger
          className="divide-y divide-primary-foreground/25 border-y border-primary-foreground/25"
        >
          {t.privacy.points.map((point) => (
            <li key={point} className="flex items-center gap-4 py-5">
              <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden />
              {point}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
