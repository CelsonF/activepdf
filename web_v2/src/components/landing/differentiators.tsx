import { GraduationCap, Layers, ShieldCheck, Zap } from "lucide-react";
import { SectionHeading } from "@/components/landing/section-heading";
import type { Dict } from "@/lib/i18n";

const ICONS = [ShieldCheck, Layers, Zap, GraduationCap] as const;

export function Differentiators({ t }: { t: Dict }) {
  return (
    <section className="border-t border-border">
      <div className="page-gutter grid gap-12 py-20 lg:grid-cols-[1fr_1.15fr] lg:gap-20">
        <SectionHeading
          eyebrow={t.diff.eyebrow}
          title={t.diff.heading}
          sub={t.diff.sub}
          className="lg:sticky lg:top-16 lg:self-start"
        />
        <ul data-stagger className="divide-y divide-border border-y-2 border-ink">
          {t.diff.pillars.map((pillar, i) => {
            const Icon = ICONS[i] ?? ShieldCheck;
            return (
              <li key={pillar.title} className="flex gap-5 py-7">
                <Icon className="mt-0.5 h-6 w-6 shrink-0 text-primary" aria-hidden />
                <div>
                  <h3 className="text-xl font-semibold leading-tight">{pillar.title}</h3>
                  <p className="mt-2 max-w-lg text-muted-foreground">{pillar.desc}</p>
                  <p className="mt-3 font-mono text-xs font-medium text-ink">{pillar.metric}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
