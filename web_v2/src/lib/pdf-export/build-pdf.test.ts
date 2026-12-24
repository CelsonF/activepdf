/// <reference types="node" />
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { deflateSync } from "node:zlib";
import { degrees, PDFDocument, PDFTextField, type PDFPage } from "pdf-lib";
import { getDocument, OPS } from "pdfjs-dist/legacy/build/pdf.mjs";
import { buildFilledPdf, buildTemplatePdf, clampRange, isProtectedPdfError } from "./build-pdf.ts";
import type { Field, TextRasterizer } from "./types.ts";

// ── Apoio ────────────────────────────────────────────────────────────────

/** Rasterizador de mentira: registra o que foi pedido e devolve um PNG 1x1. */
function fakeRasterizer() {
  const drawn: string[] = [];
  const rasterizer: TextRasterizer = {
    measure: (text, { size }) => Array.from(text).length * size * 0.6,
    async rasterize(text, style) {
      drawn.push(text);
      const width = this.measure(text, style);
      return { png: ONE_PIXEL_PNG, width, height: style.size, baseline: style.size * 0.8, left: 0 };
    },
  };
  return { rasterizer, drawn };
}

const ONE_PIXEL_PNG = (() => {
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const crc32 = (data: Buffer) => {
    let crc = ~0;
    for (const byte of data) {
      crc ^= byte;
      for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    return ~crc >>> 0;
  };
  const header = Buffer.from([0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0]);
  return new Uint8Array(
    Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk("IHDR", header),
      chunk("IDAT", deflateSync(Buffer.from([0, 0, 0, 0]))),
      chunk("IEND", Buffer.alloc(0)),
    ]),
  );
})();

async function makePdf(pages = 1, setup: (page: PDFPage) => void = () => {}) {
  const doc = await PDFDocument.create();
  for (let i = 1; i <= pages; i++) {
    const page = doc.addPage([600, 800]);
    page.drawText(`Original ${i}`, { x: 200, y: 400, size: 12 });
    setup(page);
  }
  return doc.save();
}

function field(patch: Partial<Field> = {}): Field {
  return {
    id: "f1",
    page: 1,
    type: "text",
    x: 0.2,
    y: 0.3,
    w: 0.4,
    h: 0.05,
    label: "Texto",
    value: "",
    fontSize: 12,
    ...patch,
  };
}

/** Abre com o pdf.js, a mesma biblioteca que mostra o PDF na tela. */
async function open(bytes: Uint8Array) {
  const pdf = await getDocument({ data: bytes.slice(), verbosity: 0 }).promise;
  const texts: string[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const { items } = await (await pdf.getPage(i)).getTextContent();
    texts.push(items.map((item) => ("str" in item ? item.str : "")).join(" "));
  }
  return { pdf, texts };
}

async function countImages(bytes: Uint8Array, pageNumber = 1) {
  const page = await (await open(bytes)).pdf.getPage(pageNumber);
  const { fnArray } = await page.getOperatorList();
  return fnArray.filter((op) => op === OPS.paintImageXObject).length;
}

function assertInside(point: { u: number; v: number }, { x, y, w, h }: Field) {
  const inside = point.u >= x && point.u <= x + w && point.v >= y && point.v <= y + h;
  assert.ok(inside, `(${point.u.toFixed(3)}, ${point.v.toFixed(3)}) está fora do campo`);
}

const PAGE_SETUPS: Array<[string, (page: PDFPage) => void]> = [
  ["normal", () => {}],
  ["girada 90°", (page) => page.setRotation(degrees(90))],
  ["girada 180°", (page) => page.setRotation(degrees(180))],
  ["girada 270°", (page) => page.setRotation(degrees(270))],
  ["girada -90°", (page) => page.setRotation(degrees(-90))],
  ["recortada", (page) => page.setCropBox(50, 100, 400, 500)],
  ["com origem deslocada", (page) => page.setMediaBox(100, 100, 600, 800)],
  [
    "recortada e girada",
    (page) => {
      page.setCropBox(50, 100, 400, 500);
      page.setRotation(degrees(90));
    },
  ],
];

// ── Testes ───────────────────────────────────────────────────────────────

