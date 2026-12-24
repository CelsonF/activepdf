import { useEffect } from "react";
import { HTML_LANG, type Locale } from "@/lib/i18n";

/** No editor o idioma não vem do endereço, então o `lang` da página é ajustado aqui. */
export function useDocumentLang(locale: Locale) {
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.lang;
    root.lang = HTML_LANG[locale];
    return () => {
      root.lang = previous;
    };
  }, [locale]);
}
