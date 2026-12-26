// Asks Claude about titles and saves each raw answer as it lands, so a stopped run goes on where it was. Private folder only; prints counts and cost only.
// The prompt and the code checks come from lib/ai-reader, the same files the site ships.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { build } from "esbuild";
import { REPO, git } from "../fresh-200/names.mjs";
import { body, readReply } from "../fresh-200/ask-claude.mjs";
import { PRIVATE } from "./pool.mjs";

/** Under the job's $15, so a call that is still running can't pass it. */
const CAP_USD = 12, AT_ONCE = 6, TRIES = 6, TIMEOUT_MS = 120_000;
const COSTS = path.join(PRIVATE, "costs.jsonl");
const PRICES = { "claude-haiku-5-5": [0.1, 0.5], "claude-opus-5-6": [4, 20] }; // dollars for a million tokens in and out, Dec 25 2026
export const readLines = (file) => (fs.existsSync(file) ? fs.readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []);
const save = (file, row) => fs.appendFileSync(file, `${JSON.stringify(row)}\n`, { mode: 0o600 });
export const spent = () => readLines(COSTS).reduce((sum, r) => sum + r.usd, 0);
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/** The shipped reader: its request, its checks, and the plant names it checks against. */
export async function shipped() {
  const outfile = path.join(REPO, ".cache/sealed-ai-reader.mjs");
  await build({
    stdin: { contents: 'export { buildIndex, nameCheckFor } from "./lib/match"; export { pasteNames } from "./lib/ai-reader/lines"; export { askParams } from "./lib/ai-reader/ask"; export { decide } from "./lib/ai-reader/decide"; export { usdaPlant } from "./lib/ai-reader/name-words"; export { readReply } from "./lib/ai-reader/call";', resolveDir: REPO, loader: "ts" },
    bundle: true, platform: "node", format: "esm", outfile, logLevel: "error",
  });
  const code = await import(`${outfile}?${Date.now()}`), read = (f) => JSON.parse(fs.readFileSync(path.join(REPO, "public-data/live", f), "utf8"));
  const bundle = read("bundle.json"), listed = new Set(bundle.entries.map((e) => e.usda_symbol));
  const index = code.buildIndex(bundle.taxa, read("names_other.json")), check = code.nameCheckFor(index);
  return { ...code, index, decide: (reply, title) => code.decide(reply, title, index, listed), pasteNames: (title, taxon) => taxon !== null && code.pasteNames(title, taxon, index, listed, check) };
}

/** The plain question, word for word the one from the fresh 200. Haiku gets it with its own thinking default, like Opus. */
export const plainParams = (model) => (title) => ({ ...body(title), model });
export const plainAnswer = (message) => {
  const text = message.stop_reason === "end_turn" ? message.content.find((c) => c.type === "text")?.text : null;
  try { return text ? readReply(JSON.parse(text).answer) : null; } catch { return null; }
};

export function mustBePushed() {
  if (git(["status", "--porcelain", "--", "scripts/benchmark", "lib", "public-data", "extension/src"])) throw new Error("Commit first");
  if (git(["ls-remote", "origin", "refs/heads/ai-reader"]).split("\t")[0] !== git(["rev-parse", "HEAD"])) throw new Error("Push first");
}

/** Asks for every row that has no saved answer yet. Only a crash, a busy server or a broken schema is tried again. */
export async function askAll(rows, params, file, what) {
  const out = path.join(PRIVATE, file), done = new Set(readLines(out).map((r) => r.id)), left = rows.filter((r) => !done.has(r.id));
  const sdk = new Anthropic({ apiKey: fs.readFileSync(path.join(os.homedir(), ".config/anthropic/api-key"), "utf8").trim(), maxRetries: 0 });
  let stop = null;
  const one = async (row) => {
    const p = params(row.title), [dear, dearOut] = PRICES[p.model], worst = (p.max_tokens * dearOut + 8_000 * dear) / 1e6;
    for (let n = 1; n <= TRIES; n++) {
      if (spent() + AT_ONCE * worst > CAP_USD) throw new Error("at the money cap");
      const start = performance.now();
      try {
        const { content, stop_reason, usage, model } = await sdk.messages.create(p, { timeout: TIMEOUT_MS });
        const seconds = (performance.now() - start) / 1000;
        save(COSTS, { what, id: row.id, model, usd: (usage.input_tokens * dear + usage.output_tokens * dearOut) / 1e6, in: usage.input_tokens, out: usage.output_tokens, seconds });
        if (stop_reason === "schema_enforcement_failed") continue;
        return { id: row.id, message: { content: content.filter((c) => c.type === "text"), stop_reason, usage }, model, seconds };
      } catch (e) {
        const status = e instanceof Anthropic.APIError ? e.status : undefined;
        // The whole call is counted when I can't know what it cost.
        if (status === undefined) save(COSTS, { what, id: row.id, model: p.model, usd: worst, failed: true });
        if (status && status !== 429 && status < 500) throw new Error(`the API said no: ${status}`);
        await wait(1000 * 2 ** n);
      }
    }
    throw new Error("no answer after 6 tries");
  };
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    while (left.length && !stop) try { save(out, await one(left.shift())); } catch (e) { stop ??= e.message; }
  }));
  const byId = new Map(readLines(out).map((r) => [r.id, r]));
  if (stop || rows.some((r) => !byId.has(r.id))) throw new Error(`Stopped: ${stop}. ${byId.size} of ${rows.length} saved. Run it again to finish`);
  return rows.map((r) => byId.get(r.id));
}

const middle = (list, at) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * at))];
export const speed = (saved) => ({ median_seconds: Number(middle(saved.map((s) => s.seconds), 0.5).toFixed(1)), slowest_5_percent_from: Number(middle(saved.map((s) => s.seconds), 0.95).toFixed(1)), over_8_seconds: saved.filter((s) => s.seconds > 8).length });