describe("PDF preenchido", () => {
  test("texto comum fica selecionável, sem virar imagem", async () => {
    const { rasterizer, drawn } = fakeRasterizer();
    const value = "Ação, coração e “aspas” – fim";
    const out = await buildFilledPdf({
      pdfBytes: await makePdf(),
      fields: [field({ value })],
      rasterizer,
    });
    assert.match((await open(out)).texts[0], /Ação, coração e “aspas” – fim/);
    assert.deepEqual(drawn, []);
  });

  test("acento decomposto (texto colado do macOS) também continua texto", async () => {
    const { rasterizer, drawn } = fakeRasterizer();
    const out = await buildFilledPdf({
      pdfBytes: await makePdf(),
      fields: [field({ value: "ação".normalize("NFD") })],
      rasterizer,
    });
    assert.match((await open(out)).texts[0], /ação/);
    assert.deepEqual(drawn, []);
  });

  for (const value of ["√2 ≥ 1", "π", "x → y", "✓", "😀", "Привет", "日本語"]) {
    test(`"${value}" não derruba a exportação e entra como imagem`, async () => {
      const { rasterizer, drawn } = fakeRasterizer();
      const out = await buildFilledPdf({
        pdfBytes: await makePdf(),
        fields: [field({ value })],
        rasterizer,
      });
      assert.ok(drawn.length > 0);
      assert.equal(await countImages(out), drawn.length);
    });
  }

  test("só o trecho com símbolo vira imagem; o resto continua texto", async () => {
    const { rasterizer, drawn } = fakeRasterizer();
    const out = await buildFilledPdf({
      pdfBytes: await makePdf(),
      fields: [field({ value: "A raiz é √2 cm" })],
      rasterizer,
    });
    assert.deepEqual(drawn, ["√2"]);
    const text = (await open(out)).texts[0];
    assert.match(text, /A raiz é/);
    assert.match(text, /cm/);
  });

  test("texto longo sem espaços quebra em linhas dentro da largura", async () => {
    const { rasterizer, drawn } = fakeRasterizer();
    await buildFilledPdf({
      pdfBytes: await makePdf(),
      fields: [field({ value: "日".repeat(60) })],
      rasterizer,
    });
    assert.equal(drawn.join(""), "日".repeat(60));
    for (const line of drawn) assert.ok(rasterizer.measure(line, { size: 12 }) <= 0.4 * 600);
  });

  for (const [name, setup] of PAGE_SETUPS) {
    test(`resposta cai dentro do campo em página ${name}`, async () => {
      const target = field({ value: "ALVO" });
      const out = await buildFilledPdf({
        pdfBytes: await makePdf(1, setup),
        fields: [target],
        rasterizer: fakeRasterizer().rasterizer,
      });
      const page = await (await open(out)).pdf.getPage(1);
      const viewport = page.getViewport({ scale: 1 });
      const { items } = await page.getTextContent();
      const item = items.find((it) => "str" in it && it.str === "ALVO");
      assert.ok(item && "transform" in item);
      const [a, b, , , e, f] = item.transform as number[];
      const [x, y] = viewport.convertToViewportPoint(e, f);
      assertInside({ u: x / viewport.width, v: y / viewport.height }, target);
      // Lido na horizontal, da esquerda para a direita.
      const [x2, y2] = viewport.convertToViewportPoint(e + a, f + b);
      assert.ok(x2 > x && Math.abs(y2 - y) < 0.01, "texto deveria estar na horizontal");
    });
  }

  test("intervalo leva só as páginas pedidas e os campos delas", async () => {
    const out = await buildFilledPdf({
      pdfBytes: await makePdf(4),
      fields: [1, 2, 3, 4].map((page) => field({ page, value: `Resposta ${page}` })),
      rasterizer: fakeRasterizer().rasterizer,
      range: { start: 2, end: 3 },
    });
    const { texts } = await open(out);
    assert.equal(texts.length, 2);
    assert.match(texts[0], /Original 2.*Resposta 2/);
    assert.match(texts[1], /Original 3.*Resposta 3/);
  });

  test("intervalo fora do documento é ajustado", () => {
    assert.deepEqual(clampRange(0, 99, 5), { start: 1, end: 5 });
    assert.deepEqual(clampRange(4, 2, 5), { start: 4, end: 4 });
  });
});

