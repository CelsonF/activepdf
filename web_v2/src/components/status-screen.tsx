import { Link } from "@tanstack/react-router";
import { BrandLogo } from "@/components/brand-logo";
import { FieldFrame } from "@/components/field-frame";
import { Button } from "@/components/ui/button";
import { getDict, localePath, type Locale } from "@/lib/i18n";

const asRoute = (path: string) => path as never;

interface Props {
  locale: Locale;
  kind: "notFound" | "failed";
  /** O que aparece dentro do campo desenhado na folha. */
  code: string;
  onRetry?: () => void;
}

/** Tela inteira para endereço inexistente ou erro: uma folha com um campo por preencher. */
export function StatusScreen({ locale, kind, code, onRetry }: Props) {
  const t = getDict(locale).status;
  const { eyebrow, title, desc } = t[kind];
  const home = asRoute(localePath(locale, "/"));
  return (
    <div className="flex min-h-dvh flex-col bg-background text-ink">
      <header className="page-gutter py-5">
        <Link to={home} className="inline-block rounded-xl">
          <BrandLogo />
        </Link>
      </header>
      <main className="page-gutter flex flex-1 items-center py-12">
        <div className="mx-auto w-full max-w-2xl rounded-2xl border border-border bg-surface px-6 py-12 shadow-xl sm:px-14 sm:py-16">
          <p className="eyebrow">{eyebrow}</p>
          <p className="mt-6">
            <FieldFrame className="px-4 py-1.5 font-mono text-4xl font-medium text-primary sm:text-5xl">
              {code}
            </FieldFrame>
          </p>
          <h1 className="font-display mt-8 text-balance text-4xl sm:text-5xl">{title}</h1>
          <p className="mt-5 text-lg text-muted-foreground">{desc}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            {onRetry && (
              <Button size="lg" onClick={onRetry}>
                {t.retry}
              </Button>
            )}
            <Button asChild size="lg" variant={onRetry ? "outline" : "default"}>
              <Link to={home}>{t.home}</Link>
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
