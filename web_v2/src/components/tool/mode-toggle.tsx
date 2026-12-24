import { PenLine, SquarePen } from "lucide-react";
import type { ToolDict } from "@/lib/tool-i18n";
import { cn } from "@/lib/utils";
import type { EditorMode } from "./field-types";

interface Props {
  mode: EditorMode;
  onChange: (mode: EditorMode) => void;
  labels: Pick<ToolDict, "mode" | "editFields" | "fill">;
  className?: string;
}

export function ModeToggle({ mode, onChange, labels, className }: Props) {
  const options = [
    { value: "edit", label: labels.editFields, icon: SquarePen },
    { value: "fill", label: labels.fill, icon: PenLine },
  ] as const;
  return (
    <div
      role="group"
      aria-label={labels.mode}
      className={cn("inline-flex rounded-xl bg-secondary p-1", className)}
    >
      {options.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          aria-pressed={mode === value}
          onClick={() => onChange(value)}
          className={cn(
            "flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1 text-sm font-medium transition-colors",
            mode === value
              ? "bg-surface text-ink shadow-sm"
              : "text-muted-foreground hover:text-ink",
          )}
        >
          <Icon className={cn("h-3.5 w-3.5", mode === value && "text-primary")} />
          {label}
        </button>
      ))}
    </div>
  );
}
