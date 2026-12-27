/** Reads what a browser sent to /api/help. Anything that doesn't fit the shape exactly is refused before the rest of the code sees it. */
import { z } from "zod";
import { STATE_NAMES } from "@/lib/states";
import { LIMITS, type HelpRequest } from "./types";

/** A long run of spaces, or one word of a thousand letters, says nothing and takes long to read. A few of each are kept. */
export const squeeze = (text: string): string => text.toWellFormed().replace(/([ \t])\1{3,}/g, "$1$1$1").replace(/(\p{L}{60})\p{L}+/gu, "$1");

const State = z.string().max(2).refine((s) => s === "" || Object.hasOwn(STATE_NAMES, s));
const Name = z.string().min(1).max(LIMITS.name);
const List = z.array(z.strictObject({ name: Name, was: Name.optional(), out: z.boolean().optional(), own: z.boolean().optional() })).max(LIMITS.listLines);
const Body = z.strictObject({
  turns: z.array(z.strictObject({ role: z.enum(["you", "me"]), text: z.string().max(LIMITS.listText).transform(squeeze) })).min(1).max(LIMITS.turns),
  state: State,
  page: z.string().max(LIMITS.listText),
  list: List,
  listState: State.optional(),
  undo: z.strictObject({ list: List, listState: State, mine: z.boolean().optional(), undid: z.boolean().optional() }).optional(),
}).refine((b) => b.turns.at(-1)?.role === "you");

export type Read = { ok: true; value: HelpRequest } | { ok: false; status: number; error: string };
const no = (status: number, error: string): Read => ({ ok: false, status, error });

/** Only my own pages may ask. A browser sets Origin itself, so another website can't fake it for its visitors. */
export function fromMySite(headers: Headers): boolean {
  const site = headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return false;
  const origin = headers.get("origin");
  if (!origin) return false;
  try { return new URL(origin).host === headers.get("host"); } catch { return false; }
}

export async function readRequest(req: Request): Promise<Read> {
  if (!fromMySite(req.headers)) return no(403, "This only answers the Bad Seed site.");
  if (!/^application\/json(?:;|$)/i.test(req.headers.get("content-type") ?? "")) return no(415, "Send JSON.");
  if (Number(req.headers.get("content-length") ?? 0) > LIMITS.bodyBytes) return no(413, "That's too long. Try a shorter message or list.");
  const parts: Uint8Array[] = [];
  let size = 0;
  const reader = req.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > LIMITS.bodyBytes) { await reader.cancel(); return no(413, "That's too long. Try a shorter message or list."); }
    parts.push(value);
  }
  try {
    const got = Body.safeParse(JSON.parse(Buffer.concat(parts).toString("utf8")));
    return got.success ? { ok: true, value: got.data } : no(400, "I couldn't read that message.");
  } catch { return no(400, "I couldn't read that message."); }
}
