import type { Field } from "@/lib/pdf-export/types";
import { clamp01, cn } from "@/lib/utils";
import type { EditorMode } from "./field-types";

const HANDLES = ["nw", "n", "ne", "e", "se", "s", "sw", "w"] as const;
type Handle = (typeof HANDLES)[number];

const HANDLE_STYLE: Record<Handle, React.CSSProperties> = {
  nw: { top: -5, left: -5, cursor: "nwse-resize" },
  n: { top: -5, left: "50%", transform: "translateX(-50%)", cursor: "ns-resize" },
  ne: { top: -5, right: -5, cursor: "nesw-resize" },
  e: { top: "50%", right: -5, transform: "translateY(-50%)", cursor: "ew-resize" },
  se: { bottom: -5, right: -5, cursor: "nwse-resize" },
  s: { bottom: -5, left: "50%", transform: "translateX(-50%)", cursor: "ns-resize" },
  sw: { bottom: -5, left: -5, cursor: "nesw-resize" },
  w: { top: "50%", left: -5, transform: "translateY(-50%)", cursor: "ew-resize" },
};

/** As alças que cabem sem cobrir o campo: num campo pequeno sobra onde pegar para mover. */
function visibleHandles(width: number, height: number): readonly Handle[] {
  if (width < 32) return ["se"];
  return HANDLES.filter((handle) => {
    if (handle === "n" || handle === "s") return width >= 56;
    if (handle === "e" || handle === "w") return height >= 36;
    return true;
  });
}

interface Props {
  field: Field;
  mode: EditorMode;
  /** Zoom da página: o texto acompanha, para ficar do tamanho que sai no PDF. */
  scale: number;
  /** Tamanho da página na tela, em pixels. */
  pageSize: { w: number; h: number };
  selected: boolean;
  onSelect: () => void;
  onChange: (patch: Partial<Field>) => void;
}

/** Um campo sobre a página: arrasta e redimensiona no modo de editar, recebe a resposta no de preencher. */
export function FieldBox({ field, mode, scale, pageSize, selected, onSelect, onChange }: Props) {
  const style: React.CSSProperties = {
    left: `${field.x * 100}%`,
    top: `${field.y * 100}%`,
    width: `${field.w * 100}%`,
    height: `${field.h * 100}%`,
  };

  const border =
    mode === "edit"
      ? selected
        ? "border-primary ring-2 ring-primary/30"
        : "border-primary/60 hover:border-primary"
      : "border-pen-blue/40";

  const startDrag = (e: React.PointerEvent, op: "move" | Handle) => {
    if (mode !== "edit") return;
    e.stopPropagation();
    e.preventDefault();
    onSelect();
    const parent = (e.currentTarget as HTMLElement).parentElement!.parentElement as HTMLElement; // overlay
    const rect = parent.getBoundingClientRect();
    const start = { mx: e.clientX, my: e.clientY, x: field.x, y: field.y, w: field.w, h: field.h };
    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - start.mx) / rect.width;
      const dy = (ev.clientY - start.my) / rect.height;
      let { x, y, w, h } = start;
      if (op === "move") {
        x = clamp01(start.x + dx, 1 - start.w);
        y = clamp01(start.y + dy, 1 - start.h);
      } else {
        if (op.includes("e")) w = Math.max(0.02, Math.min(1 - start.x, start.w + dx));
        if (op.includes("s")) h = Math.max(0.015, Math.min(1 - start.y, start.h + dy));
        if (op.includes("w")) {
          const nx = clamp01(start.x + dx, 1);
          const nw = start.w + (start.x - nx);
          if (nw > 0.02) {
            x = nx;
            w = nw;
          }
        }
        if (op.includes("n")) {
          const ny = clamp01(start.y + dy, 1);
          const nh = start.h + (start.y - ny);
          if (nh > 0.015) {
            y = ny;
            h = nh;
          }
        }
      }
      onChange({ x, y, w, h });
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  return (
    <div
      data-field
      className={cn(
        "absolute border bg-transparent",
        border,
        // Sem isto, arrastar o campo com o dedo rola a página.
        mode === "edit" && "cursor-move touch-none",
        // Área de toque maior que o desenho do campo.
        mode === "edit" && "pointer-coarse:before:absolute pointer-coarse:before:-inset-3",
      )}
      style={style}
      onMouseDown={(e) => e.stopPropagation()}
      onPointerDown={(e) => {
        if (mode === "edit") startDrag(e, "move");
        else onSelect();
      }}
    >
      {field.type === "checkbox" ? (
        <button
          type="button"
          role="checkbox"
          aria-checked={field.value === "true"}
          aria-label={field.label}
          disabled={mode === "edit"}
          onClick={() => onChange({ value: field.value === "true" ? "" : "true" })}
          className="flex h-full w-full cursor-[inherit] items-center justify-center font-bold leading-none text-ink"
          style={{ fontSize: 14 * scale }}
        >
          {field.value === "true" ? "✓" : ""}
        </button>
      ) : (
        <div className="relative flex h-full w-full items-center overflow-hidden bg-transparent">
          {!field.value && (
            <span
              className="pointer-events-none absolute inset-y-0 left-0 flex items-center overflow-hidden whitespace-nowrap text-left leading-none text-ink/40"
              style={{ fontSize: field.fontSize * scale }}
            >
              {field.label}
            </span>
          )}
          <input
            type={field.type === "number" ? "number" : field.type === "date" ? "date" : "text"}
            value={field.value}
            onChange={(e) => onChange({ value: e.target.value })}
            readOnly={mode === "edit"}
            aria-label={field.label}
            style={{ fontSize: field.fontSize * scale, lineHeight: "normal" }}
            className={cn(
              "relative z-10 m-0 h-full w-full border-0 bg-transparent p-0 text-left align-middle text-ink outline-none",
              mode === "edit" && "pointer-events-none select-none",
            )}
          />
        </div>
      )}
      {mode === "edit" && selected && (
        <>
          {visibleHandles(field.w * pageSize.w, field.h * pageSize.h).map((h) => (
            <span
              key={h}
              onPointerDown={(e) => startDrag(e, h)}
              className="absolute z-10 h-2.5 w-2.5 rounded-sm border border-ink bg-highlight shadow-sm pointer-coarse:before:absolute pointer-coarse:before:-inset-1.5"
              style={HANDLE_STYLE[h]}
            />
          ))}
        </>
      )}
    </div>
  );
}
