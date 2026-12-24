import { Check } from "lucide-react";
import { FieldFrame } from "@/components/field-frame";
import type { HeroBlank, HeroSheet } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export type SheetStage = "drop" | "field" | "filled";

interface Props {
  stage: SheetStage;
  sheet: HeroSheet;
}

/** Ilustração de um passo. O texto ao lado já explica, então fica fora da leitura de tela. */
export function StepSheet({ stage, sheet }: Props) {
  return (
    <div
      aria-hidden
      className="relative flex h-60 items-start justify-center overflow-hidden rounded-2xl bg-muted pt-9"
    >
      {stage === "drop" && (
        <div className="absolute inset-4 rounded-xl border-2 border-dashed border-primary/50" />
      )}
      <div
        className={cn(
          "relative h-72 w-[76%] max-w-72 border border-border bg-surface p-6 shadow-lg",
          stage === "drop" && "-translate-y-2 -rotate-6",
        )}
      >
        <p className="font-display text-base text-ink">{sheet.title}</p>
        <p className="mt-2 text-[11px] text-muted-foreground">{sheet.prompt}</p>
        <div className="mt-6 grid gap-6 text-[13px] text-ink">
          {sheet.blanks.map((blank, i) => (
            <Sentence key={blank.answer} blank={blank} stage={stage} selected={i === 0} />
          ))}
        </div>
        {stage === "filled" && (
          <span className="absolute -right-3 -top-3 flex size-9 items-center justify-center rounded-full bg-pen-green text-primary-foreground">
            <Check className="h-5 w-5" />
          </span>
        )}
      </div>
    </div>
  );
}

interface SentenceProps {
  blank: HeroBlank;
  stage: SheetStage;
  selected: boolean;
}

function Sentence({ blank, stage, selected }: SentenceProps) {
  return (
    <p className="flex items-center gap-2 whitespace-nowrap">
      {blank.before}
      {stage === "field" && selected ? (
        <FieldFrame className="h-6 w-16" />
      ) : (
        <span className="h-6 w-16 border-b border-ink/50 text-center font-medium leading-6 text-pen-blue">
          {stage === "filled" && blank.answer}
        </span>
      )}
      {blank.after}
    </p>
  );
}
