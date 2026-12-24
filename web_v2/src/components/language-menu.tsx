import { ChevronDown, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LANGUAGE_WORD, LOCALES, LOCALE_FULL_LABEL, LOCALE_LABEL, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface Props {
  current: Locale;
  /** Endereço de cada idioma, quando trocar de idioma é trocar de página. */
  hrefFor?: (locale: Locale) => string;
  onSelect?: (locale: Locale) => void;
  className?: string;
}

/** Menu de idioma, igual no site e no editor. */
export function LanguageMenu({ current, hrefFor, onSelect, className }: Props) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          aria-label={`${LANGUAGE_WORD[current]}: ${LOCALE_FULL_LABEL[current]}`}
          className={cn("gap-1.5 px-2.5", className)}
        >
          <Globe aria-hidden />
          {LOCALE_LABEL[current]}
          <ChevronDown className="opacity-60" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44 rounded-xl">
        {LOCALES.map((locale) => (
          <DropdownMenuItem
            key={locale}
            asChild={hrefFor !== undefined}
            onSelect={() => onSelect?.(locale)}
            aria-current={locale === current ? "true" : undefined}
            className={cn(
              "cursor-pointer justify-between rounded-lg px-2.5 py-2",
              locale === current && "font-semibold",
            )}
          >
            {hrefFor ? (
              <a href={hrefFor(locale)} hrefLang={locale}>
                <LanguageName locale={locale} />
              </a>
            ) : (
              <LanguageName locale={locale} />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function LanguageName({ locale }: { locale: Locale }) {
  return (
    <>
      {LOCALE_FULL_LABEL[locale]}
      <span className="font-mono text-[11px] text-muted-foreground" aria-hidden>
        {LOCALE_LABEL[locale]}
      </span>
    </>
  );
}
