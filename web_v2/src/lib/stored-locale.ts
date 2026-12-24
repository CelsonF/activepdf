import { LOCALES, type Locale } from "@/lib/i18n";

const STORAGE_KEY = "grifo:tool:locale";

/** Idioma escolhido antes neste navegador, ou `null`. */
export function loadStoredLocale(): Locale | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return LOCALES.find((locale) => locale === value) ?? null;
  } catch {
    return null; // Armazenamento bloqueado: segue no idioma do navegador.
  }
}

/** Guarda o idioma, para o editor abrir no mesmo da página em que a pessoa estava. */
export function persistLocale(locale: Locale) {
  try {
    window.localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // Armazenamento bloqueado: o idioma vale só para esta visita.
  }
}
