import type { FieldType } from "@/lib/pdf-export/types";
import type { ToolDict } from "@/lib/tool-i18n";
import { FIELD_ICONS } from "./field-types";

interface FieldSummary {
  id: string;
  type: FieldType;
  label: string;
  value: string;
}

interface Props {
  fields: readonly FieldSummary[];
  onSelect: (id: string) => void;
  labels: Pick<ToolDict, "noFieldsOnPage" | "emptyValue">;
}

/** Lista dos campos da página atual — aparece no painel quando nenhum campo está selecionado. */
export function FieldList(props: Props) {
  const { fields, onSelect, labels } = props;

  if (fields.length === 0) {
    return <p className="text-xs leading-relaxed text-muted-foreground">{labels.noFieldsOnPage}</p>;
  }

  return (
    <ul className="-mx-3 grid gap-0.5">
      {fields.map((fd) => {
        const Icon = FIELD_ICONS[fd.type];
        const value = fd.type === "checkbox" ? (fd.value === "true" ? "✓" : "") : fd.value;
        return (
          <li key={fd.id}>
            <button
              type="button"
              onClick={() => onSelect(fd.id)}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-secondary"
            >
              <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 truncate font-medium text-ink">{fd.label}</span>
              <span className="max-w-[45%] truncate text-xs text-muted-foreground">
                {value || labels.emptyValue}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
