import type { TextRun } from "./types.ts";

export type NoteBlock = { depth: number; marker?: string; runs: TextRun[] };

const BLOCK_TAGS = new Set(
  "address article aside blockquote dd div dl dt figure footer h1 h2 h3 h4 h5 h6 header hr li main nav ol p pre section table tr ul".split(
    " ",
  ),
);
const VOID_TAGS = new Set(
  "br hr img input wbr col meta link area base embed source track".split(" "),
);
const HIDDEN_TAGS = "style|script|title|template|noscript|svg";
const TOKEN = /<!--[\s\S]*?-->|<(\/?)([a-z][^\s/>]*)((?:"[^"]*"|[^">])*)>|[^<]+|</gi;

/**
 * Converte o HTML do editor de anotações em blocos de texto com negrito, itálico
 * e listas. A entrada vem sempre de `innerHTML`, ou seja, já normalizada pelo
 * navegador; o resto da formatação (cor, tabela, imagem colada) é ignorado.
 */
export function parseNotesHtml(html: string): NoteBlock[] {
  const source = html.replace(new RegExp(`<(${HIDDEN_TAGS})\\b[^>]*>[\\s\\S]*?</\\1>`, "gi"), "");
  const blocks: NoteBlock[] = [];
  const open: Array<{ tag: string; bold: boolean; italic: boolean }> = [];
  const lists: Array<{ ordered: boolean; count: number }> = [];
  let runs: TextRun[] = [];
  let marker: string | undefined;

  const flush = (keepEmpty = false) => {
    const hasText = runs.some((run) => run.text.trim());
    if (hasText || keepEmpty) {
      blocks.push({ depth: lists.length, marker, runs: hasText ? runs : [] });
      marker = undefined;
    }
    runs = [];
  };

  for (const [token, slash, name, attributes] of source.matchAll(TOKEN)) {
    const current = open[open.length - 1] ?? { bold: false, italic: false };
    if (!name) {
      if (token.startsWith("<!--")) continue;
      const text = decodeEntities(token.replace(/\s+/g, " "));
      runs.push({ text, bold: current.bold, italic: current.italic });
      continue;
    }
    const tag = name.toLowerCase();
    if (tag === "br") {
      flush(true);
      continue;
    }
    if (tag === "td" || tag === "th") runs.push({ text: " " });
    if (BLOCK_TAGS.has(tag)) flush();

    if (slash) {
      const index = open.map((entry) => entry.tag).lastIndexOf(tag);
      if (index >= 0) open.length = index;
      if (tag === "ul" || tag === "ol") lists.pop();
      if (tag === "li") marker = undefined;
      continue;
    }
    if (tag === "ul" || tag === "ol") lists.push({ ordered: tag === "ol", count: 0 });
    if (tag === "li") marker = nextMarker(lists[lists.length - 1]);
    if (!VOID_TAGS.has(tag)) open.push({ tag, ...styleOf(tag, attributes, current) });
  }
  flush();

  while (blocks.length && !blocks[0].runs.length) blocks.shift();
  while (blocks.length && !blocks[blocks.length - 1].runs.length) blocks.pop();
  return blocks;
}

export function hasNoteText(html: string | undefined): boolean {
  return !!html && parseNotesHtml(html).length > 0;
}

function nextMarker(list: { ordered: boolean; count: number } | undefined): string {
  if (!list?.ordered) return "•";
  list.count += 1;
  return `${list.count}.`;
}

function styleOf(tag: string, attributes: string, inherited: { bold: boolean; italic: boolean }) {
  const weight = /font-weight:\s*(\w+)/i.exec(attributes)?.[1];
  const slant = /font-style:\s*(\w+)/i.exec(attributes)?.[1];
  return {
    bold: weight
      ? /^bold/.test(weight) || Number(weight) >= 600
      : inherited.bold || /^(b|strong|th|h[1-6])$/.test(tag),
    italic: slant ? slant !== "normal" : inherited.italic || /^(i|em)$/.test(tag),
  };
}

function decodeEntities(text: string): string {
  const named: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', nbsp: " " };
  return text.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (match, decimal, hex, name) => {
    if (name) return named[name.toLowerCase()] ?? match;
    return String.fromCodePoint(decimal ? Number(decimal) : parseInt(hex, 16));
  });
}
