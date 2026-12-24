import { Highlighter } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  size?: "sm" | "md";
  className?: string;
  /** Para esconder o nome onde só cabe o símbolo. */
  wordmarkClassName?: string;
}

/** Símbolo e nome do Grifo. O link em volta fica com quem usa. */
export function BrandLogo({ size = "md", className, wordmarkClassName }: Props) {
  return (
    <span className={cn("flex items-center gap-3.5", className)}>
      <span
        aria-hidden
        className={cn(
          "flex shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground",
          size === "sm" ? "size-9" : "size-10",
        )}
      >
        <Highlighter className={size === "sm" ? "h-4 w-4" : "h-5 w-5"} />
      </span>
      <span
        className={cn("text-highlight-mark text-lg font-bold tracking-tight", wordmarkClassName)}
      >
        Grifo
      </span>
    </span>
  );
}
