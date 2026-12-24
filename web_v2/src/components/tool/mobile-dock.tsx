import { Check, PanelBottomOpen, PenLine, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Field, FieldType } from "@/lib/pdf-export/types";
import type { ToolDict } from "@/lib/tool-i18n";
import { cn } from "@/lib/utils";
import { FIELD_ICONS, FIELD_TYPES } from "./field-types";

interface Props {
  disabled: boolean;
  /** Ferramenta em uso; `null` no modo de preencher. */
  active: FieldType | null;
  selected: Field | null;
  onSelectTool: (type: FieldType) => void;
  onFill: () => void;
  onOpenPanel: () => void;
  onLabelChange: (label: string) => void;
  onDeleteField: () => void;
  onDeselect: () => void;
  labels: ToolDict;
}

/** Ferramentas ao alcance do polegar em telas pequenas, onde não cabem os painéis laterais. */
export function MobileDock(props: Props) {
  const { disabled, active, selected, labels } = props;
  return (
    <div className="shrink-0 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:hidden">
      {selected && active && (
        <div className="flex items-center gap-1 border-b border-border px-3 py-2">
          <Input
            value={selected.label}
            aria-label={labels.label}
            onChange={(e) => props.onLabelChange(e.target.value)}
          />
          <Button
            variant="ghost"
            size="icon"
            aria-label={labels.removeField}
            className="text-pen-red"
            onClick={props.onDeleteField}
          >
            <Trash2 />
          </Button>
          <Button variant="ghost" size="icon" aria-label={labels.done} onClick={props.onDeselect}>
            <Check />
          </Button>
        </div>
      )}
      <div className="mx-auto grid max-w-xl grid-cols-6 p-1.5">
        {FIELD_TYPES.map((type) => (
          <DockButton
            key={type}
            icon={FIELD_ICONS[type]}
            label={labels[type]}
            pressed={active === type}
            disabled={disabled}
            onClick={() => props.onSelectTool(type)}
          />
        ))}
        <DockButton
          icon={PenLine}
          label={labels.fill}
          pressed={active === null}
          disabled={disabled}
          onClick={props.onFill}
        />
        <DockButton
          icon={PanelBottomOpen}
          label={labels.panel}
          disabled={disabled}
          onClick={props.onOpenPanel}
        />
      </div>
    </div>
  );
}

interface DockButtonProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  /** Fica de fora quando o botão abre algo, em vez de escolher. */
  pressed?: boolean;
  disabled: boolean;
  onClick: () => void;
}

function DockButton({ icon: Icon, label, pressed, disabled, onClick }: DockButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex min-h-12 min-w-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-medium transition-colors disabled:opacity-40",
        pressed ? "bg-primary text-primary-foreground" : "text-ink/80",
      )}
    >
      <Icon className="h-5 w-5" />
      <span className="max-w-full truncate">{label}</span>
    </button>
  );
}
