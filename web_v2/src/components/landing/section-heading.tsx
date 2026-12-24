import { cn } from "@/lib/utils";

interface Props {
  eyebrow: string;
  title: string;
  sub?: string;
  className?: string;
}

export function SectionHeading({ eyebrow, title, sub, className }: Props) {
  return (
    <div data-reveal className={cn("max-w-3xl", className)}>
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="font-display mt-3 text-balance text-4xl text-ink md:text-5xl">{title}</h2>
      {sub && <p className="mt-5 text-lg text-muted-foreground">{sub}</p>}
    </div>
  );
}
