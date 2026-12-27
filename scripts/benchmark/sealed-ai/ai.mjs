// Asks Claude about titles and saves each raw answer as it lands, so a stopped run goes on where it was. Private folder only; prints counts and cost only.
// The prompt and the code checks come from lib/ai-reader, the same files the site ships.
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { build } from "esbuild";
import { REPO, git, sha256 } from "../fresh-200/names.mjs";
import { body, readReply } from "../fresh-200/ask-claude.mjs";
import { PRIVATE } from "./pool.mjs";

/** Under the job's $15. The worst price of every call is written down before it starts, so running calls count too. */
const CAP_USD = 12, AT_ONCE = 6, TRIES = 6, TIMEOUT_MS = 120_000;
const COSTS = "costs.jsonl";
const PRICES = { "claude-haiku-5-5": [0.1, 0.5], "claude-sonnet-5-6": [2, 10], "claude-opus-5-6": [4, 20] }; // dollars for a million tokens in and out, Dec 25 2026
/** Written to the cache costs 1.25 times the input price. Read back costs a tenth on Haiku and a twentieth on the other two. */
const inTokens = (u, model) => u.input_tokens + 1.25 * (u.cache_creation_input_tokens ?? 0) + (model.includes("haiku") ? 0.1 : 0.05) * (u.cache_read_input_tokens ?? 0);
/** A line cut off by a crash is skipped: its answer is asked for again, and its cost stays at the worst price written before the call. */
export const readLines = (file) => (fs.existsSync(file) ? fs.readFileSync(file, "utf8").split("\n").flatMap((l) => { try { return l ? [JSON.parse(l)] : []; } catch { return []; } }) : []);
/** Starts on a line of its own, even after a line that was cut off. */
const save = (file, row) => fs.appendFileSync(file, `${fs.existsSync(file) && !fs.readFileSync(file, "utf8").endsWith("\n") ? "\n" : ""}${JSON.stringify(row)}\n`, { mode: 0o600 });
/** What each call cost. A call with no price yet counts at its worst price. */
const costs = (dir = PRIVATE) => new Map(readLines(path.join(dir, COSTS)).map((r) => [r.call, r.usd]));
export const spent = (dir) => [...costs(dir).values()].reduce((sum, usd) => sum + usd, 0);
export const calls = (dir) => costs(dir).size;
/** The first answer saved for each title. A later one never replaces it. */
const answersIn = (file) => new Map(readLines(file).reverse().map((r) => [r.id, r]));
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/** The shipped reader: its request, its checks, and the plant names it checks against. */
export async function shipped() {
  const outfile = path.join(REPO, ".cache/sealed-ai-reader.mjs");
  await build({
    stdin: { contents: 'export { buildIndex, nameCheckFor } from "./lib/match"; export { listItems } from "./lib/clean"; export { pasteNames } from "./lib/ai-reader/lines"; export { askParams } from "./lib/ai-reader/ask"; export { decide } from "./lib/ai-reader/decide"; export { usdaPlant } from "./lib/ai-reader/name-words"; export { CALL_MS, readReply } from "./lib/ai-reader/call";', resolveDir: REPO, loader: "ts" },
    bundle: true, platform: "node", format: "esm", outfile, logLevel: "error",
  });
  const code = await import(`${outfile}?${Date.now()}`), read = (f) => JSON.parse(fs.readFileSync(path.join(REPO, "public-data/live", f), "utf8"));
  const bundle = read("bundle.json"), listed = new Set(bundle.entries.map((e) => e.usda_symbol));
  const index = code.buildIndex(bundle.taxa, read("names_other.json")), check = code.nameCheckFor(index);
  return { ...code, index, decide: (reply, title) => code.decide(reply, title, index, listed), pasteNames: (title, taxon) => taxon !== null && code.pasteNames(title, taxon, index, listed, check) };
}

/** The rule reader first, the AI only where it had no answer. On today's paste box the AI only counts when it fills every part of the line that was left (`pasteNames`). */
export function behindRules(app, titles, saved) {
  const read = saved.map((s, i) => app.decide(app.readReply(s.message), titles[i]));
  const fromAi = (i, surface) => {
    const { taxon } = read[i];
    return taxon && (surface !== "paste" || app.pasteNames(titles[i], taxon)) ? taxon.accepted_name : null;
  };
  return (rules, surface) => rules.map((a, i) => a ?? fromAi(i, surface));
}

/** The plain question, word for word the one from the fresh 200. Haiku gets it with its own thinking default, like Opus. */
export const plainParams = (model) => (title) => ({ ...body(title), model });
export const plainAnswer = (message) => {
  const text = message.stop_reason === "end_turn" ? message.content.find((c) => c.type === "text")?.text : null;
  try { return text ? readReply(JSON.parse(text).answer) : null; } catch { return null; }
};