describe("PDF com campos para preencher", () => {
  const template = async (pdfBytes: Uint8Array, fields: Field[]) =>
    buildTemplatePdf({ pdfBytes, fields, rasterizer: fakeRasterizer().rasterizer });
  const names = async (bytes: Uint8Array) =>
    (await PDFDocument.load(bytes))
      .getForm()
      .getFields()
      .map((f) => f.getName());

  test("reexportar um PDF já exportado cria o campo novo, sem perder o antigo", async () => {
    const first = await template(await makePdf(), [field()]);
    const second = await template(first, [field({ y: 0.6 })]);
    assert.deepEqual(await names(second), ["Texto_0", "Texto_0_1"]);
    const form = (await PDFDocument.load(second)).getForm();
    assert.ok(form.getField("Texto_0_1") instanceof PDFTextField);
  });

  test("nome igual ao de um grupo de campos do PDF original também não colide", async () => {
    const doc = await PDFDocument.load(await makePdf());
    doc.getForm().createTextField("Texto_0.nome").addToPage(doc.getPage(0));
    const out = await template(await doc.save(), [field()]);
    assert.deepEqual((await names(out)).sort(), ["Texto_0.nome", "Texto_0_1"]);
  });

  for (const [name, setup] of PAGE_SETUPS) {
    test(`campo fica no lugar em página ${name}`, async () => {
      const target = field();
      const out = await template(await makePdf(1, setup), [target]);
      const page = await (await open(out)).pdf.getPage(1);
      const viewport = page.getViewport({ scale: 1 });
      const [annotation] = (await page.getAnnotations()) as Array<{ rect: number[] }>;
      const [x1, y1, x2, y2] = annotation.rect;
      const a = viewport.convertToViewportPoint(x1, y1);
      const b = viewport.convertToViewportPoint(x2, y2);
      const box = {
        x: Math.min(a[0], b[0]) / viewport.width,
        y: Math.min(a[1], b[1]) / viewport.height,
        w: Math.abs(a[0] - b[0]) / viewport.width,
        h: Math.abs(a[1] - b[1]) / viewport.height,
      };
      // A borda de 0,8 pt soma um pouco ao tamanho.
      for (const key of ["x", "y", "w", "h"] as const) {
        assert.ok(Math.abs(box[key] - target[key]) < 0.004, `${key}: ${box[key]} ≠ ${target[key]}`);
      }
    });
  }
});

describe("anotações", () => {
  const notes = (byPage: Record<number, string>) => ({
    byPage,
    title: "Anotações",
    pageLabel: "Página",
  });
  const byPage = {
    1: "Resumo com <b>negrito</b> e <i>itálico</i>",
    2: "<div><br></div>",
    3: "<ul><li>primeiro</li><li>segundo → fim</li></ul>",
  };

  test("não entram se não forem pedidas", async () => {
    const out = await buildFilledPdf({
      pdfBytes: await makePdf(3),
      fields: [],
      rasterizer: fakeRasterizer().rasterizer,
    });
    assert.equal((await open(out)).texts.length, 3);
  });

  test("entram no fim, por página, pulando as vazias", async () => {
    const { rasterizer, drawn } = fakeRasterizer();
    const out = await buildFilledPdf({
      pdfBytes: await makePdf(3),
      fields: [],
      rasterizer,
      notes: notes(byPage),
    });
    const { texts } = await open(out);
    assert.equal(texts.length, 4);
    const text = texts[3].replace(/\s+/g, " ");
    assert.match(text, /Anotações.*Página 1.*Resumo com negrito e itálico.*Página 3/);
    assert.match(text, /• primeiro.*• segundo.*fim/);
    assert.doesNotMatch(text, /Página 2/);
    assert.deepEqual(drawn, ["→"]);
  });

  test("no intervalo, só as notas daquelas páginas", async () => {
    const options = { pdfBytes: await makePdf(3), fields: [], notes: notes(byPage) };
    const { rasterizer } = fakeRasterizer();
    const last = await open(
      await buildFilledPdf({ ...options, rasterizer, range: { start: 3, end: 3 } }),
    );
    assert.equal(last.texts.length, 2);
    assert.match(last.texts[1], /Página 3/);
    assert.doesNotMatch(last.texts[1], /Página 1/);
    // Página 2 só tem linha em branco: nenhuma página extra.
    const middle = await open(
      await buildFilledPdf({ ...options, rasterizer, range: { start: 2, end: 2 } }),
    );
    assert.equal(middle.texts.length, 1);
  });

  test("nota longa continua em outra página sem perder texto", async () => {
    const items = Array.from({ length: 120 }, (_, i) => `<div>linha ${i + 1}.</div>`).join("");
    const out = await buildFilledPdf({
      pdfBytes: await makePdf(),
      fields: [],
      rasterizer: fakeRasterizer().rasterizer,
      notes: notes({ 1: items }),
    });
    const { texts } = await open(out);
    assert.ok(texts.length > 3);
    const all = texts.join(" ");
    for (let i = 1; i <= 120; i++) assert.ok(all.includes(`linha ${i}.`), `falta a linha ${i}`);
  });

  test("também entram no PDF com campos para preencher", async () => {
    const out = await buildTemplatePdf({
      pdfBytes: await makePdf(),
      fields: [field()],
      rasterizer: fakeRasterizer().rasterizer,
      notes: notes({ 1: "Dica" }),
    });
    assert.match((await open(out)).texts[1], /Dica/);
  });
});

test("reconhece o erro de PDF protegido", () => {
  assert.ok(isProtectedPdfError(new Error("Input document to `PDFDocument.load` is encrypted.")));
  assert.ok(!isProtectedPdfError(new Error("outro erro")));
});
