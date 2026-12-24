import type { ToolDict } from "@/lib/tool-i18n";

interface Props {
  labels: Pick<ToolDict, "kbdDelete" | "kbdDeselect" | "kbdNudge" | "kbdSave">;
}

function isMac(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
}

/** Legenda compacta dos atalhos do editor. */
export function ShortcutHints(props: Props) {
  const { labels } = props;
  const rows: ReadonlyArray<{ keys: string; label: string }> = [
    { keys: "Del", label: labels.kbdDelete },
    { keys: "Esc", label: labels.kbdDeselect },
    { keys: "← ↑ → ↓", label: labels.kbdNudge },
    { keys: isMac() ? "⌘ S" : "Ctrl S", label: labels.kbdSave },
  ];

  return (
    <dl className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 text-xs text-muted-foreground">
      {rows.map((row) => (
        <div key={row.keys} className="contents">
          <dt>
            <kbd className="rounded-md border border-border bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-ink">
              {row.keys}
            </kbd>
          </dt>
          <dd>{row.label}</dd>
        </div>
      ))}
    </dl>
  );
}
