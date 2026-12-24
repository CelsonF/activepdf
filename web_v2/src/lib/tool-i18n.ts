import type { Locale } from "@/lib/i18n";

export interface ToolDict {
  editFields: string;
  fill: string;
  save: string;
  saved: string;
  openMenu: string;
  menuLabel: string;
  exportFilled: string;
  exportTemplate: string;
  exportPagePng: string;
  exportRange: string;
  pageStart: string;
  pageEnd: string;
  to: string;
  exportBtn: string;
  includeNotes: string;
  notesTitle: string;
  exportFailed: string;
  exportRetry: string;
  exportProtected: string;
  export: string;
  changePdf: string;
  dropHere: string;
  dropHint: string;
  notPdf: string;
  openFailed: string;
  openFailedHint: string;
  fitWidth: string;
  currentPage: string;
  fieldsOnPage: string;
  noFieldsOnPage: string;
  emptyValue: string;
  shortcuts: string;
  kbdDelete: string;
  kbdDeselect: string;
  kbdNudge: string;
  kbdSave: string;
  tools: string;
  text: string;
  checkbox: string;
  date: string;
  number: string;
  toolsHint: string;
  documents: string;
  search: string;
  noDocs: string;
  deleteDoc: (n: string) => string;
  properties: string;
  label: string;
  width: string;
  height: string;
  fontSize: string;
  type: string;
  page: string;
  removeField: string;
  notes: string;
  notesPlaceholder: string;
  prevPage: string;
  nextPage: string;
  zoomOut: string;
  zoomIn: string;
  emptyTitle: string;
  emptyDesc: string;
  selectPdf: string;
  bold: string;
  italic: string;
  list: string;
  mode: string;
  backHome: string;
  done: string;
  undo: string;
  panel: string;
  close: string;
  tapHint: string;
  fieldRemoved: string;
  fieldCount: (n: number) => string;
  docDeleted: string;
  resumeTitle: string;
  resumeDoc: (n: string) => string;
  otherFile: (n: string) => string;
  otherFileHint: string;
  localOnly: string;
}

const pt: ToolDict = {
  editFields: "Editar campos",
  fill: "Preencher",
  save: "Salvar",
  saved: "Salvo!",
  openMenu: "Abrir menu de exportação",
  menuLabel: "Opções de exportação",
  exportFilled: "Exportar PDF preenchido",
  exportTemplate: "Exportar com campos para preencher",
  exportPagePng: "Exportar página atual (PNG)",
  exportRange: "Exportar algumas páginas",
  pageStart: "Página inicial",
  pageEnd: "Página final",
  to: "até",
  exportBtn: "Exportar",
  includeNotes: "Incluir anotações no PDF",
  notesTitle: "Anotações",
  exportFailed: "Não foi possível exportar",
  exportRetry: "Tente exportar de novo.",
  exportProtected:
    "Este PDF é protegido contra edição. Você ainda pode exportar cada página como PNG.",
  export: "Exportar",
  changePdf: "Trocar PDF",
  dropHere: "Solte o PDF para abrir",
  dropHint: "ou solte o arquivo em qualquer lugar desta tela",
  notPdf: "Este arquivo não é um PDF",
  openFailed: "Não foi possível abrir este PDF",
  openFailedHint: "Ele pode estar danificado ou pedir senha.",
  fitWidth: "Ajustar à largura",
  currentPage: "Página atual",
  fieldsOnPage: "Campos nesta página",
  noFieldsOnPage: "Nenhum campo nesta página ainda.",
  emptyValue: "vazio",
  shortcuts: "Atalhos",
  kbdDelete: "remover campo",
  kbdDeselect: "desmarcar",
  kbdNudge: "mover 1px (⇧ 10px)",
  kbdSave: "salvar",
  tools: "Ferramentas",
  text: "Texto",
  checkbox: "Caixa",
  date: "Data",
  number: "Número",
  toolsHint: "Arraste sobre o PDF para criar. Selecione um campo para mover ou redimensionar.",
  documents: "Documentos",
  search: "Buscar...",
  noDocs: "Nenhum documento salvo.",
  deleteDoc: (n) => `Excluir documento ${n}`,
  properties: "Propriedades",
  label: "Rótulo",
  width: "Largura",
  height: "Altura",
  fontSize: "Fonte",
  type: "Tipo",
  page: "Página",
  removeField: "Remover campo",
  notes: "Notas — pág.",
  notesPlaceholder: "Escreva suas anotações sobre esta página…",
  prevPage: "Página anterior",
  nextPage: "Próxima página",
  zoomOut: "Diminuir zoom",
  zoomIn: "Aumentar zoom",
  emptyTitle: "Abra um PDF para começar.",
  emptyDesc:
    "Desenhe campos sobre a página, escreva anotações e exporte o PDF preenchido ou como imagem.",
  selectPdf: "Escolher PDF",
  bold: "Negrito",
  italic: "Itálico",
  list: "Lista",
  mode: "Modo",
  backHome: "Grifo: voltar para a página inicial",
  done: "Pronto",
  undo: "Desfazer",
  panel: "Painel",
  close: "Fechar",
  tapHint: "Toque no PDF para criar um campo. Arraste o campo para mudar de lugar.",
  fieldRemoved: "Campo removido",
  fieldCount: (n) => (n === 1 ? "1 campo" : `${n} campos`),
  docDeleted: "Documento excluído",
  resumeTitle: "Continuar de onde parou",
  resumeDoc: (n) => `Escolher o arquivo ${n} para continuar`,
  otherFile: (n) => `Este não é o arquivo ${n}`,
  otherFileHint: "Abrimos o que você escolheu. Os campos salvos voltam quando o nome é o mesmo.",
  localOnly: "O arquivo fica no seu navegador. Nada é enviado.",
};

