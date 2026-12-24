import { Link } from "@tanstack/react-router";
import { BrandLogo } from "@/components/brand-logo";
import { EditorLink } from "@/components/editor-link";
import { getDict, localePath, type Locale } from "@/lib/i18n";

const LINK = "transition-colors hover:text-ink";

export function SiteFooter({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  return (
    <footer className="border-t border-border bg-card">
      <div className="page-gutter flex flex-col gap-6 py-8 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
        <BrandLogo size="sm" />
        <nav className="flex flex-wrap gap-x-6 gap-y-3">
          <a href={`${localePath(locale, "/")}#recursos`} className={LINK}>
            {t.nav.features}
          </a>
          <EditorLink locale={locale} className={LINK}>
            {t.nav.editor}
          </EditorLink>
          {t.nav.guide && (
            <Link to="/blog/como-criar-apostilas-interativas-pdf" className={LINK}>
              {t.nav.guide}
            </Link>
          )}
        </nav>
        <p>
          © {new Date().getFullYear()} Grifo. {t.footer}
        </p>
      </div>
    </footer>
  );
}
