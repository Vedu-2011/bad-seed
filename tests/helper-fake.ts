/** A stand-in for the AI: it gives back the replies a test wrote, in order. No network, no key. */
import type Anthropic from "@anthropic-ai/sdk";
import { answer, type Deps } from "@/lib/helper/answer";
import type { Client, Params } from "@/lib/helper/ai";
import type { HelpReply, HelpRequest, Turn } from "@/lib/helper/types";

type Step = { tools: { name: string; input: unknown }[] } | { say: string } | { stop: string } | { fail: Error };
const usage = { input_tokens: 100, output_tokens: 20, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 };
export function fakeAI(steps: Step[]): Client & { seen: Params[] } {
  const seen: Params[] = [];
  return {
    seen,
    async create(params) {
      seen.push(structuredClone(params));
      const s = steps[seen.length - 1];
      if (!s) throw new Error("the test has no more replies");
      if ("fail" in s) throw s.fail;
      const content = "tools" in s ? s.tools.map((t, i) => ({ type: "tool_use", id: `t${seen.length}${i}`, ...t })) : [{ type: "text", text: "say" in s ? s.say : "" }];
      return { content, stop_reason: "tools" in s ? "tool_use" : "stop" in s ? s.stop : "end_turn", usage } as unknown as Anthropic.Message;
    },
  };
}
export const freeGate: Deps["gate"] = { reserve: async () => null, settle: async () => {} };
export const ask = (text: string, more: Partial<HelpRequest> = {}): HelpRequest => ({ turns: [{ role: "you", text }], state: "", page: "/", list: [], ...more });
export async function withAI(req: HelpRequest, steps: Step[], more: Partial<Deps> = {}) {
  const client = fakeAI(steps);
  const codes: string[] = [];
  const reply = await answer(req, { client, model: "claude-haiku-5-5", gate: freeGate, off: async () => null, log: (c) => codes.push(...c), ...more });
  return { reply, codes, seen: client.seen };
}
/** A whole chat with the AI off, the way the panel sends it. */
export async function chatByRules(lines: string[], more: Partial<HelpRequest> = {}): Promise<HelpReply[]> {
  const turns: Turn[] = [];
  let at: Pick<HelpRequest, "state" | "list" | "listState" | "undo"> = { state: more.state ?? "", list: more.list ?? [], listState: more.listState, undo: more.undo };
  const all: HelpReply[] = [];
  for (const text of lines) {
    turns.push({ role: "you", text });
    const r = await answer({ page: "/", ...more, ...at, turns: turns.slice(-8) }, { client: null, model: "claude-haiku-5-5", gate: freeGate, off: async () => "no_key" });
    at = { state: r.state, list: r.list, listState: r.listState, undo: r.undo };
    turns.push({ role: "me", text: r.text + r.memo });
    all.push(r);
  }
  return all;
}
/** Every word and card, as one string. */
export const everything = (r: HelpReply): string => `${r.text} ${JSON.stringify(r.blocks)}`;
