import { Link } from "@tanstack/react-router";
import { Check, Save } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { LanguageMenu } from "@/components/language-menu";
import { Button } from "@/components/ui/button";
import { localePath, type Locale } from "@/lib/i18n";
import type { ToolDict } from "@/lib/tool-i18n";

const asRoute = (path: string) => path as never;

interface Props {
  locale: Locale;
  onLocaleChange: (locale: Locale) => void;
  fileName: string;
  labels: ToolDict;
  /** Ações do documento; vazio enquanto não há PDF. */
  children?: React.ReactNode;
}

export function EditorHeader({ locale, onLocaleChange, fileName, labels, children }: Props) {
  return (
    <header className="flex h-14 shrink-0 items-center gap-1.5 border-b border-border bg-card px-3 sm:gap-2 sm:px-5 lg:h-16">
      <Link
        to={asRoute(localePath(locale, "/"))}
        aria-label={labels.backHome}
        className="rounded-xl"
      >
        <BrandLogo size="sm" wordmarkClassName="hidden md:inline" />
      </Link>
      <span
        title={fileName || undefined}
        className="ml-1.5 min-w-0 flex-1 truncate text-sm text-muted-foreground sm:ml-3"
      >
        {fileName}
      </span>
      <LanguageMenu current={locale} onSelect={onLocaleChange} />
      {children}
    </header>
  );
}

interface SaveButtonProps {
  disabled: boolean;
  saved: boolean;
  onSave: () => void;
  labels: Pick<ToolDict, "save" | "saved" | "kbdSave">;
}

export function SaveButton({ disabled, saved, onSave, labels }: SaveButtonProps) {
  return (
    <Button
      variant="outline"
      disabled={disabled}
      onClick={onSave}
      title={labels.save}
      className="max-sm:px-2.5"
    >
      {saved ? <Check className="text-pen-green" aria-hidden /> : <Save aria-hidden />}
      <span aria-live="polite" className="max-sm:sr-only">
        {saved ? labels.saved : labels.save}
      </span>
    </Button>
  );
}
