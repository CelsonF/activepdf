import { Check, X } from "lucide-react";
import { SectionHeading } from "@/components/landing/section-heading";
import type { Dict } from "@/lib/i18n";

// Em telas estreitas a linha vira duas colunas, com o nome do recurso em cima.
const ROW =
  "grid grid-cols-2 border-b border-border last:border-b-0 sm:grid-cols-[1.4fr_1fr_1fr] sm:items-stretch";
const CELL = "flex items-start gap-2 px-4 py-3.5 sm:items-center sm:px-6 sm:py-4";

/** `role` explícito: com `display: grid` o navegador deixa de anunciar a tabela. */
export function Compare({ t }: { t: Dict }) {
  const { columns, rows } = t.compare;
  return (
    <section className="border-t border-border">
      <div className="page-gutter py-20">
        <SectionHeading eyebrow={t.compare.eyebrow} title={t.compare.heading} sub={t.compare.sub} />
        <table
          role="table"
          data-reveal
          className="mt-10 block overflow-hidden rounded-2xl border border-border bg-card text-left text-sm"
        >
          <thead role="rowgroup" className="block">
            <tr role="row" className={ROW}>
              <td role="cell" className="hidden sm:block" />
              <th role="columnheader" className={`${CELL} bg-primary text-primary-foreground`}>
                {columns.grifo}
              </th>
              <th role="columnheader" className={`${CELL} text-muted-foreground`}>
                {columns.others}
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup" className="block">
            {rows.map((row) => (
              <tr key={row.feature} role="row" className={ROW}>
                <th
                  role="rowheader"
                  scope="row"
                  className="col-span-2 px-4 pt-4 font-medium text-ink sm:col-span-1 sm:px-6 sm:py-4"
                >
                  {row.feature}
                </th>
                <td role="cell" className={`${CELL} font-semibold text-ink sm:bg-accent/60`}>
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-pen-green sm:mt-0" aria-hidden />
                  {row.grifo}
                </td>
                <td role="cell" className={`${CELL} text-muted-foreground`}>
                  <X className="mt-0.5 h-4 w-4 shrink-0 text-pen-red sm:mt-0" aria-hidden />
                  {row.others}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
