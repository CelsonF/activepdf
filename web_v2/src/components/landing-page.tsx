import { toast } from "sonner";
import { Compare } from "@/components/landing/compare";
import { Differentiators } from "@/components/landing/differentiators";
import { FinalCta } from "@/components/landing/final-cta";
import { Hero } from "@/components/landing/hero";
import { Privacy } from "@/components/landing/privacy";
import { Steps } from "@/components/landing/steps";
import { PdfDropOverlay } from "@/components/pdf-drop-overlay";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Toaster } from "@/components/ui/sonner";
import { useOpenInEditor } from "@/hooks/use-open-in-editor";
import { usePdfDrop } from "@/hooks/use-pdf-drop";
import { useScrollReveals } from "@/hooks/use-scroll-reveals";
import { getDict, type Locale } from "@/lib/i18n";

export function LandingPage({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const { isOpening, openInEditor } = useOpenInEditor(locale);
  const onPick = (file: File) => void openInEditor(file);
  // The whole page takes the file: the copy invites people to drop it anywhere.
  const { isDragging, handlers } = usePdfDrop(onPick, () => toast.error(t.drop.notPdf));
  useScrollReveals();
  return (
    <div className="flex min-h-screen flex-col bg-background text-ink" {...handlers}>
      <Toaster position="bottom-center" />
      {(isDragging || isOpening) && (
        <PdfDropOverlay className="fixed z-50" label={isOpening ? t.drop.opening : t.drop.here} />
      )}
      <SiteHeader locale={locale} />
      <main className="flex-1">
        <Hero locale={locale} t={t} onPick={onPick} />
        <Differentiators t={t} />
        <Steps t={t} />
        <Compare t={t} />
        <Privacy t={t} onPick={onPick} />
        <FinalCta locale={locale} t={t} onPick={onPick} />
      </main>
      <SiteFooter locale={locale} />
    </div>
  );
}
