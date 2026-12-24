import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import type { Locale } from "@/lib/i18n";
import { keepPendingPdf } from "@/lib/pending-pdf";
import { persistLocale } from "@/lib/stored-locale";

/** Abre um PDF no editor, no idioma da página atual, sem o arquivo sair do navegador. */
export function useOpenInEditor(locale: Locale) {
  const navigate = useNavigate();
  const [isOpening, setIsOpening] = useState(false);

  const openInEditor = async (file: File) => {
    keepPendingPdf(file);
    persistLocale(locale);
    setIsOpening(true);
    try {
      await navigate({ to: "/tool" });
    } finally {
      setIsOpening(false);
    }
  };

  return { isOpening, openInEditor };
}
