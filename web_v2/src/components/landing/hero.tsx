import { ArrowRight, CheckCircle2, Upload } from "lucide-react";
import { EditorLink } from "@/components/editor-link";
import { PaperScene } from "@/components/landing/paper-scene";
import { PdfPickerButton } from "@/components/pdf-picker-button";
import { Button } from "@/components/ui/button";
import type { Dict, Locale } from "@/lib/i18n";

interface Props {
  locale: Locale;
  t: Dict;
  onPick: (file: File) => void;
}

export function Hero({ locale, t, onPick }: Props) {
  return (
    <section className="overflow-hidden">
      <div className="page-gutter grid items-center gap-10 pb-20 pt-12 md:pt-16 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <p className="hero-rise font-mono text-xs uppercase tracking-[0.2em] text-ink/70">
            {t.hero.eyebrow}
          </p>
          <h1 className="font-display mt-8 text-[clamp(2.6rem,7vw,6rem)] text-ink">
            <span className="hero-rise hero-rise-1 block text-balance">{t.hero.titleLine1}</span>
            <span className="hero-rise hero-rise-2 block">
              {t.hero.titleLine2} <HeroHighlight>{t.hero.titleHighlight}</HeroHighlight>
            </span>
          </h1>
          <div className="hero-rise hero-rise-3">
            <p className="mt-10 max-w-xl text-lg text-ink/80">{t.hero.description}</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <PdfPickerButton size="lg" onPick={onPick}>
                <Upload aria-hidden /> {t.hero.ctaPrimary}
              </PdfPickerButton>
              <Button asChild variant="outline" size="lg">
                <EditorLink locale={locale}>
                  {t.hero.ctaSecondary} <ArrowRight aria-hidden />
                </EditorLink>
              </Button>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-sm text-foreground/80">
              {t.hero.bullets.map((bullet) => (
                <li key={bullet} className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-pen-green" aria-hidden /> {bullet}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="relative h-[400px] w-full md:h-[480px] lg:h-[560px]">
          <PaperScene labels={t.hero} />
        </div>
      </div>
    </section>
  );
}

/**
 * The brand's highlighter stroke: it starts on the hero's key word and runs off
 * the right edge of the screen, passing behind the worksheets.
 */
function HeroHighlight({ children }: { children: string }) {
  return (
    <span className="relative mt-[0.14em] inline-block whitespace-nowrap">
      {children}
      <span aria-hidden className="hero-stroke">
        {children}
      </span>
    </span>
  );
}
