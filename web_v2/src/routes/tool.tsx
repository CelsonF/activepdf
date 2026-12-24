import type { PDFDocumentProxy } from "pdfjs-dist";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Upload } from "lucide-react";
import { toast } from "sonner";
import { PdfDropOverlay } from "@/components/pdf-drop-overlay";
import { PdfPickerButton } from "@/components/pdf-picker-button";
import { DocumentList } from "@/components/tool/document-list";
import { EditorHeader, SaveButton } from "@/components/tool/editor-header";
import { EmptyState } from "@/components/tool/empty-state";
import { ExportMenu } from "@/components/tool/export-menu";
import { FieldBox } from "@/components/tool/field-box";
import { FieldList } from "@/components/tool/field-list";
import type { EditorMode } from "@/components/tool/field-types";
import { MobileDock } from "@/components/tool/mobile-dock";
import { ModeToggle } from "@/components/tool/mode-toggle";
import { NotesEditor } from "@/components/tool/notes-editor";
import { PanelSection } from "@/components/tool/panel-section";
import { PdfSkeleton } from "@/components/tool/pdf-skeleton";
import { PropertiesPanel } from "@/components/tool/properties-panel";
import { ShortcutHints } from "@/components/tool/shortcut-hints";
import { ToolPalette } from "@/components/tool/tool-palette";
import { ViewerToolbar } from "@/components/tool/viewer-toolbar";
import { clampScale } from "@/components/tool/zoom";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Toaster } from "@/components/ui/sonner";
import { useDocumentLang } from "@/hooks/use-document-lang";
import { useEditorShortcuts } from "@/hooks/use-editor-shortcuts";
import { usePdfDrop } from "@/hooks/use-pdf-drop";
import { usePdfExport } from "@/hooks/use-pdf-export";
import { BASE_URL, type Locale } from "@/lib/i18n";
import { loadPdfjs } from "@/lib/load-pdfjs";
import { hasNoteText } from "@/lib/pdf-export/notes-html";
import type { Field, FieldType } from "@/lib/pdf-export/types";
import { hasPendingPdf, takePendingPdf } from "@/lib/pending-pdf";
import { ogImageMeta, ogImageUrl } from "@/lib/route-heads";
import { loadStoredLocale, persistLocale } from "@/lib/stored-locale";
import { getDoc, listDocs, putDoc, removeDoc, type SavedDoc } from "@/lib/tool-docs";
import { TOOL_DICTS, detectBrowserLocale } from "@/lib/tool-i18n";
import { clamp01, cn } from "@/lib/utils";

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