const en: ToolDict = {
  editFields: "Edit fields",
  fill: "Fill",
  save: "Save",
  saved: "Saved!",
  openMenu: "Open export menu",
  menuLabel: "Export options",
  exportFilled: "Export filled PDF",
  exportTemplate: "Export with fillable fields",
  exportPagePng: "Export current page (PNG)",
  exportRange: "Export some pages",
  pageStart: "Start page",
  pageEnd: "End page",
  to: "to",
  exportBtn: "Export",
  includeNotes: "Include notes in the PDF",
  notesTitle: "Notes",
  exportFailed: "Could not export",
  exportRetry: "Please try exporting again.",
  exportProtected: "This PDF is protected against editing. You can still export each page as PNG.",
  export: "Export",
  changePdf: "Change PDF",
  dropHere: "Drop the PDF to open it",
  dropHint: "or drop the file anywhere on this screen",
  notPdf: "This file is not a PDF",
  openFailed: "Could not open this PDF",
  openFailedHint: "It may be damaged or need a password.",
  fitWidth: "Fit to width",
  currentPage: "Current page",
  fieldsOnPage: "Fields on this page",
  noFieldsOnPage: "No fields on this page yet.",
  emptyValue: "empty",
  shortcuts: "Shortcuts",
  kbdDelete: "remove field",
  kbdDeselect: "deselect",
  kbdNudge: "nudge 1px (⇧ 10px)",
  kbdSave: "save",
  tools: "Tools",
  text: "Text",
  checkbox: "Checkbox",
  date: "Date",
  number: "Number",
  toolsHint: "Drag over the PDF to create. Select a field to move or resize.",
  documents: "Documents",
  search: "Search...",
  noDocs: "No saved documents.",
  deleteDoc: (n) => `Delete document ${n}`,
  properties: "Properties",
  label: "Label",
  width: "Width",
  height: "Height",
  fontSize: "Font",
  type: "Type",
  page: "Page",
  removeField: "Remove field",
  notes: "Notes — p.",
  notesPlaceholder: "Write your notes about this page…",
  prevPage: "Previous page",
  nextPage: "Next page",
  zoomOut: "Zoom out",
  zoomIn: "Zoom in",
  emptyTitle: "Open a PDF to get started.",
  emptyDesc: "Draw fields on the page, write notes and export the filled PDF or an image.",
  selectPdf: "Choose PDF",
  bold: "Bold",
  italic: "Italic",
  list: "List",
  mode: "Mode",
  backHome: "Grifo: back to the home page",
  done: "Done",
  undo: "Undo",
  panel: "Panel",
  close: "Close",
  tapHint: "Tap the PDF to create a field. Drag the field to move it.",
  fieldRemoved: "Field removed",
  fieldCount: (n) => (n === 1 ? "1 field" : `${n} fields`),
  docDeleted: "Document deleted",
  resumeTitle: "Pick up where you left off",
  resumeDoc: (n) => `Choose the file ${n} to continue`,
  otherFile: (n) => `This is not the file ${n}`,
  otherFileHint: "We opened the one you chose. Saved fields come back when the name is the same.",
  localOnly: "The file stays in your browser. Nothing is uploaded.",
};

