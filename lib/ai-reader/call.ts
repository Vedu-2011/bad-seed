/** The one place that asks the AI: holds the most a title can cost, asks once, then gives back what it didn't use. */
import type Anthropic from "@anthropic-ai/sdk";
import { AI_MODEL, askParams } from "./ask";
import type { Stop } from "./limits";

/** Millionths of a dollar for one token of claude-haiku-5-5, from Anthropic's price page on Dec 25, 2026. */
export const PRICE = { model: "claude-haiku-5-5", input: 0.1, write: 0.125, read: 0.01, output: 0.5 } as const;
if ((AI_MODEL as string) !== PRICE.model) throw new Error("The prices in call.ts are for another model.");
export const CALL_MS = 8_000;
/** The API adds its own words around a request that must follow a schema. This is well over what it adds. */
const HIDDEN_TOKENS = 3_000;

const TURNED_AWAY: ReadonlySet<number> = new Set([429, 529]);

export type Params = Anthropic.MessageCreateParamsNonStreaming;
export type Reply = Pick<Anthropic.Message, "content" | "stop_reason" | "usage">;
export type Ask = (params: Params, options: { timeout: number; signal: AbortSignal }) => Promise<Reply>;

/** A token is at least one byte, so counting bytes is never too low. */
export const worstCost = (p: Params): number => Math.ceil((Buffer.byteLength(JSON.stringify(p)) + HIDDEN_TOKENS) * PRICE.write + p.max_tokens * PRICE.output);
/** NaN when the counts are missing or odd, and then the whole hold stays counted. */
export function realCost(u: Reply["usage"] | null | undefined): number {
  const [input, output, write, read] = [u?.input_tokens, u?.output_tokens, u?.cache_creation_input_tokens ?? 0, u?.cache_read_input_tokens ?? 0].map((n) => (typeof n === "number" ? n : Number.NaN));
  if (![input, output, write, read].every((n) => Number.isSafeInteger(n) && n >= 0) || !input || !output) return Number.NaN;
  return Math.ceil(input * PRICE.input + write * PRICE.write + read * PRICE.read + output * PRICE.output);
}

/** The JSON the AI wrote, or null when it stopped early, said no, or wrote something else. */
export function readReply(message: Reply): unknown {
  if (message?.stop_reason !== "end_turn" || !Array.isArray(message.content)) return null;
  const text = message.content.flatMap((b) => (b?.type === "text" ? [b.text] : [])).join("");
  try { return JSON.parse(text) as unknown; } catch { return null; }
}

export type Asked = { ok: true; reply: unknown } | { ok: false; why: Stop | "ai_down" };
export interface Money { hold(micros: number): Promise<Stop | null>; settle(held: number, used: number): Promise<void> }

export async function askTitle(title: string, ask: Ask, money: Money, ms = CALL_MS): Promise<Asked> {
  const params: Params = askParams(title), held = worstCost(params);
  const stop = await money.hold(held);
  if (stop) return { ok: false, why: stop };
  let message: Reply;
  try { message = await ask(params, { timeout: ms, signal: AbortSignal.timeout(ms) }); } catch (e) {
    // Turned away at the door (too many requests, overloaded) means no answer was written. I can't know what any other failed call cost, so its whole hold stays counted.
    if (TURNED_AWAY.has((e as { status?: number } | null)?.status ?? 0)) await money.settle(held, 0);
    return { ok: false, why: "ai_down" };
  }
  const used = realCost(message?.usage);
  if (Number.isFinite(used)) await money.settle(held, used);
  return { ok: true, reply: readReply(message) };
}
