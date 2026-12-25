// Writes data/research/methods-note.md from the data files and prints it to a two-page PDF.
// usage: PW=<folder with playwright in node_modules> node scripts/research-note.mjs
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { build } from "esbuild";

const dir = "data/research", json = (f) => JSON.parse(readFileSync(join(dir, f), "utf8"));
const { outputFiles } = await build({ entryPoints: ["scripts/research-note-text.ts"], bundle: true, format: "esm", platform: "node", write: false });
const { methodsNote } = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));
const md = methodsNote(json("stats.json"), json("recheck.json"), [json("recheck2.json"), json("recheck3.json")], existsSync(join(dir, "LICENSE-DATA.md")));
writeFileSync(join(dir, "methods-note.md"), md);

const inline = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;")
  .replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*(.+?)\*/g, "<i>$1</i>")
  .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>').replace(/(\w)'(\w)/g, "$1’$2").replace(/"([^"<>]+)"(?![^<]*>)/g, "“$1”");
const cells = (l) => l.slice(1, -1).split("|").map((c) => inline(c.trim()));
const list = (tag, b, mark) => `<${tag}>${b.split("\n").map((l) => `<li>${inline(l.replace(mark, ""))}</li>`).join("")}</${tag}>`;
const body = md.trim().split(/\n\n+/).map((b, i) => {
  if (b.startsWith("# ")) return `<h1>${inline(b.slice(2))}</h1>`;
  if (b.startsWith("## ")) return `<h2>${inline(b.slice(3))}</h2>`;
  if (b.startsWith("| ")) { const [h, , ...r] = b.split("\n").map(cells); return `<table><thead><tr>${h.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${r.map((x) => `<tr>${x.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`; }
  if (/^\d\. /.test(b)) return list("ol", b, /^\d\. /);
  if (b.startsWith("- ")) return list("ul", b, /^- /);
  return `<p${i === 1 ? ' class="by"' : ""}>${inline(b)}</p>`;
}).join("\n");
const font = (f) => `url(data:font/woff2;base64,${readFileSync(join("public/design/fonts", f)).toString("base64")}) format("woff2")`;
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Listed plants for sale online: methods note</title><style>
@font-face { font-family:Display; src:${font("bricolage-latin.woff2")}; font-weight:200 800; font-stretch:75% 100%; }
@font-face { font-family:Text; src:${font("hanken-latin.woff2")}; font-weight:100 900; }
@page { size:Letter; margin:.5in .62in .42in; }
body { margin:0; font:400 9.5pt/1.38 Text; color:#12261b; }
h1 { font:800 24pt/1 Display; font-stretch:80%; letter-spacing:-.02em; margin:0; color:#0C2A1B; }
h2 { font:800 13pt/1.1 Display; font-stretch:85%; margin:8.5pt 0 3pt; color:#1A4C33; break-after:avoid; }
p { margin:0 0 4.2pt; } .by { margin:3pt 0 7pt; color:#2b5a41; }
ul, ol { margin:0 0 4.2pt; padding-left:13pt; } li { margin:0 0 1.8pt; }
a { color:#1A4C33; } code { font:.92em ui-monospace,Menlo,monospace; }
table { border-collapse:collapse; width:100%; margin:2pt 0 6pt; font-size:8.8pt; line-height:1.25; break-inside:avoid; font-variant-numeric:tabular-nums; }
th { text-align:left; font-weight:700; background:#1A4C33; color:#fff; padding:3pt 5pt; vertical-align:bottom; }
td { padding:2.6pt 5pt; vertical-align:top; } tbody tr:nth-child(even) td { background:#edf3ee; }
</style><body>${body}</body></html>`;
const { chromium } = createRequire(join(process.env.PW ?? process.cwd(), "package.json"))("playwright");
const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true, tagged: true });
await browser.close();
// A PDF comment after the end mark says which text was printed, so a test can tell if the PDF is out of date.
writeFileSync(join(dir, "methods-note.pdf"), Buffer.concat([pdf, Buffer.from(`\n%methods-note.md sha256 ${createHash("sha256").update(md).digest("hex")}\n`)]));
console.log(`${(pdf.toString("latin1").match(/\/Type\s*\/Page\b(?!s)/g) ?? []).length} pages, ${pdf.length} bytes, ${md.split(/\s+/).length} words`);
