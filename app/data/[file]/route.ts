import { readFileSync } from "node:fs";
import { join } from "node:path";

/** The dataset files, served straight from data/research so the page and the repo can't drift apart. */
const FILES: Record<string, string> = {
  "listings.csv": "text/csv; charset=utf-8",
  "state-lists.csv": "text/csv; charset=utf-8",
  "stats.json": "application/json; charset=utf-8",
  "method.json": "application/json; charset=utf-8",
  "recheck.json": "application/json; charset=utf-8",
  "recheck2.json": "application/json; charset=utf-8",
  "recheck3.json": "application/json; charset=utf-8",
  "methods-note.pdf": "application/pdf",
  "methods-note.md": "text/markdown; charset=utf-8",
  "CODEBOOK.md": "text/markdown; charset=utf-8",
  "LICENSE-DATA.md": "text/markdown; charset=utf-8",
};
export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(FILES).map((file) => ({ file }));

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const type = Object.hasOwn(FILES, file) ? FILES[file] : undefined;
  if (!type) return new Response("Not found", { status: 404 });
  return new Response(readFileSync(join(process.cwd(), "data/research", file)), {
    headers: { "content-type": type, "content-disposition": `${file.endsWith(".pdf") ? "inline" : "attachment"}; filename="bad-seed-${file}"` },
  });
}
