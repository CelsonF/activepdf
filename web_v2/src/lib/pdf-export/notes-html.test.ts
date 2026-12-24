/// <reference types="node" />
import assert from "node:assert/strict";
import { test } from "node:test";
import { hasNoteText, parseNotesHtml } from "./notes-html.ts";

const plain = (html: string) =>
  parseNotesHtml(html).map(
    ({ depth, marker, runs }) =>
      `${"  ".repeat(depth)}${marker ? `${marker} ` : ""}${runs.map((r) => r.text).join("")}`,
  );

test("linhas do contentEditable viram blocos, com linha em branco no meio", () => {
  assert.deepEqual(plain("um<div>dois</div><div><br></div><div>três</div>"), [
    "um",
    "dois",
    "",
    "três",
  ]);
  assert.deepEqual(plain("um<br>dois"), ["um", "dois"]);
});

test("negrito e itálico, por tag ou por estilo", () => {
  const [{ runs }] = parseNotesHtml(
    'a <b>b <i>c</i></b> <span style="font-weight: 700">d</span> <b>e<span style="font-weight: normal">f</span></b>',
  );
  const styles = runs
    .filter((r) => r.text.trim())
    .map((r) => [r.text.trim(), !!r.bold, !!r.italic]);
  assert.deepEqual(styles, [
    ["a", false, false],
    ["b", true, false],
    ["c", true, true],
    ["d", true, false],
    ["e", true, false],
    ["f", false, false],
  ]);
});

test("listas simples, numeradas e aninhadas", () => {
  assert.deepEqual(plain("<ul><li>a</li><ul><li>b</li></ul></ul><ol><li>c</li><li>d</li></ol>"), [
    "  • a",
    "    • b",
    "  1. c",
    "  2. d",
  ]);
});

test("entidades viram texto e conteúdo colado perigoso não aparece", () => {
  assert.deepEqual(plain("1 &lt; 2 &amp;&nbsp;3"), ["1 < 2 & 3"]);
  assert.deepEqual(plain('ok<style>p{color:red}</style><img alt="a > b"><!-- x -->'), ["ok"]);
});

test("sabe quando não há anotação de verdade", () => {
  for (const html of [undefined, "", "<br>", "<div><br></div>", "&nbsp; "]) {
    assert.equal(hasNoteText(html), false, String(html));
  }
  assert.equal(hasNoteText("<div>oi</div>"), true);
});
