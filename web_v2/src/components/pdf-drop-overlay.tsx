import { Upload } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  label: string;
  className?: string;
}

/** Aviso sobre a área que aceita um PDF solto. O pai precisa ser `relative`, ou use `fixed`. */
export function PdfDropOverlay({ label, className }: Props) {
  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-0 z-40 flex items-center justify-center bg-primary/10 p-6 backdrop-blur-[2px]",
        className,
      )}
    >
      <div className="flex h-full w-full items-center justify-center rounded-3xl border-2 border-dashed border-primary">
        <div className="flex items-center gap-3 rounded-2xl bg-card px-5 py-4 shadow-xl">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Upload className="h-5 w-5" />
          </span>
          <span role="status" className="font-display text-lg text-ink">
            {label}
          </span>
        </div>
      </div>
    </div>
  );
}
