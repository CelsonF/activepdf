import { cn } from "@/lib/utils";

interface Props {
  title: string;
  /** Texto curto à direita do título, como uma contagem. */
  aside?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

/** Bloco dos painéis laterais do editor. */
export function PanelSection({ title, aside, className, children }: Props) {
  return (
    <section className={cn("border-b border-border p-5 last:border-b-0", className)}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="eyebrow">{title}</h2>
        {aside !== undefined && (
          <span className="font-mono text-[11px] text-muted-foreground">{aside}</span>
        )}
      </div>
      {children}
    </section>
  );
}
