import type { FieldType } from "@/lib/pdf-export/types";
import type { ToolDict } from "@/lib/tool-i18n";
import { cn } from "@/lib/utils";
import { FIELD_ICONS, FIELD_TYPES } from "./field-types";

interface Props {
  /** Ferramenta em uso; `null` no modo de preencher. */
  active: FieldType | null;
  onSelect: (type: FieldType) => void;
  labels: ToolDict;
}

export function ToolPalette({ active, onSelect, labels }: Props) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {FIELD_TYPES.map((type) => {
        const Icon = FIELD_ICONS[type];
        return (
          <button
            key={type}
            type="button"
            aria-pressed={active === type}
            onClick={() => onSelect(type)}
            className={cn(
              "flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-xs font-medium transition-colors",
              active === type
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border text-ink/80 hover:border-ink/40 hover:text-ink",
            )}
          >
            <Icon className="h-4 w-4" />
            {labels[type]}
          </button>
        );
      })}
    </div>
  );
}
