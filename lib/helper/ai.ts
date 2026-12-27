/** The one place that talks to the AI. Holds back money for the most a call can cost, makes the call, then gives back what it didn't use. */
import type Anthropic from "@anthropic-ai/sdk";
import { ONE_CALL_MICROS, type Stop } from "./limits";

/** Millionths of a dollar for one token, from Anthropic's price page on Dec 25, 2026. `write` is the 5-minute cache write, the dearest input. */
export const MODELS = {
  "claude-haiku-5-5": { input: 0.1, write: 0.125, read: 0.01, output: 0.5, forceTool: true, maxTokens: 1200 },
  "claude-sonnet-5-6": { input: 2, write: 2.5, read: 0.1, output: 10, forceTool: false, maxTokens: 2500 },
} as const;
export type Model = keyof typeof MODELS;
export const DEFAULT_MODEL: Model = "claude-sonnet-5-6";
export const modelFrom = (name: string | undefined): Model => (name && Object.hasOwn(MODELS, name) ? (name as Model) : DEFAULT_MODEL);

export type Params = Anthropic.MessageCreateParamsNonStreaming;
export type Client = { create(params: Params, options: { timeout: number; signal?: AbortSignal }): Promise<Anthropic.Message> };
export interface Gate { reserve(micros: number, at: number, held: (day: string) => void): Promise<Stop | null>; settle(held: number, used: number, on: number | string): Promise<void> }
export type Code = Stop | "ai_down" | "ai_slow" | "ai_stop" | "no_key";
export class AiOff extends Error { constructor(readonly code: Code) { super(code); } }

/** The API adds its own words around tools. This is well over what it adds. */
const HIDDEN_TOKENS = 3_000;
/** One odd character can be spelled out into many plain ones before it is counted, so the longer of the two spellings is the one I hold money for. */
const mostBytes = (s: string): number => Math.max(Buffer.byteLength(s), Buffer.byteLength(s.normalize("NFKC")));
/** A token is at least one byte, so the byte count is never too low. */
export const worstCost = (p: Params, model: Model): number =>
  Math.ceil((mostBytes(JSON.stringify(p)) + HIDDEN_TOKENS) * MODELS[model].write + p.max_tokens * MODELS[model].output);
export function realCost(u: Anthropic.Usage, model: Model): number {
  const m = MODELS[model];
  return Math.ceil(u.input_tokens * m.input + (u.cache_creation_input_tokens ?? 0) * m.write + (u.cache_read_input_tokens ?? 0) * m.read + u.output_tokens * m.output);
}

/** Answers that mean the AI never ran: a bad key, a bad request, or too many at once. */
const REFUSED = new Set([400, 401, 403, 404, 413, 422, 429]);

export async function callAI(client: Client, gate: Gate, model: Model, params: Params, msLeft: () => number): Promise<Anthropic.Message> {
  if (msLeft() < 1_000) throw new AiOff("ai_slow");
  const held = worstCost(params, model);
  // Only a question packed with letters that are each spelled out into many gets here. The rules can answer it.
  if (held > ONE_CALL_MICROS) throw new AiOff("ai_stop");
  let at: number | string = Date.now();
  const stop = await gate.reserve(held, at, (day) => { at = day; });
  if (stop) throw new AiOff(stop);
  // Holding the money takes time too, so the AI only gets what is left after it.
  const ms = msLeft();
  if (ms < 1_000) { await gate.settle(held, 0, at); throw new AiOff("ai_slow"); }
  let message: Anthropic.Message;
  try {
    message = await client.create(params, { timeout: ms, signal: AbortSignal.timeout(ms) });
  } catch (e) {
    // A refused call costs nothing, so the money goes back. After a timeout or a broken line I can't know, so the whole amount stays counted.
    if (e instanceof Error && REFUSED.has((e as Error & { status?: number }).status ?? 0)) await gate.settle(held, 0, at);
    throw new AiOff(e instanceof Error && /timeout|timed out|abort/i.test(`${e.name} ${e.message}`) ? "ai_slow" : "ai_down");
  }
  if (message.usage) {
    const used = realCost(message.usage, model), counts = Object.entries(message.usage).filter(([k]) => /_tokens$/.test(k)).map(([, n]) => n);
    // A bill that makes no sense (a missing or negative count) gives nothing back.
    const odd = !Number.isFinite(used) || counts.some((n) => typeof n === "number" && n < 0);
    await gate.settle(held, odd ? held : Math.min(held, used), at);
  }
  return message;
}
