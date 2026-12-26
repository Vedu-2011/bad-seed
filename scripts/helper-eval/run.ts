/**
 * Runs chats through the same code the site runs, and saves every reply. Bundle it first:
 *   npx esbuild scripts/helper-eval/run.ts --bundle --platform=node --alias:@=. --outfile=<somewhere>/run.cjs
 *   node <somewhere>/run.cjs <chats.json> <out.json> <model | code> <cost log> <most dollars for the whole log>
 * The key is read from ~/.config/anthropic/api-key while it runs and is never written anywhere.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { answer } from "@/lib/helper/answer";
import { modelFrom, realCost, type Client } from "@/lib/helper/ai";
import type { HelpReply, ListItem, Turn } from "@/lib/helper/types";

interface Chat { id: number; who?: string; page?: string; state?: string; list?: string[]; say?: string[]; turns?: string[] }
const [file, out, which, costLog, most] = process.argv.slice(2);
const model = modelFrom(which);
const spentBefore = fs.existsSync(costLog) ? fs.readFileSync(costLog, "utf8").trim().split("\n").filter(Boolean).reduce((n, l) => n + Number(JSON.parse(l).micros), 0) : 0;
let spent = 0;
let client: Client | null = null;
if (which !== "code") {
  const sdk = new Anthropic({ apiKey: fs.readFileSync(path.join(os.homedir(), ".config/anthropic/api-key"), "utf8").trim(), maxRetries: 0 });
  client = { create: (p, o) => sdk.messages.create(p, o) };
}
const gate = {
  reserve: async (m: number) => { if (spentBefore + spent + m > Number(most) * 1e6) return "site_total" as const; spent += m; return null; },
  settle: async (held: number, used: number) => { spent -= held - used; },
};

async function one(chat: Chat) {
  const turns: Turn[] = [];
  let state = chat.state ?? "", list: ListItem[] = (chat.list ?? []).map((name) => ({ name })), listState = chat.list?.length ? state : "", undo: HelpReply["undo"];
  const steps: unknown[] = [];
  for (const text of chat.say ?? chat.turns ?? []) {
    turns.push({ role: "you", text });
    const codes: string[] = [];
    const tools: unknown[] = [];
    let micros = 0;
    const timed: Client | null = client && { create: async (p, o) => {
      const m = await client!.create(p, o);
      micros += realCost(m.usage, model);
      for (const b of m.content) if (b.type === "tool_use") tools.push({ [b.name]: b.input }); else if (b.type === "text") tools.push({ text: b.text });
      return m;
    } };
    const t = Date.now();
    const r: HelpReply = await answer({ turns: turns.slice(-8), state, page: chat.page ?? "/", list, listState, undo }, { client: timed, model, gate, off: async () => (client ? null : "no_key"), log: (c) => codes.push(...c) });
    state = r.state; list = r.list; listState = r.listState; undo = r.undo;
    turns.push({ role: "me", text: r.text + r.memo });
    steps.push({ visitor: text, reply: r.text, notice: r.notice, cards: r.blocks, ms: Date.now() - t, micros, mode: r.mode, codes, tools });
  }
  return { id: chat.id, who: chat.who, page: chat.page ?? "/", start: { state: chat.state ?? "", list: chat.list ?? [] }, steps };
}
async function main() {
  const chats: Chat[] = JSON.parse(fs.readFileSync(file, "utf8"));
  const done: Awaited<ReturnType<typeof one>>[] = [];
  let at = 0;
  await Promise.all(Array.from({ length: 6 }, async () => { while (at < chats.length) { const c = chats[at++]; done.push(await one(c)); } }));
  done.sort((a, b) => a.id - b.id);
  fs.writeFileSync(out, JSON.stringify(done, null, 1));
  const steps = done.flatMap((d) => d.steps as { ms: number; micros: number; mode: string; codes: string[] }[]);
  const ms = steps.map((s) => s.ms).sort((a, b) => a - b);
  const micros = Math.round(spent);
  if (client) fs.appendFileSync(costLog, JSON.stringify({ at: new Date().toISOString(), set: path.basename(file), model, questions: steps.length, micros }) + "\n");
  console.log(JSON.stringify({ model: which, questions: steps.length, code_only: steps.filter((s) => s.mode === "code").length, dollars: micros / 1e6, per_question: micros / 1e6 / steps.length,
    seconds_middle: ms[ms.length >> 1] / 1000, seconds_p95: ms[Math.floor(ms.length * 0.95)] / 1000, codes: steps.flatMap((s) => s.codes).reduce<Record<string, number>>((o, c) => ({ ...o, [c]: (o[c] ?? 0) + 1 }), {}) }));
}
main();
