import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { PdfDropOverlay } from "@/components/pdf-drop-overlay";
import { Skeleton } from "@/components/ui/skeleton";
import { ExportMenu } from "@/components/tool/export-menu";
import { FieldList } from "@/components/tool/field-list";
import { ShortcutHints } from "@/components/tool/shortcut-hints";
import { ViewerToolbar } from "@/components/tool/viewer-toolbar";
import { clampScale } from "@/components/tool/zoom";
import { Toaster } from "@/components/ui/sonner";
import { useEditorShortcuts } from "@/hooks/use-editor-shortcuts";
import { usePdfDrop } from "@/hooks/use-pdf-drop";
import { usePdfExport } from "@/hooks/use-pdf-export";
import { BASE_URL } from "@/lib/i18n";
import { loadPdfjs } from "@/lib/load-pdfjs";
import { hasNoteText } from "@/lib/pdf-export/notes-html";
import type { Field, FieldType } from "@/lib/pdf-export/types";
import { hasPendingPdf, takePendingPdf } from "@/lib/pending-pdf";
import { cn } from "@/lib/utils";
import { ogImageMeta, ogImageUrl } from "@/lib/route-heads";
import {
  TOOL_LOCALES,
  TOOL_LOCALE_LABEL,
  TOOL_DICTS,
  detectBrowserLocale,
  loadStoredLocale,
  persistLocale,
  type ToolLocale,
} from "@/lib/tool-i18n";
import {
  Upload,
  Type,
  CheckSquare,
  Calendar,
  Hash,
  PenLine,
  StickyNote,
  Trash2,
  Check,
  Save,
  Search,
  Highlighter,
  Bold,
  Italic,
  List,
  ChevronDown,
  Globe,
} from "lucide-react";

export const Route = createFileRoute("/tool")({
  head: () => ({
    meta: [
      { title: "Grifo — Editor de PDF" },
      {
        name: "description",
        content:
          "Carregue um PDF, adicione campos de entrada, escreva anotações ao lado e exporte como PDF preenchido ou imagem.",
      },
      { property: "og:title", content: "Editor de PDF — Grifo" },
      {
        property: "og:description",
        content:
          "Editor interativo de PDFs no navegador: adicione campos, anotações e exporte preenchido — sem cadastro.",
      },
      { property: "og:url", content: `${BASE_URL}/tool` },
      ...ogImageMeta(
        ogImageUrl({
          eyebrow: "Grifo · Editor de PDF",
          title: "Editor interativo de PDF no navegador",
          desc: "Adicione campos, escreva anotações e exporte preenchido — sem cadastro.",
        }),
        "Editor de PDF — Grifo",
      ),
    ],
    links: [{ rel: "canonical", href: `${BASE_URL}/tool` }],
  }),
  ssr: false,
  component: ToolPage,
});

type SavedDoc = {
  name: string;
  fields: Field[];
  notes: Record<number, string>; // page -> html
  updatedAt: number;
};

const STORAGE_KEY = "grifo:tool:docs";

function loadStore(): Record<string, SavedDoc> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
  } catch {
    return {};
  }
}

function saveStore(s: Record<string, SavedDoc>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
}

