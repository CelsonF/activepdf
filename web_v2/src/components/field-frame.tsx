import { cn } from "@/lib/utils";

const HANDLES = [
  "-left-1.5 -top-1.5",
  "left-1/2 -top-1.5 -translate-x-1/2",
  "-right-1.5 -top-1.5",
  "-right-1.5 top-1/2 -translate-y-1/2",
  "-bottom-1.5 -right-1.5",
  "-bottom-1.5 left-1/2 -translate-x-1/2",
  "-bottom-1.5 -left-1.5",
  "-left-1.5 top-1/2 -translate-y-1/2",
] as const;

interface Props {
  className?: string;
  children?: React.ReactNode;
}

/** Desenho de um campo selecionado no editor: moldura carmim com as alças. */
export function FieldFrame({ className, children }: Props) {
  return (
    <span className={cn("relative inline-block border-2 border-primary bg-surface", className)}>
      {children}
      {HANDLES.map((position) => (
        <span
          key={position}
          aria-hidden
          className={cn("absolute size-2.5 rounded-sm border border-ink bg-primary", position)}
        />
      ))}
    </span>
  );
}
