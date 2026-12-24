import type { VariantProps } from "class-variance-authority";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Props extends VariantProps<typeof buttonVariants> {
  onPick: (file: File) => void;
  className?: string;
  children: React.ReactNode;
}

/** Botão que abre a escolha de um PDF do aparelho. */
export function PdfPickerButton({ onPick, variant, size, className, children }: Props) {
  return (
    <label
      className={cn(
        buttonVariants({ variant, size }),
        "relative has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
        className,
      )}
    >
      {children}
      <input
        type="file"
        accept="application/pdf"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onPick(file);
          // Permite escolher o mesmo arquivo de novo.
          e.target.value = "";
        }}
      />
    </label>
  );
}
