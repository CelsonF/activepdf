import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { keepPendingPdf } from "@/lib/pending-pdf";

/** Abre um PDF no editor a partir de outra página, sem o arquivo sair do navegador. */
export function useOpenInEditor() {
  const navigate = useNavigate();
  const [isOpening, setIsOpening] = useState(false);

  const openInEditor = async (file: File) => {
    keepPendingPdf(file);
    setIsOpening(true);
    try {
      await navigate({ to: "/tool" });
    } finally {
      setIsOpening(false);
    }
  };

  return { isOpening, openInEditor };
}
