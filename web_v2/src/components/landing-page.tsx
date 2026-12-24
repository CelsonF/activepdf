import { Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { toast } from "sonner";
import {
  ArrowRight,
  Upload,
  Highlighter,
  CheckCircle2,
  FileText,
  PenLine,
  Download,
  ShieldCheck,
  Zap,
  Layers,
  GraduationCap,
  X,
  Check,
  Lock,
} from "lucide-react";
import { LanguageSwitcher } from "@/components/language-switcher";
import { PdfDropOverlay } from "@/components/pdf-drop-overlay";
import { Toaster } from "@/components/ui/sonner";
import { useOpenInEditor } from "@/hooks/use-open-in-editor";
import { usePdfDrop } from "@/hooks/use-pdf-drop";
import { getDict, localePath, type Locale } from "@/lib/i18n";
import { PaperScene } from "@/components/landing/paper-scene";

// Cast helper: localePath builds a valid registered route, but Link's `to`
// is a literal union and can't be narrowed from a runtime string.
const asRoute = (p: string) => p as never;

export function LandingPage({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const { isOpening, openInEditor } = useOpenInEditor();
  // The whole page takes the file: the copy invites people to drop it anywhere.
  const { isDragging, handlers } = usePdfDrop(
    (file) => void openInEditor(file),
    () => toast.error(t.drop.notPdf),
  );
  useScrollReveals();
  return (
    <div className="flex min-h-screen flex-col bg-background text-ink" {...handlers}>
      <Toaster position="bottom-center" />
      {(isDragging || isOpening) && (
        <PdfDropOverlay className="fixed z-50" label={isOpening ? t.drop.opening : t.drop.here} />
      )}
      <Nav locale={locale} t={t} />
      <main className="flex-1">
        <Hero t={t} onPick={(file) => void openInEditor(file)} />
        <Differentiators t={t} />
        <Features t={t} />
        <Compare t={t} />
        <Privacy t={t} />
        <FinalCta locale={locale} t={t} />
      </main>
      <Footer t={t} />
    </div>
  );
}

/** Sections rise into place as they are scrolled to; each group cascades on its own. */
function useScrollReveals() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cancelled = false;
    let cleanup: (() => void) | undefined;
    (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);

      const ctx = gsap.context(() => {
        const reveal = (targets: Element | Element[], trigger: Element, stagger = 0) =>
          gsap.from(targets, {
            y: 28,
            opacity: 0,
            duration: 0.7,
            stagger,
            ease: "power3.out",
            // Leave no inline transform behind, so hover effects keep working.
            clearProps: "transform,opacity",
            scrollTrigger: { trigger, start: "top 85%", once: true },
          });
        const below = (el: Element) => el.getBoundingClientRect().top > window.innerHeight * 0.85;
        gsap.utils
          .toArray<HTMLElement>("[data-reveal]")
          .filter(below)
          .forEach((el) => reveal(el, el));
        gsap.utils
          .toArray<HTMLElement>("[data-stagger]")
          .filter(below)
          .forEach((group) => reveal(Array.from(group.children), group, 0.09));
      });
      cleanup = () => ctx.revert();
    })();
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);
}

function Logo({ locale }: { locale: Locale }) {
  return (
    <Link to={asRoute(localePath(locale, "/"))} className="flex items-center gap-2.5">
      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <Highlighter className="h-5 w-5" />
      </span>
      <span className="relative text-lg font-bold tracking-tight">
        <span className="relative z-10 px-1 text-highlight-mark">Grifo</span>
      </span>
    </Link>
  );
}

function Nav({ locale, t }: { locale: Locale; t: ReturnType<typeof getDict> }) {
  return (
    <header className="flex items-center justify-between gap-4 border-b border-border bg-card px-8 py-5">
      <Logo locale={locale} />
      <nav className="hidden items-center gap-8 md:flex">
        <a href={`${localePath(locale, "/")}#recursos`} className="text-sm font-medium text-ink/70 transition-colors hover:text-ink">
          {t.nav.features}
        </a>
        <Link to="/tool" className="text-sm font-medium text-ink/70 transition-colors hover:text-ink">
          {t.nav.editor}
        </Link>
      </nav>
      <div className="flex items-center gap-2">
        <LanguageSwitcher current={locale} page="/" />
        <Link to="/tool" className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[1.02]">
          {t.nav.openEditor} <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </header>
  );
}

