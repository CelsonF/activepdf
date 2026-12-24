import { useCallback, useEffect, useRef } from "react";
import { Bold, Italic, List } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ToolDict } from "@/lib/tool-i18n";
import { cn } from "@/lib/utils";

interface Props {
  value: string;
  onChange: (html: string) => void;
  labels: Pick<ToolDict, "bold" | "italic" | "list" | "notesPlaceholder">;
  className?: string;
}

/** Anotações da página, com negrito, itálico e lista. */
export function NotesEditor({ value, onChange, labels, className }: Props) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (ref.current && ref.current.innerHTML !== value) {
      ref.current.innerHTML = value;
    }
  }, [value]);

  const exec = useCallback(
    (cmd: string) => {
      document.execCommand(cmd);
      if (ref.current) onChange(ref.current.innerHTML);
    },
    [onChange],
  );

  const commands = [
    { cmd: "bold", icon: Bold, label: labels.bold },
    { cmd: "italic", icon: Italic, label: labels.italic },
    { cmd: "insertUnorderedList", icon: List, label: labels.list },
  ] as const;

  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden rounded-xl border border-input transition-colors focus-within:border-ink",
        className,
      )}
    >
      <div className="flex items-center gap-0.5 border-b border-border p-1">
        {commands.map(({ cmd, icon: Icon, label }) => (
          <Button
            key={cmd}
            variant="ghost"
            size="icon-sm"
            title={label}
            aria-label={label}
            // Keep the selection inside the editor while clicking the button.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec(cmd)}
          >
            <Icon />
          </Button>
        ))}
      </div>
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label={labels.notesPlaceholder}
        onInput={(e) => onChange(e.currentTarget.innerHTML)}
        className="min-h-40 flex-1 overflow-y-auto p-3 text-base leading-relaxed outline-none empty:before:pointer-events-none empty:before:text-muted-foreground empty:before:content-[attr(data-placeholder)] md:text-sm [&_ul]:ml-4 [&_ul]:list-disc"
        data-placeholder={labels.notesPlaceholder}
      />
    </div>
  );
}
