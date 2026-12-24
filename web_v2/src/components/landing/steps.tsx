import { SectionHeading } from "@/components/landing/section-heading";
import { StepSheet, type SheetStage } from "@/components/landing/step-sheet";
import type { Dict } from "@/lib/i18n";

const STAGES: readonly SheetStage[] = ["drop", "field", "filled"];

/** Os três passos mostrados na mesma folha: solta, campo desenhado, preenchida. */
export function Steps({ t }: { t: Dict }) {
  return (
    <section id="recursos" className="scroll-mt-4 border-t border-border bg-card">
      <div className="page-gutter py-20">
        <SectionHeading eyebrow={t.features.eyebrow} title={t.features.heading} />
        <ol data-stagger className="mt-12 grid gap-10 md:grid-cols-3 md:gap-6">
          {t.features.items.map((item, i) => (
            <li key={item.title}>
              <StepSheet stage={STAGES[i] ?? "filled"} sheet={t.hero.sheets[0]} />
              <h3 className="mt-6 flex items-baseline gap-3 text-lg font-semibold leading-tight">
                <span className="font-mono text-sm text-primary">{i + 1}</span>
                {item.title}
              </h3>
              <p className="mt-2 max-w-sm pl-6 text-sm text-muted-foreground">{item.desc}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
