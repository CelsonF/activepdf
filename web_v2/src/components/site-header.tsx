import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { EditorLink } from "@/components/editor-link";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Button } from "@/components/ui/button";
import { getDict, localePath, type Locale } from "@/lib/i18n";

// localePath builds a valid registered route, but Link's `to` is a literal
// union and can't be narrowed from a runtime string.
const asRoute = (path: string) => path as never;

const NAV_LINK = "text-sm font-medium text-ink/70 transition-colors hover:text-ink";

interface Props {
  locale: Locale;
  /** Páginas que só existem em português escondem a troca de idioma. */
  showLanguages?: boolean;
}

export function SiteHeader({ locale, showLanguages = true }: Props) {
  const t = getDict(locale);
  const home = localePath(locale, "/");
  return (
    <header className="border-b border-border bg-card">
      <div className="page-gutter flex items-center justify-between gap-4 py-3.5 lg:py-5">
        <Link to={asRoute(home)} className="rounded-xl">
          <BrandLogo />
        </Link>
        <nav className="hidden items-center gap-8 md:flex">
          <a href={`${home}#recursos`} className={NAV_LINK}>
            {t.nav.features}
          </a>
          <EditorLink locale={locale} className={NAV_LINK}>
            {t.nav.editor}
          </EditorLink>
        </nav>
        <div className="flex items-center gap-1 sm:gap-2">
          {showLanguages && <LanguageSwitcher current={locale} page="/" />}
          <Button asChild>
            <EditorLink locale={locale}>
              {t.nav.openEditor} <ArrowRight className="max-sm:hidden" aria-hidden />
            </EditorLink>
          </Button>
        </div>
      </div>
    </header>
  );
}
