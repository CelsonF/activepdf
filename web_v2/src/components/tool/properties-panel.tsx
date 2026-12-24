import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Field } from "@/lib/pdf-export/types";
import type { ToolDict } from "@/lib/tool-i18n";

interface Props {
  field: Field;
  /** Tamanho da página com zoom de 100%, para as medidas não mudarem com o zoom. */
  pageSize: { w: number; h: number };
  onChange: (patch: Partial<Field>) => void;
  onDelete: () => void;
  onClose: () => void;
  labels: ToolDict;
}

/** Ajustes do campo selecionado. */
export function PropertiesPanel(props: Props) {
  const { field, onChange, onDelete, onClose, labels } = props;
  const pageW = props.pageSize.w || 1;
  const pageH = props.pageSize.h || 1;
  return (
    <div className="grid gap-3">
      <p className="text-xs text-muted-foreground">
        <span className="font-medium text-ink">{labels[field.type]}</span> · {labels.page}{" "}
        {field.page}
      </p>
      <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">
        {labels.label}
        <Input value={field.label} onChange={(e) => onChange({ label: e.target.value })} />
      </label>
      <div className="grid grid-cols-3 gap-2">
        <NumberField
          label={labels.width}
          value={Math.round(field.w * pageW)}
          onChange={(v) => onChange({ w: Math.max(0.02, Math.min(1 - field.x, v / pageW)) })}
        />
        <NumberField
          label={labels.height}
          value={Math.round(field.h * pageH)}
          onChange={(v) => onChange({ h: Math.max(0.015, Math.min(1 - field.y, v / pageH)) })}
        />
        <NumberField
          label={labels.fontSize}
          value={field.fontSize}
          onChange={(v) => onChange({ fontSize: Math.max(6, Math.min(72, Math.round(v))) })}
        />
      </div>
      <div className="flex items-center justify-between gap-2 pt-1">
        <Button
          variant="ghost"
          size="sm"
          className="text-pen-red hover:bg-pen-red/10 hover:text-pen-red"
          onClick={onDelete}
        >
          <Trash2 aria-hidden /> {labels.removeField}
        </Button>
        <Button variant="ghost" size="sm" onClick={onClose}>
          {labels.done}
        </Button>
      </div>
    </div>
  );
}

interface NumberFieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
}

function NumberField({ label, value, onChange }: NumberFieldProps) {
  return (
    <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">
      {label}
      <Input
        type="number"
        inputMode="numeric"
        value={value}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className="px-2 tabular-nums"
      />
    </label>
  );
}