function ToolPage() {
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pdfName, setPdfName] = useState<string>("");
  const [numPages, setNumPages] = useState(0);
  const [page, setPage] = useState(1);
  const [scale, setScale] = useState(1);
  const [mode, setMode] = useState<"edit" | "fill">("edit");
  const [pdfLoading, setPdfLoading] = useState(false);
  const [isArriving, setIsArriving] = useState(hasPendingPdf);
  const [tool, setTool] = useState<FieldType>("text");
  const [fields, setFields] = useState<Field[]>([]);
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [docList, setDocList] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [savedFlash, setSavedFlash] = useState(false);
  // Browser-only route (ssr: false), so the language can be read right away.
  const [locale, setLocale] = useState<ToolLocale>(
    () => loadStoredLocale() ?? detectBrowserLocale(),
  );
  const [showLangMenu, setShowLangMenu] = useState(false);
  const langMenuRef = useRef<HTMLDivElement | null>(null);
  const t = TOOL_DICTS[locale];

  const changeLocale = (l: ToolLocale) => {
    setLocale(l);
    persistLocale(l);
    setShowLangMenu(false);
  };

  // Close language menu on outside click / Escape
  useEffect(() => {
    if (!showLangMenu) return;
    const onDocClick = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setShowLangMenu(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowLangMenu(false);
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [showLangMenu]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const pdfDocRef = useRef<any>(null);
  const pageSizeRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });
  const drawingRef = useRef<{
    startX: number;
    startY: number;
    id: string;
  } | null>(null);

  // Load doc list once
  useEffect(() => {
    setDocList(Object.keys(loadStore()));
  }, []);

  // Fetch pdf.js ahead of time, so the first file opens faster. If this fails,
  // opening the file tries again and shows the error.
  useEffect(() => {
    loadPdfjs().catch(() => undefined);
  }, []);

  const mainRef = useRef<HTMLElement | null>(null);

  // Scale that makes the given page fill the canvas area's width.
  const computeFitScale = async (pageNum: number): Promise<number | null> => {
    const main = mainRef.current;
    const doc = pdfDocRef.current;
    if (!main || !doc) return null;
    const pdfPage = await doc.getPage(pageNum);
    const baseWidth: number = pdfPage.getViewport({ scale: 1 }).width;
    const cs = getComputedStyle(main);
    const available =
      main.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 2;
    if (available <= 0 || baseWidth <= 0) return null;
    return clampScale(Math.floor((available / baseWidth) * 100) / 100);
  };

  const fitToWidth = async () => {
    const fit = await computeFitScale(page);
    if (fit) setScale(fit);
  };

  const loadPdf = async (file: File) => {
    const buf = new Uint8Array(await file.arrayBuffer());
    // Load the document before touching state, so the render effect never
    // runs against the previous PDF (or with numPages = 0).
    const pdfjs = await loadPdfjs();
    const doc = await pdfjs.getDocument({ data: buf.slice(0) }).promise;
    pdfDocRef.current = doc;
    // Open at "fit to width" (capped so wide screens don't get a giant page).
    const fit = await computeFitScale(1);
    // React batches the updates below into a single render.
    if (fit) setScale(Math.min(fit, 1.5));
    setPdfBytes(buf);
    setPdfName(file.name);
    setPage(1);
    setSelectedId(null);
    setNumPages(doc.numPages);
    // Restore saved metadata if present
    const store = loadStore();
    const saved = store[file.name];
    if (saved) {
      setFields(saved.fields.map((f: any) => ({ ...f, fontSize: f.fontSize ?? 14 })));
      setNotes(saved.notes ?? {});
    } else {
      setFields([]);
      setNotes({});
    }
  };

  // Open file. A damaged or locked one leaves the current document as it is.
  const onFile = async (file: File) => {
    try {
      await loadPdf(file);
    } catch {
      toast.error(t.openFailed, { description: t.openFailedHint });
    }
  };

  // A PDF chosen on the landing page is already waiting when the editor opens.
  useEffect(() => {
    const file = takePendingPdf();
    if (file) void onFile(file).finally(() => setIsArriving(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once, on arrival
  }, []);

  const { isDragging, handlers: dropHandlers } = usePdfDrop(
    (file) => void onFile(file),
    () => toast.error(t.notPdf),
  );

  // Render page
  useEffect(() => {
    if (!pdfDocRef.current || !canvasRef.current) return;
    setPdfLoading(true);
    let cancelled = false;
    // pdf.js refuses two render() calls on the same canvas, so a newer render
    // (zoom/page change) must cancel the one still in flight.
    let task: { promise: Promise<unknown>; cancel: () => void } | null = null;
    (async () => {
      const pdfPage = await pdfDocRef.current.getPage(page);
      if (cancelled) return;
      const viewport = pdfPage.getViewport({ scale });
      const canvas = canvasRef.current!;
      const ctx = canvas.getContext("2d")!;
      // Render at device pixel ratio so text stays crisp on retina screens;
      // the CSS size (and pageSizeRef) stays in layout pixels.
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);
      canvas.style.width = `${viewport.width}px`;
      canvas.style.height = `${viewport.height}px`;
      pageSizeRef.current = { w: viewport.width, h: viewport.height };
      const renderTask = pdfPage.render({
        canvasContext: ctx,
        viewport,
        canvas,
        transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined,
      });
      task = renderTask;
      try {
        await renderTask.promise;
      } catch {
        return; // RenderingCancelledException — a newer render took over
      }
      if (!cancelled) setPdfLoading(false);
    })();
    return () => {
      cancelled = true;
      task?.cancel();
    };
  }, [page, scale, pdfBytes, numPages]);

  // Draw new field with drag
  const onOverlayMouseDown = (e: React.MouseEvent) => {
    if (mode !== "edit" || !overlayRef.current) return;
    if ((e.target as HTMLElement).closest("[data-field]")) return;
    const rect = overlayRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const id = crypto.randomUUID();
    drawingRef.current = { startX: x, startY: y, id };
    const defaultLabel: Record<FieldType, string> = {
      text: t.text,
      checkbox: t.checkbox,
      date: t.date,
      number: t.number,
    };
    setFields((f) => [
      ...f,
      {
        id,
        page,
        type: tool,
        x,
        y,
        w: 0.001,
        h: 0.001,
        label: defaultLabel[tool],
        value: "",
        fontSize: tool === "text" ? 11 : 14,
      },
    ]);
    setSelectedId(id);
  };

  const onOverlayMouseMove = (e: React.MouseEvent) => {
    if (!drawingRef.current || !overlayRef.current) return;
    const rect = overlayRef.current.getBoundingClientRect();
    const cx = (e.clientX - rect.left) / rect.width;
    const cy = (e.clientY - rect.top) / rect.height;
    const { startX, startY, id } = drawingRef.current;
    setFields((f) =>
      f.map((fd) =>
        fd.id === id
          ? {
              ...fd,
              x: Math.min(startX, cx),
              y: Math.min(startY, cy),
              w: Math.abs(cx - startX),
              h: Math.abs(cy - startY),
            }
          : fd,
      ),
    );
  };

  const onOverlayMouseUp = () => {
    if (!drawingRef.current) return;
    const id = drawingRef.current.id;
    drawingRef.current = null;
    setFields((f) =>
      f.map((fd) => {
        if (fd.id !== id) return fd;
        const pw = pageSizeRef.current.w || 1;
        const ph = pageSizeRef.current.h || 1;
        let w: number;
        let h: number;
        if (fd.type === "text") {
          w = Math.max(fd.w, 80 / pw);
          h = Math.max(fd.h, 18 / ph);
        } else {
          w = Math.max(fd.w, fd.type === "checkbox" ? 0.02 : 0.08);
          h = Math.max(fd.h, 0.025);
        }
        return { ...fd, w, h };
      }),
    );
  };

  const updateField = (id: string, patch: Partial<Field>) =>
    setFields((f) => f.map((fd) => (fd.id === id ? { ...fd, ...patch } : fd)));

  const deleteField = (id: string) => {
    setFields((f) => f.filter((fd) => fd.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  // Save to localStorage
  const saveDoc = () => {
    if (!pdfName) return;
    const store = loadStore();
    store[pdfName] = {
      name: pdfName,
      fields,
      notes,
      updatedAt: Date.now(),
    };
    saveStore(store);
    setDocList(Object.keys(store));
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1600);
  };

  const nudgeField = (id: string, dxPx: number, dyPx: number) => {
    const pw = pageSizeRef.current.w || 1;
    const ph = pageSizeRef.current.h || 1;
    setFields((f) =>
      f.map((fd) =>
        fd.id === id
          ? {
              ...fd,
              x: clamp01(fd.x + dxPx / pw, 1 - fd.w),
              y: clamp01(fd.y + dyPx / ph, 1 - fd.h),
            }
          : fd,
      ),
    );
  };

  useEditorShortcuts({
    selectionActive: mode === "edit" && selectedId !== null,
    onDelete: () => selectedId && deleteField(selectedId),
    onDeselect: () => setSelectedId(null),
    onNudge: (dx, dy) => selectedId && nudgeField(selectedId, dx, dy),
    onSave: saveDoc,
  });

  const pdfExport = usePdfExport({
    pdfBytes,
    pdfName,
    numPages,
    page,
    fields,
    notes,
    canvasRef,
    pageSizeRef,
    labels: t,
  });

  const pageFields = fields.filter((f) => f.page === page);
  const selected = fields.find((f) => f.id === selectedId) ?? null;

  const filteredDocs = docList.filter((n) => n.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="flex min-h-screen flex-col bg-muted text-ink lg:h-screen">
      <Toaster position="bottom-center" />
      {/* Topbar */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b-2 border-ink/10 bg-card px-3 py-2 sm:px-5 lg:h-16 lg:flex-nowrap lg:py-0">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            to="/"
            aria-label="Grifo — voltar para a página inicial"
            className="flex items-center gap-3 rounded-xl transition-opacity hover:opacity-80"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Highlighter className="h-4.5 w-4.5" />
            </span>
            <span className="relative hidden text-lg font-bold tracking-tight sm:inline">
              <span className="relative z-10 px-1">Grifo</span>
              <span className="absolute inset-x-0 bottom-1 h-2 bg-highlight" aria-hidden />
            </span>
          </Link>
          <span className="ml-2 min-w-0 truncate text-xs text-ink/60 sm:text-sm md:max-w-[280px]">
            {pdfName || t.noPdf}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <div ref={langMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setShowLangMenu((s) => !s)}
              aria-haspopup="menu"
              aria-expanded={showLangMenu}
              aria-label={t.language}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-ink/10 bg-secondary px-2.5 py-1.5 text-xs font-medium text-ink/80 transition hover:bg-ink/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/40 sm:text-sm"
            >
              <Globe className="h-3.5 w-3.5" aria-hidden />
              <span className="hidden uppercase sm:inline">{locale}</span>
              <ChevronDown className="h-3 w-3" aria-hidden />
            </button>
            {showLangMenu && (
              <div
                role="menu"
                aria-label={t.language}
                className="absolute right-0 top-full z-50 mt-1.5 w-40 max-w-[calc(100vw-1.5rem)] rounded-xl border border-border bg-card p-1 shadow-lg"
              >
                {TOOL_LOCALES.map((l) => (
                  <button
                    key={l}
                    role="menuitemradio"
                    aria-checked={l === locale}
                    onClick={() => changeLocale(l)}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium hover:bg-secondary focus-visible:bg-secondary focus-visible:outline-none ${
                      l === locale ? "bg-secondary text-ink" : "text-ink/80"
                    }`}
                  >
                    <span>{TOOL_LOCALE_LABEL[l]}</span>
                    <span className="font-mono text-[10px] uppercase text-ink/50">{l}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="inline-flex rounded-xl border border-ink/10 bg-secondary p-0.5">
            <button
              onClick={() => setMode("edit")}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition sm:px-3 sm:text-sm ${
                mode === "edit"
                  ? "bg-primary text-primary-foreground"
                  : "text-ink/70 hover:bg-ink/5"
              }`}
            >
              <PenLine className="h-3.5 w-3.5" />{" "}
              <span className="hidden sm:inline">{t.editFields}</span>
              <span className="sm:hidden">{t.edit}</span>
            </button>
            <button
              onClick={() => setMode("fill")}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition sm:px-3 sm:text-sm ${
                mode === "fill"
                  ? "bg-primary text-primary-foreground"
                  : "text-ink/70 hover:bg-ink/5"
              }`}
            >
              <CheckSquare className="h-3.5 w-3.5" /> {t.fill}
            </button>
          </div>
          <button
            type="button"
            onClick={saveDoc}
            disabled={!pdfBytes}
            title={`${t.save} (${t.kbdSave})`}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border-2 border-ink bg-surface px-3 py-1 text-xs font-semibold text-ink transition-transform hover:scale-[1.02] disabled:pointer-events-none disabled:opacity-40 sm:text-sm"
          >
            {savedFlash ? (
              <Check className="h-3.5 w-3.5 text-pen-green" aria-hidden />
            ) : (
              <Save className="h-3.5 w-3.5" aria-hidden />
            )}
            <span aria-live="polite" className="sr-only sm:not-sr-only">
              {savedFlash ? t.saved : t.save}
            </span>
          </button>
          <ExportMenu
            // Outro PDF recomeça com as opções padrão.
            key={pdfName}
            disabled={!pdfBytes}
            numPages={numPages}
            hasNotes={Object.values(notes).some(hasNoteText)}
            onExportFilled={(options) => void pdfExport.exportFilled(options)}
            onExportTemplate={(options) => void pdfExport.exportTemplate(options)}
            onExportPng={() => void pdfExport.exportPagePng()}
            onExportRange={(start, end, options) => void pdfExport.exportRange(start, end, options)}
            labels={t}
          />
        </div>
      </header>

      <div
        className="relative flex flex-1 flex-col lg:flex-row lg:overflow-hidden"
        {...dropHandlers}
      >
        {isDragging && <PdfDropOverlay label={t.dropHere} />}
        {/* Left sidebar */}
        <aside className="order-2 flex w-full shrink-0 flex-col border-b border-border bg-card lg:order-1 lg:w-64 lg:overflow-y-auto lg:border-b-0 lg:border-r">
          <div className="border-b border-border p-5">
            <label className="block">
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                PDF
              </span>
              <input
                type="file"
                accept="application/pdf"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onFile(f);
                  e.target.value = "";
                }}
              />
              {pdfBytes ? (
                <div className="mt-3 flex cursor-pointer items-center gap-2 rounded-xl border border-border px-3 py-2 text-xs font-medium text-ink/80 transition-colors hover:border-ink hover:bg-secondary">
                  <Upload className="h-3.5 w-3.5 shrink-0" />
                  {t.changePdf}
                </div>
              ) : (
                <div className="mt-3 flex cursor-pointer items-center justify-center rounded-2xl border-2 border-dashed border-ink/20 bg-accent p-4 text-center transition-colors hover:border-ink">
                  <div className="flex flex-col items-center gap-1.5 text-xs font-medium text-ink/70">
                    <Upload className="h-5 w-5 text-ink" />
                    {t.uploadPdf}
                  </div>
                </div>
              )}
            </label>
          </div>

          <div className="border-b border-border p-5">
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              {t.tools}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {[
                { t: "text" as const, icon: Type, label: t.text },
                { t: "checkbox" as const, icon: CheckSquare, label: t.checkbox },
                { t: "date" as const, icon: Calendar, label: t.date },
                { t: "number" as const, icon: Hash, label: t.number },
              ].map(({ t: ttype, icon: Icon, label }) => (
                <button
                  key={ttype}
                  onClick={() => {
                    setTool(ttype);
                    setMode("edit");
                  }}
                  className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 text-xs font-medium transition ${
                    tool === ttype && mode === "edit"
                      ? "border-ink bg-primary text-primary-foreground"
                      : "border-border text-ink/70 hover:bg-secondary"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              ))}
            </div>
            <p className="mt-3 text-[11px] leading-snug text-ink/50">{t.toolsHint}</p>
            <ShortcutHints labels={t} />
          </div>

          <div className="flex-1 overflow-y-auto p-5">
            <div className="mb-2 flex items-center justify-between">
              <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                {t.documents}
              </div>
              <span className="text-[11px] text-ink/40">{docList.length}</span>
            </div>
            <div className="relative mb-2">
              <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink/40" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.search}
                className="w-full rounded-xl border border-border bg-card py-1.5 pl-7 pr-2 text-xs outline-none focus:border-ink"
              />
            </div>
            <ul className="space-y-1">
              {filteredDocs.map((n) => (
                <li
                  key={n}
                  className={`group flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium ${
                    n === pdfName
                      ? "bg-primary text-primary-foreground"
                      : "text-ink/70 hover:bg-secondary"
                  }`}
                >
                  <button
                    className="flex-1 truncate text-left"
                    onClick={() => {
                      const s = loadStore()[n];
                      if (s) {
                        setPdfName(n);
                        setFields(s.fields);
                        setNotes(s.notes ?? {});
                      }
                    }}
                    title={n}
                  >
                    {n}
                  </button>
                  <button
                    type="button"
                    aria-label={t.deleteDoc(n)}
                    title={t.deleteDoc(n)}
                    className="rounded-md p-1 transition-opacity focus-visible:opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
                    onClick={() => {
                      const store = loadStore();
                      delete store[n];
                      saveStore(store);
                      setDocList(Object.keys(store));
                    }}
                  >
                    <Trash2
                      className={cn(
                        "h-3 w-3",
                        n === pdfName ? "text-primary-foreground" : "text-pen-red",
                      )}
                    />
                  </button>
                </li>
              ))}
              {filteredDocs.length === 0 && <li className="text-[11px] text-ink/40">{t.noDocs}</li>}
            </ul>
          </div>
        </aside>

        {/* PDF Canvas */}
        <main
          ref={mainRef}
          className="order-1 min-h-[60vh] flex-1 overflow-auto bg-muted p-3 sm:p-6 lg:order-2 lg:min-h-0"
        >
          {!pdfBytes && isArriving ? (
            <div className="mx-auto aspect-[210/297] w-full max-w-3xl overflow-hidden rounded-2xl shadow-xl ring-1 ring-ink/10">
              <PdfSkeleton />
            </div>
          ) : !pdfBytes ? (
            <EmptyState onPick={onFile} t={t} />
          ) : (
            <>
              <h1 className="sr-only">{t.srTitle}</h1>
              <ViewerToolbar
                className="sticky top-0 z-20 mx-auto mb-4"
                page={page}
                numPages={numPages}
                scale={scale}
                onPageChange={(p) => {
                  setPage(p);
                  setSelectedId(null);
                }}
                onScaleChange={setScale}
                onFitWidth={() => void fitToWidth()}
                labels={t}
              />
              <div className="mx-auto w-fit">
                <div className="relative inline-block overflow-hidden rounded-2xl shadow-xl ring-1 ring-ink/10">
                  <canvas ref={canvasRef} className="block bg-white" />
                  <div
                    ref={overlayRef}
                    className="absolute inset-0"
                    style={{ cursor: mode === "edit" ? "crosshair" : "default" }}
                    onMouseDown={onOverlayMouseDown}
                    onMouseMove={onOverlayMouseMove}
                    onMouseUp={onOverlayMouseUp}
                    onMouseLeave={onOverlayMouseUp}
                  >
                    {pageFields.map((fd) => (
                      <FieldBox
                        key={fd.id}
                        field={fd}
                        mode={mode}
                        selected={selectedId === fd.id}
                        onSelect={() => setSelectedId(fd.id)}
                        onChange={(patch) => updateField(fd.id, patch)}
                      />
                    ))}
                  </div>
                  {pdfLoading && (
                    <div className="absolute inset-0">
                      <PdfSkeleton />
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </main>

        {/* Right panel: properties + notes */}
        <aside className="order-3 flex w-full shrink-0 flex-col border-t border-border bg-card lg:w-80 lg:overflow-y-auto lg:border-l lg:border-t-0">
          <div className="border-b border-border p-5">
            <div className="mb-3 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              {t.properties}
            </div>
            {selected ? (
              <div className="space-y-2 text-sm">
                <label className="block">
                  <span className="text-xs text-ink/60">{t.label}</span>
                  <input
                    value={selected.label}
                    onChange={(e) => updateField(selected.id, { label: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-border bg-secondary px-2.5 py-1.5 outline-none focus:border-ink"
                  />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <NumberField
                    label={t.width}
                    value={Math.round(selected.w * (pageSizeRef.current.w || 1))}
                    suffix="px"
                    onChange={(v) => {
                      const pw = pageSizeRef.current.w || 1;
                      updateField(selected.id, {
                        w: Math.max(0.02, Math.min(1 - selected.x, v / pw)),
                      });
                    }}
                  />
                  <NumberField
                    label={t.height}
                    value={Math.round(selected.h * (pageSizeRef.current.h || 1))}
                    suffix="px"
                    onChange={(v) => {
                      const ph = pageSizeRef.current.h || 1;
                      updateField(selected.id, {
                        h: Math.max(0.015, Math.min(1 - selected.y, v / ph)),
                      });
                    }}
                  />
                </div>
                <NumberField
                  label={t.fontSize}
                  value={selected.fontSize}
                  suffix="px"
                  onChange={(v) =>
                    updateField(selected.id, { fontSize: Math.max(6, Math.min(72, Math.round(v))) })
                  }
                />
                <div className="text-xs text-ink/60">
                  {t.type}: <span className="font-medium text-ink">{t[selected.type]}</span> ·{" "}
                  {t.page} {selected.page}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => deleteField(selected.id)}
                    className="inline-flex items-center gap-1 rounded-xl border border-pen-red/30 px-2.5 py-1.5 text-xs font-medium text-pen-red hover:bg-pen-red/10"
                  >
                    <Trash2 className="h-3 w-3" /> {t.removeField}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    className="rounded-lg px-2 py-1.5 text-xs text-ink/50 first-letter:uppercase hover:bg-secondary hover:text-ink"
                  >
                    {t.kbdDeselect} <kbd className="font-mono text-[10px]">Esc</kbd>
                  </button>
                </div>
              </div>
            ) : pdfBytes ? (
              <FieldList fields={pageFields} onSelect={setSelectedId} labels={t} />
            ) : (
              <p className="text-xs text-ink/50">{t.selectField}</p>
            )}
          </div>

          <div className="flex flex-1 flex-col overflow-hidden p-5">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                <StickyNote className="h-3.5 w-3.5" /> {t.notes} {page}
              </div>
            </div>
            <NotesEditor
              key={`notes-${page}`}
              value={notes[page] ?? ""}
              onChange={(html) => setNotes((n) => ({ ...n, [page]: html }))}
              t={t}
            />
          </div>
        </aside>
      </div>
    </div>
  );
}

function FieldBox({
  field,
  mode,
  selected,
  onSelect,
  onChange,
}: {
  field: Field;
  mode: "edit" | "fill";
  selected: boolean;
  onSelect: () => void;
  onChange: (patch: Partial<Field>) => void;
}) {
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

  const startDrag = (
    e: React.PointerEvent,
    op: "move" | "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw",
  ) => {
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
      className={`absolute border bg-transparent ${border}`}
      style={style}
      onMouseDown={(e) => e.stopPropagation()}
      onPointerDown={(e) => {
        if (mode === "edit") startDrag(e, "move");
        else onSelect();
      }}
    >
      {field.type === "checkbox" ? (
        <button
          disabled={mode === "edit"}
          onClick={() => onChange({ value: field.value === "true" ? "" : "true" })}
          className="flex h-full w-full items-center justify-center text-xs font-bold text-ink"
        >
          {field.value === "true" ? "✓" : ""}
        </button>
      ) : (
        <div className="relative flex h-full w-full items-center overflow-hidden bg-transparent">
          {!field.value && (
            <span
              className="pointer-events-none absolute inset-y-0 left-0 flex items-center overflow-hidden whitespace-nowrap text-left leading-none text-ink/40"
              style={{ fontSize: field.fontSize }}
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
            style={{ fontSize: field.fontSize, lineHeight: "normal" }}
            className={`relative z-10 h-full w-full m-0 border-0 bg-transparent p-0 text-left align-middle text-ink outline-none ${
              mode === "edit" ? "pointer-events-none select-none" : ""
            }`}
          />
        </div>
      )}
      {mode === "edit" && selected && (
        <>
          {(["nw", "n", "ne", "e", "se", "s", "sw", "w"] as const).map((h) => (
            <span
              key={h}
              onPointerDown={(e) => startDrag(e, h)}
              className="absolute z-10 h-2.5 w-2.5 rounded-sm border border-ink bg-highlight shadow-sm"
              style={handleStyle(h)}
            />
          ))}
        </>
      )}
    </div>
  );
}

function clamp01(v: number, max = 1) {
  return Math.max(0, Math.min(max, v));
}

function NumberField({
  label,
  value,
  suffix,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  suffix?: string;
  step?: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block">
      <span className="text-[10px] uppercase tracking-wide text-ink/50">{label}</span>
      <div className="mt-1 flex items-center rounded-xl border border-border bg-secondary px-2 py-1 focus-within:border-ink">
        <input
          type="number"
          value={value}
          step={step}
          onChange={(e) => onChange(Number(e.target.value) || 0)}
          className="w-full bg-transparent text-sm outline-none"
        />
        {suffix && <span className="text-xs text-ink/40">{suffix}</span>}
      </div>
    </label>
  );
}

function handleStyle(h: "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw"): React.CSSProperties {
  const map: Record<string, React.CSSProperties> = {
    nw: { top: -5, left: -5, cursor: "nwse-resize" },
    n: { top: -5, left: "50%", transform: "translateX(-50%)", cursor: "ns-resize" },
    ne: { top: -5, right: -5, cursor: "nesw-resize" },
    e: { top: "50%", right: -5, transform: "translateY(-50%)", cursor: "ew-resize" },
    se: { bottom: -5, right: -5, cursor: "nwse-resize" },
    s: { bottom: -5, left: "50%", transform: "translateX(-50%)", cursor: "ns-resize" },
    sw: { bottom: -5, left: -5, cursor: "nesw-resize" },
    w: { top: "50%", left: -5, transform: "translateY(-50%)", cursor: "ew-resize" },
  };
  return map[h];
}

function NotesEditor({
  value,
  onChange,
  t,
}: {
  value: string;
  onChange: (html: string) => void;
  t: { bold: string; italic: string; list: string; notesPlaceholder: string };
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (ref.current && ref.current.innerHTML !== value) {
      ref.current.innerHTML = value;
    }
  }, [value]);

  const exec = useCallback(
    (cmd: string) => {
      document.execCommand(cmd);
      if (ref.current) onChange(ref.current.innerHTML);
    },
    [onChange],
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col rounded-md border border-ink/10">
      <div className="flex items-center gap-1 border-b border-ink/10 p-1">
        {(
          [
            { cmd: "bold", icon: Bold, label: t.bold },
            { cmd: "italic", icon: Italic, label: t.italic },
            { cmd: "insertUnorderedList", icon: List, label: t.list },
          ] as const
        ).map(({ cmd, icon: Icon, label }) => (
          <button
            key={cmd}
            type="button"
            // Keep the selection inside the editor while clicking the button.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec(cmd)}
            className="rounded-md p-1.5 text-ink/70 hover:bg-ink/5 hover:text-ink"
            title={label}
            aria-label={label}
          >
            <Icon className="h-3.5 w-3.5" />
          </button>
        ))}
      </div>
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label={t.notesPlaceholder}
        onInput={(e) => onChange((e.target as HTMLDivElement).innerHTML)}
        className="min-h-40 flex-1 overflow-y-auto p-3 text-sm leading-relaxed outline-none empty:before:pointer-events-none empty:before:text-ink/40 empty:before:content-[attr(data-placeholder)] [&_ul]:ml-4 [&_ul]:list-disc"
        data-placeholder={t.notesPlaceholder}
      />
    </div>
  );
}

function PdfSkeleton() {
  return (
    <div className="flex h-full w-full flex-col gap-4 overflow-hidden bg-card p-8">
      <Skeleton className="h-8 w-3/4 rounded-lg" />
      <div className="mt-4 space-y-3">
        <Skeleton className="h-4 w-full rounded-md" />
        <Skeleton className="h-4 w-5/6 rounded-md" />
        <Skeleton className="h-4 w-4/6 rounded-md" />
      </div>
      <div className="mt-6 space-y-3">
        <Skeleton className="h-4 w-full rounded-md" />
        <Skeleton className="h-4 w-5/6 rounded-md" />
        <Skeleton className="h-4 w-3/4 rounded-md" />
        <Skeleton className="h-4 w-2/3 rounded-md" />
      </div>
      <div className="mt-6 flex gap-3">
        <Skeleton className="h-24 w-1/2 rounded-lg" />
        <Skeleton className="h-24 w-1/2 rounded-lg" />
      </div>
      <div className="mt-4 space-y-3">
        <Skeleton className="h-4 w-full rounded-md" />
        <Skeleton className="h-4 w-5/6 rounded-md" />
        <Skeleton className="h-4 w-4/6 rounded-md" />
      </div>
    </div>
  );
}

function EmptyState({
  onPick,
  t,
}: {
  onPick: (f: File) => void;
  t: { emptyTitle: string; emptyDesc: string; selectPdf: string; dropHint: string };
}) {
  return (
    <div className="flex h-full items-center justify-center">
      <div className="flex w-full max-w-lg flex-col items-center rounded-3xl border-2 border-dashed border-ink/15 bg-card/60 px-6 py-12 text-center sm:px-10">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg">
          <Upload className="h-7 w-7" />
        </div>
        <h2 className="font-display text-2xl text-ink sm:text-3xl">{t.emptyTitle}</h2>
        <p className="mt-3 max-w-sm text-sm text-ink/60">{t.emptyDesc}</p>
        <label className="mt-7 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-transform focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 hover:scale-[1.02]">
          <Upload className="h-4 w-4" /> {t.selectPdf}
          <input
            type="file"
            accept="application/pdf"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onPick(f);
            }}
          />
        </label>
        <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
          {t.dropHint}
        </p>
      </div>
    </div>
  );
}