export function mustBePushed() {
  if (git(["status", "--porcelain", "--", "scripts/benchmark", "lib", "public-data", "extension/src"])) throw new Error("Commit first");
  if (git(["ls-remote", "origin", "refs/heads/reader-2"]).split("\t")[0] !== git(["rev-parse", "HEAD"])) throw new Error("Push first");
}

/** One run at a time, so two can't answer the same title or pass the cap together. A killed run leaves the file behind: look that nothing is running, then move it away. */
async function alone(dir, run) {
  const lock = path.join(dir, "RUNNING.lock");
  try { fs.writeFileSync(lock, JSON.stringify({ pid: process.pid, at: new Date().toISOString() }), { flag: "wx", mode: 0o600 }); }
  catch (e) { throw e.code === "EEXIST" ? new Error("Another run is going, or one was killed. If nothing is running, move RUNNING.lock away") : e; }
  try { return await run(); } finally { fs.unlinkSync(lock); }
}
const client = () => new Anthropic({ apiKey: fs.readFileSync(path.join(os.homedir(), ".config/anthropic/api-key"), "utf8").trim(), maxRetries: 0 });

/** Asks for every row that has no saved answer yet. Only a crash, a busy server or a broken schema is tried again. `dir` and `makeClient` are for the tests. */
export const askAll = (rows, params, file, what, { dir = PRIVATE, makeClient = client } = {}) => alone(dir, () => askRows(rows, params, file, what, dir, makeClient));
async function askRows(rows, params, file, what, dir, makeClient) {
  const out = path.join(dir, file), COST = path.join(dir, COSTS), done = answersIn(out), left = rows.filter((r) => !done.has(r.id));
  const askedWith = (row) => sha256(JSON.stringify(params(row.title)));
  if (rows.some((r) => done.has(r.id) && done.get(r.id).asked !== askedWith(r))) throw new Error("The question changed after these answers were saved. Use a new round");
  const sdk = makeClient();
  let stop = null;
  const one = async (row) => {
    const p = params(row.title), [dear, dearOut] = PRICES[p.model], worst = (p.max_tokens * dearOut + 10_000 * dear) / 1e6;
    let late = 0; // seconds spent on tries that ran out of time: the site would have stopped waiting, so they count as part of this answer
    for (let n = 1; n <= TRIES; n++) {
      if (spent(dir) + worst > CAP_USD) throw new Error("at the money cap");
      const start = performance.now(), call = randomUUID(), note = { call, what, id: row.id, model: p.model };
      save(COST, { ...note, usd: worst, worst: true }); // stays the price if the run dies, or if I can't know what the call cost
      try {
        const { content, stop_reason, usage, model } = await sdk.messages.create(p, { timeout: TIMEOUT_MS });
        const seconds = late + (performance.now() - start) / 1000;
        save(COST, { ...note, model, usd: (inTokens(usage, p.model) * dear + usage.output_tokens * dearOut) / 1e6, in: usage.input_tokens, out: usage.output_tokens, cached: usage.cache_read_input_tokens ?? 0, seconds });
        if (stop_reason === "schema_enforcement_failed" && n < TRIES) continue; // after the last try it is saved as it is, which counts as no answer
        return { id: row.id, asked: askedWith(row), message: { content: content.filter((c) => c.type === "text"), stop_reason, usage }, model, seconds };
      } catch (e) {
        if (e instanceof Anthropic.APIConnectionTimeoutError) late += (performance.now() - start) / 1000;
        const status = e instanceof Anthropic.APIError ? e.status : undefined;
        if (status !== undefined) save(COST, { ...note, usd: 0, status }); // an error answer isn't billed
        if (status && status !== 429 && status < 500) throw new Error(`the API said no: ${status}`);
        await wait(1000 * 2 ** n);
      }
    }
    throw new Error("no answer after 6 tries");
  };
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    while (left.length && !stop) try { save(out, await one(left.shift())); } catch (e) { stop ??= e.message; }
  }));
  const byId = answersIn(out);
  if (stop || rows.some((r) => !byId.has(r.id))) throw new Error(`Stopped: ${stop}. ${byId.size} of ${rows.length} saved. Run it again to finish`);
  return rows.map((r) => byId.get(r.id));
}

const middle = (list, at) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * at))];
export const speed = (saved) => ({ median_seconds: Number(middle(saved.map((s) => s.seconds), 0.5).toFixed(1)), slowest_5_percent_from: Number(middle(saved.map((s) => s.seconds), 0.95).toFixed(1)), over_8_seconds: saved.filter((s) => s.seconds > 8).length });