function Hero({ t, onPick }: { t: ReturnType<typeof getDict>; onPick: (file: File) => void }) {
  return (
    <section className="relative overflow-hidden px-8 pb-20 pt-12 md:px-14 md:pt-16">
      <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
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
              <label className="relative inline-flex cursor-pointer items-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-base font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition-transform focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 hover:scale-[1.02]">
                <Upload className="h-5 w-5" /> {t.hero.ctaPrimary}
                <input
                  type="file"
                  accept="application/pdf"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onPick(file);
                    e.target.value = "";
                  }}
                />
              </label>
              <Link
                to="/tool"
                className="inline-flex items-center gap-2 rounded-xl border-2 border-ink bg-surface px-6 py-3.5 text-base font-semibold text-ink transition-transform hover:scale-[1.02]"
              >
                {t.hero.ctaSecondary} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-sm text-foreground/80">
              {t.hero.bullets.map((b) => (
                <li key={b} className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-pen-green" /> {b}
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

function Differentiators({ t }: { t: ReturnType<typeof getDict> }) {
  const icons = [ShieldCheck, Layers, Zap, GraduationCap];
  const colors = ["var(--color-pen-blue)", "var(--color-pen-red)", "var(--color-pen-orange)", "var(--color-pen-green)"];
  return (
    <section className="border-t border-border bg-background">
      <div className="px-8 py-20 md:px-14">
        <div data-reveal className="max-w-3xl">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{t.diff.eyebrow}</p>
          <h2 className="font-display mt-3 text-4xl md:text-5xl text-ink">{t.diff.heading}</h2>
          <p className="mt-5 text-lg text-muted-foreground">{t.diff.sub}</p>
        </div>
        <div data-stagger className="mt-12 grid gap-4 md:grid-cols-2">
          {t.diff.pillars.map((p, i) => {
            const Icon = icons[i] ?? ShieldCheck;
            return (
              <article key={p.title} className="group relative overflow-hidden rounded-2xl border border-border bg-card p-7 transition-all hover:-translate-y-1 hover:shadow-xl">
                <div className="flex items-start justify-between gap-4">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl text-white" style={{ backgroundColor: colors[i] }}>
                    <Icon className="h-6 w-6" />
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-muted-foreground">{p.metric}</span>
                </div>
                <h3 className="mt-5 text-xl font-semibold leading-tight">{p.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{p.desc}</p>
                <div
                  className="pointer-events-none absolute inset-x-0 -bottom-px h-1 origin-left scale-x-0 transition-transform duration-500 group-hover:scale-x-100"
                  style={{ backgroundColor: colors[i] }}
                  aria-hidden
                />
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Features({ t }: { t: ReturnType<typeof getDict> }) {
  const icons = [FileText, PenLine, Download];
  const colors = ["var(--color-pen-blue)", "var(--color-pen-red)", "var(--color-pen-green)"];
  return (
    <section id="recursos" className="border-t border-border bg-card">
      <div className="px-8 py-20 md:px-14">
        <div data-reveal>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{t.features.eyebrow}</p>
          <h2 className="font-display mt-3 text-4xl md:text-5xl text-ink">{t.features.heading}</h2>
        </div>
        <div data-stagger className="mt-10 grid gap-4 md:grid-cols-3">
          {t.features.items.map((item, i) => {
            const Icon = icons[i];
            return (
              <article key={item.title} className="rounded-2xl border border-border bg-background p-6 transition-shadow hover:shadow-lg">
                <span
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-white"
                  style={{ backgroundColor: colors[i] }}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-5 text-lg font-semibold leading-tight">{item.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{item.desc}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Compare({ t }: { t: ReturnType<typeof getDict> }) {
  return (
    <section className="border-t border-border bg-background">
      <div className="px-8 py-20 md:px-14">
        <div data-reveal className="max-w-3xl">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{t.compare.eyebrow}</p>
          <h2 className="font-display mt-3 text-4xl md:text-5xl text-ink">{t.compare.heading}</h2>
          <p className="mt-5 text-lg text-muted-foreground">{t.compare.sub}</p>
        </div>
        <div data-reveal className="mt-10 overflow-hidden rounded-2xl border border-border bg-card">
          <div className="grid grid-cols-[1.4fr_1fr_1fr] items-center border-b border-border bg-primary px-6 py-4 text-xs font-mono uppercase tracking-[0.15em] text-primary-foreground">
            <span>—</span>
            <span className="flex items-center gap-2"><Highlighter className="h-4 w-4" /> {t.compare.columns.grifo}</span>
            <span className="text-primary-foreground/70">{t.compare.columns.others}</span>
          </div>
          {t.compare.rows.map((row, i) => (
            <div
              key={row.feature}
              className={`grid grid-cols-[1.4fr_1fr_1fr] items-center gap-4 px-6 py-4 text-sm ${i % 2 ? "bg-background/50" : ""}`}
            >
              <span className="font-medium text-ink">{row.feature}</span>
              <span className="flex items-center gap-2 text-ink">
                <Check className="h-4 w-4" style={{ color: "var(--color-pen-green)" }} />
                {row.grifo}
              </span>
              <span className="flex items-center gap-2 text-muted-foreground">
                <X className="h-4 w-4 text-destructive" />
                {row.others}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Privacy({ t }: { t: ReturnType<typeof getDict> }) {
  return (
    <section className="border-t border-border bg-primary text-primary-foreground">
      <div className="grid gap-10 px-8 py-20 md:px-14 lg:grid-cols-[1.1fr_1fr] lg:items-center">
        <div data-reveal>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary-foreground/70">{t.privacy.eyebrow}</p>
          <h2 className="font-display mt-3 text-4xl md:text-5xl">
            {t.privacy.heading}
          </h2>
          <p className="mt-6 max-w-xl text-base text-primary-foreground/85">{t.privacy.desc}</p>
          <Link to="/tool" className="mt-8 inline-flex items-center gap-2 rounded-xl bg-surface px-6 py-3.5 text-base font-semibold text-primary transition-transform hover:scale-[1.02]">
            <Lock className="h-5 w-5" /> {t.privacy.cta}
          </Link>
        </div>
        <ul data-stagger className="grid gap-3">
          {t.privacy.points.map((p) => (
            <li key={p} className="flex items-start gap-3 rounded-xl border border-primary-foreground/20 bg-primary-foreground/5 px-5 py-4 text-sm">
              <ShieldCheck className="mt-0.5 h-5 w-5 text-primary-foreground" />
              <span>{p}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function FinalCta({ locale, t }: { locale: Locale; t: ReturnType<typeof getDict> }) {
  return (
    <section className="border-t border-border bg-accent">
      <div data-reveal className="px-8 py-20 text-center md:px-14">
        <h2 className="font-display mx-auto max-w-3xl text-4xl md:text-6xl text-ink">{t.finalCta.heading}</h2>
        <p className="mx-auto mt-5 max-w-xl text-lg text-ink/75">{t.finalCta.sub}</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link to="/tool" className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-base font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition-transform hover:scale-[1.02]">
            <Upload className="h-5 w-5" /> {t.finalCta.primary}
          </Link>
          <Link to="/tool" className="inline-flex items-center gap-2 rounded-xl border-2 border-ink bg-card px-6 py-3.5 text-base font-semibold text-ink transition-transform hover:scale-[1.02]">
            {t.finalCta.secondary} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

function Footer({ t }: { t: ReturnType<typeof getDict> }) {
  return (
    <footer className="border-t border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-4 px-8 py-6 text-sm text-muted-foreground">
        <span className="font-bold text-ink">Grifo</span>
        <p>© {new Date().getFullYear()} Grifo. {t.footer}</p>
      </div>
    </footer>
  );
}