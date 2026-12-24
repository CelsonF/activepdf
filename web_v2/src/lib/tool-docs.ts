import type { Field } from "@/lib/pdf-export/types";

/** Trabalho salvo neste navegador. O arquivo PDF em si não é guardado. */
export type SavedDoc = {
  name: string;
  fields: Field[];
  notes: Record<number, string>; // page -> html
  updatedAt: number;
};

const STORAGE_KEY = "grifo:tool:docs";

function loadStore(): Record<string, SavedDoc> {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
  } catch {
    return {};
  }
}

function saveStore(store: Record<string, SavedDoc>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

/** Do mais recente para o mais antigo. */
export function listDocs(): SavedDoc[] {
  return Object.values(loadStore()).sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
}

export function getDoc(name: string): SavedDoc | undefined {
  return loadStore()[name];
}

export function putDoc(doc: SavedDoc) {
  saveStore({ ...loadStore(), [doc.name]: doc });
}

export function removeDoc(name: string) {
  const { [name]: _removed, ...rest } = loadStore();
  saveStore(rest);
}