function ToolPage() {
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pdfName, setPdfName] = useState<string>("");
  const [numPages, setNumPages] = useState(0);
  const [page, setPage] = useState(1);
  const [scale, setScale] = useState(1);
  const [mode, setMode] = useState<EditorMode>("edit");
  const [pdfLoading, setPdfLoading] = useState(false);
  const [isOpening, setIsOpening] = useState(hasPendingPdf);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [tool, setTool] = useState<FieldType>("text");
  const [fields, setFields] = useState<Field[]>([]);
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [docs, setDocs] = useState<SavedDoc[]>(listDocs);
  const [savedFlash, setSavedFlash] = useState(false);
  // Browser-only route (ssr: false), so the language can be read right away.
  const [locale, setLocale] = useState<Locale>(() => loadStoredLocale() ?? detectBrowserLocale());
  const t = TOOL_DICTS[locale];
  useDocumentLang(locale);

  const changeLocale = (l: Locale) => {
    setLocale(l);
    persistLocale(l);
  };

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const pdfDocRef = useRef<PDFDocumentProxy | null>(null);
  const pageSizeRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });
  const drawingRef = useRef<{
    startX: number;
    startY: number;
    id: string;
  } | null>(null);

  // Fetch pdf.js ahead of time, so the first file opens faster. If this fails,
  // opening the file tries again and shows the error.
  useEffect(() => {
    loadPdfjs().catch(() => undefined);
  }, []);

  const viewportRef = useRef<HTMLDivElement | null>(null);

  // Scale that makes the given page fill the canvas area's width.
  const computeFitScale = async (pageNum: number): Promise<number | null> => {
    const viewport = viewportRef.current;
    const doc = pdfDocRef.current;
    if (!viewport || !doc) return null;
    const pdfPage = await doc.getPage(pageNum);
    const baseWidth: number = pdfPage.getViewport({ scale: 1 }).width;
    const cs = getComputedStyle(viewport);
    const available =
      viewport.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 2;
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
    // Undoing a removal only makes sense in the document it came from.
    toast.dismiss("field-removed");
    // Restore saved metadata if present
    const saved = getDoc(file.name);
    if (saved) {
      setFields(saved.fields.map((f) => ({ ...f, fontSize: f.fontSize ?? 14 })));
      setNotes(saved.notes ?? {});
    } else {
      setFields([]);
      setNotes({});
    }
  };

  // A damaged or locked file leaves the current document as it is.
  const onFile = async (file: File) => {
    try {
      await loadPdf(file);
    } catch {
      toast.error(t.openFailed, { description: t.openFailedHint });
    } finally {
      setIsOpening(false);
    }
  };

  // The panels must be on screen before the page is measured to fit the width.
  const openFile = (file: File) => {
    flushSync(() => {
      setIsOpening(true);
      setIsPanelOpen(false);
    });
    void onFile(file);
  };

  // A PDF chosen on the landing page is already waiting when the editor opens.
  useEffect(() => {
    const file = takePendingPdf();
    if (file) void onFile(file);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once, on arrival
  }, []);

  const { isDragging, handlers: dropHandlers } = usePdfDrop(openFile, () => toast.error(t.notPdf));

  // Saved work has no copy of the PDF, so continuing it starts by asking for the file.
  const resumeInputRef = useRef<HTMLInputElement | null>(null);
  const resumeNameRef = useRef("");
  const resumeDoc = (name: string) => {
    resumeNameRef.current = name;
    resumeInputRef.current?.click();
  };
  const onResumePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    openFile(file);
    const expected = resumeNameRef.current;
    if (file.name !== expected) {
      toast.warning(t.otherFile(expected), { description: t.otherFileHint });
    }
  };

  // Render page
  useEffect(() => {
    const pdfDoc = pdfDocRef.current;
    if (!pdfDoc || !canvasRef.current) return;
    setPdfLoading(true);
    let cancelled = false;
    // pdf.js refuses two render() calls on the same canvas, so a newer render
    // (zoom/page change) must cancel the one still in flight.
    let task: { promise: Promise<unknown>; cancel: () => void } | null = null;
    (async () => {
      const pdfPage = await pdfDoc.getPage(page);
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
          w = Math.max(fd.w, (80 * scale) / pw);
          h = Math.max(fd.h, (18 * scale) / ph);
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
    const removed = fields.find((fd) => fd.id === id);
    if (!removed) return;
    setFields((f) => f.filter((fd) => fd.id !== id));
    if (selectedId === id) setSelectedId(null);
    toast(t.fieldRemoved, {
      id: "field-removed",
      action: { label: t.undo, onClick: () => setFields((f) => [...f, removed]) },
    });
  };

  const deleteDoc = (doc: SavedDoc) => {
    removeDoc(doc.name);
    setDocs(listDocs());
    toast(t.docDeleted, {
      id: "doc-deleted",
      description: doc.name,
      action: {
        label: t.undo,
        onClick: () => {
          // Saved again in the meantime: the newer version stays.
          if (!getDoc(doc.name)) putDoc(doc);
          setDocs(listDocs());
        },
      },
    });
  };

  const changePage = (next: number) => {
    setPage(next);
    setSelectedId(null);
    viewportRef.current?.scrollTo({ top: 0 });
  };

  const pickTool = (type: FieldType) => {
    setTool(type);
    setMode("edit");
  };

  // Save to localStorage
  const saveDoc = () => {
    if (!pdfName) return;
    putDoc({ name: pdfName, fields, notes, updatedAt: Date.now() });
    setDocs(listDocs());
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
    scale,
    labels: t,
  });

  const pageFields = fields.filter((f) => f.page === page);
  const selected = fields.find((f) => f.id === selectedId) ?? null;

  const hasWorkspace = pdfBytes !== null || isOpening;
  const activeTool = mode === "edit" ? tool : null;

  const savedDocs = (
    <DocumentList
      docs={docs}
      currentName={pdfBytes ? pdfName : ""}
      onResume={resumeDoc}
      onDelete={deleteDoc}
      locale={locale}
      labels={t}
    />
  );
  const documentsSection = (
    <PanelSection title={t.documents} aside={docs.length || undefined}>
      <PdfPickerButton variant="outline" onPick={openFile} className="mb-3 w-full">
        <Upload aria-hidden /> {t.changePdf}
      </PdfPickerButton>
      {savedDocs}
    </PanelSection>
  );
  const fieldsSection = selected ? (
    <PanelSection title={t.properties}>
      <PropertiesPanel
        field={selected}
        pageSize={{ w: pageSizeRef.current.w / scale, h: pageSizeRef.current.h / scale }}
        onChange={(patch) => updateField(selected.id, patch)}
        onDelete={() => deleteField(selected.id)}
        onClose={() => setSelectedId(null)}
        labels={t}
      />
    </PanelSection>
  ) : (
    <PanelSection title={t.fieldsOnPage} aside={pageFields.length}>
      <FieldList
        fields={pageFields}
        onSelect={(id) => {
          setSelectedId(id);
          setMode("edit");
        }}
        labels={t}
      />
    </PanelSection>
  );
  const renderNotes = (className?: string) => (
    <NotesEditor
      key={`notes-${page}`}
      value={notes[page] ?? ""}
      onChange={(html) => setNotes((n) => ({ ...n, [page]: html }))}
      labels={t}
      className={className}
    />
  );

  return (
    <div className="flex h-dvh flex-col bg-muted text-ink">
      <Toaster position="bottom-center" mobileOffset={{ bottom: 88 }} />
      <EditorHeader
        locale={locale}
        onLocaleChange={changeLocale}
        fileName={pdfBytes ? pdfName : ""}
        labels={t}
      >
        {hasWorkspace && (
          <>
            <ModeToggle
              mode={mode}
              onChange={setMode}
              labels={t}
              className="hidden lg:inline-flex"
            />
            <SaveButton disabled={!pdfBytes} saved={savedFlash} onSave={saveDoc} labels={t} />
            <ExportMenu
              // Outro PDF recomeça com as opções padrão.
              key={pdfName}
              disabled={!pdfBytes}
              numPages={numPages}
              hasNotes={Object.values(notes).some(hasNoteText)}
              onExportFilled={(options) => void pdfExport.exportFilled(options)}
              onExportTemplate={(options) => void pdfExport.exportTemplate(options)}
              onExportPng={() => void pdfExport.exportPagePng()}
              onExportRange={(start, end, options) =>
                void pdfExport.exportRange(start, end, options)
              }
              labels={t}
            />
          </>
        )}
      </EditorHeader>
      <input
        ref={resumeInputRef}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={onResumePick}
      />

      <div className="relative flex min-h-0 flex-1" {...dropHandlers}>
        {isDragging && <PdfDropOverlay label={t.dropHere} />}

        {hasWorkspace && (
          <aside className="hidden w-64 shrink-0 flex-col overflow-y-auto border-r border-border bg-card lg:flex">
            <PanelSection title={t.tools}>
              <ToolPalette active={activeTool} onSelect={pickTool} labels={t} />
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{t.toolsHint}</p>
            </PanelSection>
            <PanelSection title={t.shortcuts}>
              <ShortcutHints labels={t} />
            </PanelSection>
            {documentsSection}
          </aside>
        )}

        <main className="flex min-w-0 flex-1 flex-col">
          {pdfBytes && (
            <>
              <h1 className="sr-only">{pdfName}</h1>
              <ViewerToolbar
                className="mx-auto shrink-0 py-1.5"
                page={page}
                numPages={numPages}
                scale={scale}
                onPageChange={changePage}
                onScaleChange={setScale}
                onFitWidth={() => void fitToWidth()}
                labels={t}
              />
            </>
          )}
          <div
            ref={viewportRef}
            className={cn("min-h-0 flex-1 overflow-auto", hasWorkspace && "p-3 sm:p-6 lg:pt-3")}
          >
            {!hasWorkspace ? (
              <EmptyState
                onPick={openFile}
                labels={t}
                savedDocs={docs.length > 0 ? savedDocs : undefined}
              />
            ) : !pdfBytes ? (
              <div className="mx-auto aspect-[210/297] w-full max-w-3xl overflow-hidden rounded-md shadow-xl ring-1 ring-ink/10">
                <PdfSkeleton />
              </div>
            ) : (
              <div className="mx-auto w-fit">
                <div className="relative inline-block overflow-hidden rounded-md shadow-xl ring-1 ring-ink/10">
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
                        scale={scale}
                        pageSize={pageSizeRef.current}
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
            )}
          </div>
        </main>

        {hasWorkspace && (
          <aside className="hidden w-80 shrink-0 flex-col overflow-y-auto border-l border-border bg-card lg:flex">
            {fieldsSection}
            <PanelSection title={`${t.notes} ${page}`} className="flex flex-1 flex-col">
              {renderNotes("flex-1")}
            </PanelSection>
          </aside>
        )}
      </div>

      {hasWorkspace && (
        <MobileDock
          disabled={!pdfBytes}
          active={activeTool}
          selected={selected}
          onSelectTool={pickTool}
          onFill={() => setMode("fill")}
          onOpenPanel={() => setIsPanelOpen(true)}
          onLabelChange={(label) => selected && updateField(selected.id, { label })}
          onDeleteField={() => selected && deleteField(selected.id)}
          onDeselect={() => setSelectedId(null)}
          labels={t}
        />
      )}
      <Sheet open={isPanelOpen} onOpenChange={setIsPanelOpen}>
        <SheetContent
          side="bottom"
          closeLabel={t.close}
          className="max-h-[85dvh] overflow-y-auto rounded-t-3xl bg-card p-0 lg:hidden"
        >
          <SheetTitle className="px-5 pt-5">{t.panel}</SheetTitle>
          <SheetDescription className="px-5 pb-1 pt-1">{t.tapHint}</SheetDescription>
          {fieldsSection}
          <PanelSection title={`${t.notes} ${page}`}>{renderNotes()}</PanelSection>
          {documentsSection}
        </SheetContent>
      </Sheet>
    </div>
  );
}