const es: ToolDict = {
  editFields: "Editar campos",
  fill: "Rellenar",
  save: "Guardar",
  saved: "¡Guardado!",
  openMenu: "Abrir menú de exportación",
  menuLabel: "Opciones de exportación",
  exportFilled: "Exportar PDF rellenado",
  exportTemplate: "Exportar con campos rellenables",
  exportPagePng: "Exportar página actual (PNG)",
  exportRange: "Exportar algunas páginas",
  pageStart: "Página inicial",
  pageEnd: "Página final",
  to: "a",
  exportBtn: "Exportar",
  includeNotes: "Incluir notas en el PDF",
  notesTitle: "Notas",
  exportFailed: "No se pudo exportar",
  exportRetry: "Intenta exportar de nuevo.",
  exportProtected:
    "Este PDF está protegido contra edición. Aún puedes exportar cada página como PNG.",
  export: "Exportar",
  changePdf: "Cambiar PDF",
  dropHere: "Suelta el PDF para abrirlo",
  dropHint: "o suelta el archivo en cualquier parte de esta pantalla",
  notPdf: "Este archivo no es un PDF",
  openFailed: "No se pudo abrir este PDF",
  openFailedHint: "Puede estar dañado o pedir contraseña.",
  fitWidth: "Ajustar al ancho",
  currentPage: "Página actual",
  fieldsOnPage: "Campos en esta página",
  noFieldsOnPage: "Aún no hay campos en esta página.",
  emptyValue: "vacío",
  shortcuts: "Atajos",
  kbdDelete: "eliminar campo",
  kbdDeselect: "deseleccionar",
  kbdNudge: "mover 1px (⇧ 10px)",
  kbdSave: "guardar",
  tools: "Herramientas",
  text: "Texto",
  checkbox: "Casilla",
  date: "Fecha",
  number: "Número",
  toolsHint: "Arrastra sobre el PDF para crear. Selecciona un campo para mover o redimensionar.",
  documents: "Documentos",
  search: "Buscar...",
  noDocs: "Ningún documento guardado.",
  deleteDoc: (n) => `Eliminar documento ${n}`,
  properties: "Propiedades",
  label: "Etiqueta",
  width: "Ancho",
  height: "Alto",
  fontSize: "Fuente",
  type: "Tipo",
  page: "Página",
  removeField: "Eliminar campo",
  notes: "Notas — pág.",
  notesPlaceholder: "Escribe tus notas sobre esta página…",
  prevPage: "Página anterior",
  nextPage: "Página siguiente",
  zoomOut: "Alejar",
  zoomIn: "Acercar",
  emptyTitle: "Abre un PDF para empezar.",
  emptyDesc:
    "Dibuja campos sobre la página, escribe notas y exporta el PDF rellenado o una imagen.",
  selectPdf: "Elegir PDF",
  bold: "Negrita",
  italic: "Cursiva",
  list: "Lista",
  mode: "Modo",
  backHome: "Grifo: volver a la página de inicio",
  done: "Listo",
  undo: "Deshacer",
  panel: "Panel",
  close: "Cerrar",
  tapHint: "Toca el PDF para crear un campo. Arrastra el campo para moverlo.",
  fieldRemoved: "Campo eliminado",
  fieldCount: (n) => (n === 1 ? "1 campo" : `${n} campos`),
  docDeleted: "Documento eliminado",
  resumeTitle: "Continuar donde lo dejaste",
  resumeDoc: (n) => `Elegir el archivo ${n} para continuar`,
  otherFile: (n) => `Este no es el archivo ${n}`,
  otherFileHint:
    "Abrimos el que elegiste. Los campos guardados vuelven cuando el nombre es el mismo.",
  localOnly: "El archivo se queda en tu navegador. No se envía nada.",
};

export const TOOL_DICTS: Record<Locale, ToolDict> = { pt, en, es };

export function detectBrowserLocale(): Locale {
  if (typeof navigator === "undefined") return "pt";
  const langs = [navigator.language, ...(navigator.languages ?? [])];
  for (const raw of langs) {
    if (!raw) continue;
    const code = raw.toLowerCase().split("-")[0];
    if (code === "pt" || code === "en" || code === "es") return code;
  }
  return "pt";
}
