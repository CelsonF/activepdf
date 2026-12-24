import { useEffect, useState } from "react";
import { ChevronDown, Download, FileImage, FileText, SquarePen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { ExportOptions } from "@/hooks/use-pdf-export";
import type { ToolDict } from "@/lib/tool-i18n";

type Labels = Pick<
  ToolDict,
  | "export"
  | "openMenu"
  | "menuLabel"
  | "exportFilled"
  | "exportTemplate"
  | "exportPagePng"
  | "exportRange"
  | "pageStart"
  | "pageEnd"
  | "to"
  | "exportBtn"
  | "includeNotes"
>;

interface Props {
  disabled: boolean;
  numPages: number;
  hasNotes: boolean;
  onExportFilled: (options: ExportOptions) => void;
  onExportTemplate: (options: ExportOptions) => void;
  onExportPng: () => void;
  onExportRange: (start: number, end: number, options: ExportOptions) => void;
  labels: Labels;
}

/** CTA carmim de exportação com as opções em popover (Radix cuida de foco, Esc e clique fora). */
export function ExportMenu(props: Props) {
  const { disabled, numPages, hasNotes, labels } = props;
  const [open, setOpen] = useState(false);
  const [rangeStart, setRangeStart] = useState("1");
  const [rangeEnd, setRangeEnd] = useState("1");
  // Começa desmarcado: anotação é pessoal e não deve ir junto sem a pessoa pedir.
  const [notesChecked, setNotesChecked] = useState(false);
  const options: ExportOptions = { includeNotes: hasNotes && notesChecked };

  useEffect(() => {
    setRangeStart("1");
    setRangeEnd(String(numPages || 1));
  }, [numPages]);

  const run = (action: () => void) => {
    setOpen(false);
    action();
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button disabled={disabled} aria-label={labels.openMenu} className="max-sm:px-2.5">
          <Download aria-hidden />
          <span className="max-sm:sr-only">{labels.export}</span>
          <ChevronDown className="max-sm:hidden" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label={labels.menuLabel}
        className="w-80 max-w-[calc(100vw-1.5rem)] rounded-xl border-border bg-card p-1 shadow-lg"
      >
        <MenuItem
          icon={FileText}
          label={labels.exportFilled}
          onClick={() => run(() => props.onExportFilled(options))}
        />
        <MenuItem
          icon={SquarePen}
          label={labels.exportTemplate}
          onClick={() => run(() => props.onExportTemplate(options))}
        />
        <MenuItem
          icon={FileImage}
          label={labels.exportPagePng}
          onClick={() => run(props.onExportPng)}
        />
        <div className="my-1 h-px bg-border" role="separator" />
        <div className="px-2.5 py-2">
          <p className="mb-2 text-sm font-medium text-ink">{labels.exportRange}</p>
          <div className="flex items-center gap-1.5">
            <RangeInput
              id="range-start"
              label={labels.pageStart}
              value={rangeStart}
              max={numPages}
              onChange={setRangeStart}
            />
            <span className="text-xs text-muted-foreground">{labels.to}</span>
            <RangeInput
              id="range-end"
              label={labels.pageEnd}
              value={rangeEnd}
              max={numPages}
              onChange={setRangeEnd}
            />
            <span className="text-xs text-muted-foreground">/ {numPages}</span>
            <Button
              size="sm"
              onClick={() =>
                run(() =>
                  props.onExportRange(Number(rangeStart) || 1, Number(rangeEnd) || 1, options),
                )
              }
              className="ml-auto"
            >
              {labels.exportBtn}
            </Button>
          </div>
        </div>
        {hasNotes && (
          <>
            <div className="my-1 h-px bg-border" role="separator" />
            <label className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium text-ink hover:bg-secondary">
              <Checkbox
                className="rounded-[4px]"
                checked={notesChecked}
                onCheckedChange={(checked) => setNotesChecked(checked === true)}
              />
              {labels.includeNotes}
            </label>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}

interface MenuItemProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  onClick: () => void;
}

function MenuItem(props: MenuItemProps) {
  const Icon = props.icon;
  return (
    <button
      type="button"
      onClick={props.onClick}
      className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-medium text-ink outline-none hover:bg-secondary focus-visible:bg-secondary"
    >
      <Icon className="h-4 w-4 text-muted-foreground" />
      {props.label}
    </button>
  );
}

interface RangeInputProps {
  id: string;
  label: string;
  value: string;
  max: number;
  onChange: (value: string) => void;
}

function RangeInput(props: RangeInputProps) {
  return (
    <>
      <label className="sr-only" htmlFor={props.id}>
        {props.label}
      </label>
      <input
        id={props.id}
        type="number"
        min={1}
        max={props.max || 1}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        className="w-14 rounded-lg border border-input bg-surface px-2 py-1 text-center text-xs outline-none focus:border-ink"
      />
    </>
  );
}
