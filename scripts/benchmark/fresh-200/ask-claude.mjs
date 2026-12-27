// Plain Claude: one request per title, the title only, one question. This file was committed before the first request.
//   node scripts/benchmark/fresh-200/ask-claude.mjs --dev   tries the format on the first 5 titles of dev.csv
//   node scripts/benchmark/fresh-200/ask-claude.mjs         the sealed titles, once. Run again after a stop and it asks only for what is missing.
// Answers go to the private folder as they land. It prints counts and cost only. It uses fetch so the app gets no new package.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { HERE, git, sha256 } from "./names.mjs";
import { PRIVATE, parseCsv } from "./pool.mjs";

export const MODEL = "claude-opus-5-6", EFFORT = "medium", MAX_TOKENS = 4000;
export const PROMPT = "Which plant is this shop title selling? Give the scientific name, or say can't tell if you are not sure.";
const SCHEMA = { type: "object", properties: { answer: { type: "string", description: "The scientific name, or: can't tell" } }, required: ["answer"], additionalProperties: false };
const USD_PER_INPUT_TOKEN = 4 / 1e6, USD_PER_OUTPUT_TOKEN = 20 / 1e6;
const CAP_USD = 4, WORST_CALL_USD = MAX_TOKENS * USD_PER_OUTPUT_TOKEN + 0.01, AT_ONCE = 4, TRIES = 6, TIMEOUT_MS = 120_000, DEV_TITLES = 5;
const COSTS = path.join(PRIVATE, "plain-claude-costs.jsonl");

/** null means "Can't tell". */
export const readReply = (answer) => (/^\W*(?:i\s+)?(?:can\W{0,2}t|cannot|can not|unable to) tell\b/i.test(answer) || !answer.trim() ? null : answer.trim());
export const body = (title) => ({
  model: MODEL, max_tokens: MAX_TOKENS, output_config: { effort: EFFORT, format: { type: "json_schema", schema: SCHEMA } },
  messages: [{ role: "user", content: `${PROMPT}\n\nTitle: ${title}` }],
});
export const readLines = (file) => (fs.existsSync(file) ? fs.readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []);
const save = (file, row) => fs.appendFileSync(file, JSON.stringify(row) + "\n", { mode: 0o600 });
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const spent = () => readLines(COSTS).reduce((sum, r) => sum + r.usd, 0);

async function ask(row, key) {
  let why = "";
  for (let n = 1; n <= TRIES; n++) {
    const start = performance.now();
    let res, reply;
    try {
      res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST", headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
        body: JSON.stringify(body(row.title)), signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      reply = await res.json();
    } catch (e) { why = e.name; await wait(1000 * 2 ** n); continue; }
    if (!res.ok) {
      why = `${res.status} ${reply.error?.type}: ${reply.error?.message}`;
      if (res.status !== 429 && res.status < 500) break;
      await wait(1000 * 2 ** n);
      continue;
    }
    const seconds = (performance.now() - start) / 1000, { input_tokens, output_tokens } = reply.usage;
    const usd = input_tokens * USD_PER_INPUT_TOKEN + output_tokens * USD_PER_OUTPUT_TOKEN;
    save(COSTS, { id: row.id, model: reply.model, input_tokens, output_tokens, usd, seconds, stop: reply.stop_reason });
    if (reply.stop_reason === "schema_enforcement_failed") { why = reply.stop_reason; continue; }
    // A refusal or a cut-off reply gives no name, so it counts as "Can't tell".
    const text = reply.stop_reason === "end_turn" ? JSON.parse(reply.content.find((c) => c.type === "text").text).answer : "";
    return { id: row.id, text, answer: readReply(text), stop: reply.stop_reason, model: reply.model, seconds, usd };
  }
  throw new Error(`No answer: ${why}`);
}

async function main() {
  const dev = process.argv.includes("--dev"), out = path.join(PRIVATE, dev ? "plain-claude-dev.jsonl" : "plain-claude.jsonl");
  if (git(["status", "--porcelain", "--", HERE])) throw new Error("Commit the prompt before the first request");
  if (git(["ls-remote", "origin", "refs/heads/fresh-200"]).split("\t")[0] !== git(["rev-parse", "HEAD"])) throw new Error("Push the prompt before the first request");
  const set = fs.readFileSync(path.join(PRIVATE, "set.json"));
  if (sha256(set) !== JSON.parse(fs.readFileSync(path.join(HERE, "manifest.json"), "utf8")).private_files_sha256["set.json"]) throw new Error("The sealed titles changed");
  const rows = dev ? parseCsv(fs.readFileSync(path.join(HERE, "../dev.csv"), "utf8")).slice(0, DEV_TITLES).map((r, i) => ({ id: `dev${i + 1}`, title: r.input })) : JSON.parse(set);
  const done = new Set(readLines(out).map((r) => r.id)), left = rows.filter((r) => !done.has(r.id));
  const key = fs.readFileSync(path.join(os.homedir(), ".config/anthropic/api-key"), "utf8").trim();
  let stop = null;
  const worker = async () => {
    while (left.length && !stop) {
      if (spent() + AT_ONCE * WORST_CALL_USD > CAP_USD) { stop = "at the money cap"; return; }
      const row = left.shift();
      try { save(out, await ask(row, key)); } catch (e) { stop ??= e.message; }
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
  const saved = readLines(out);
  console.log({ titles: rows.length, "saved answers": saved.length, "can't tell": saved.filter((r) => r.answer === null).length, "stop reasons": [...new Set(saved.map((r) => r.stop))], models: [...new Set(saved.map((r) => r.model))], "usd so far": Number(spent().toFixed(4)), stopped: stop });
  if (saved.length !== rows.length) process.exitCode = 1;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
