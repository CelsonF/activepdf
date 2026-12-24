import { useState } from "react";
import { Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { HTML_LANG, type Locale } from "@/lib/i18n";
import type { SavedDoc } from "@/lib/tool-docs";
import type { ToolDict } from "@/lib/tool-i18n";
import { cn } from "@/lib/utils";

// Com poucos documentos a busca só ocupa espaço.
const SEARCH_FROM = 6;

interface Props {
  docs: readonly SavedDoc[];
  currentName: string;
  /** Pede o arquivo de um documento salvo, para continuar nele. */
  onResume: (name: string) => void;
  onDelete: (doc: SavedDoc) => void;
  locale: Locale;
  labels: Pick<ToolDict, "search" | "noDocs" | "deleteDoc" | "fieldCount" | "resumeDoc">;
}

export function DocumentList(props: Props) {
  const { docs, currentName, onResume, onDelete, locale, labels } = props;
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const found = docs.filter((doc) => doc.name.toLowerCase().includes(query));
  const formatDate = new Intl.DateTimeFormat(HTML_LANG[locale], { day: "numeric", month: "short" });

  return (
    <div className="grid gap-2">
      {docs.length >= SEARCH_FROM && (
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={labels.search}
            aria-label={labels.search}
            className="pl-9"
          />
        </div>
      )}
      {found.length === 0 && <p className="text-xs text-muted-foreground">{labels.noDocs}</p>}
      <ul className="grid gap-1">
        {found.map((doc) => {
          const isCurrent = doc.name === currentName;
          return (
            <li
              key={doc.name}
              className={cn(
                "flex items-center gap-1 rounded-xl pr-1.5 transition-colors",
                isCurrent ? "bg-accent" : "hover:bg-secondary",
              )}
            >
              <button
                type="button"
                disabled={isCurrent}
                aria-current={isCurrent ? "true" : undefined}
                title={isCurrent ? doc.name : labels.resumeDoc(doc.name)}
                onClick={() => onResume(doc.name)}
                className="min-w-0 flex-1 cursor-pointer rounded-xl px-3 py-2 text-left disabled:cursor-default"
              >
                <span className="block truncate text-sm font-medium text-ink">{doc.name}</span>
                <span className="block text-xs text-muted-foreground">
                  {labels.fieldCount(doc.fields.length)}
                  {doc.updatedAt ? ` · ${formatDate.format(doc.updatedAt)}` : ""}
                </span>
              </button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={labels.deleteDoc(doc.name)}
                title={labels.deleteDoc(doc.name)}
                className="text-muted-foreground hover:text-pen-red"
                onClick={() => onDelete(doc)}
              >
                <Trash2 />
              </Button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
