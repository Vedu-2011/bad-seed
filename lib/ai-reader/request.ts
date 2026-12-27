/** Reads what a browser sent to /api/read-title. Anything that doesn't fit the shape exactly is refused before other code sees it. */
import { z } from "zod";
import { MAX_TITLE_CHARS, tidyTitle } from "./ask";
import { TITLES_PER_REQUEST } from "./limits";

const BODY_BYTES = 16_384;
const Body = z.strictObject({ titles: z.array(z.string().max(MAX_TITLE_CHARS).refine((t) => /\p{L}/u.test(tidyTitle(t)))).min(1).max(TITLES_PER_REQUEST) });

export type Read = { ok: true; titles: string[] } | { ok: false; status: number; error: string };
const no = (status: number, error: string): Read => ({ ok: false, status, error });

const EXTENSION = /^chrome-extension:\/\/[a-p]{32}$/;

/**
 * Lets a browser extension read the answer. My extension has no permission for any website, so the browser asks the server first.
 * An unpacked copy gets a new id on every computer, so any extension is let in. The limits are the same for everyone.
 */
export function crossOriginHeaders(headers: Headers): Record<string, string> {
  const origin = headers.get("origin") ?? "";
  return EXTENSION.test(origin)
    ? { vary: "Origin", "access-control-allow-origin": origin, "access-control-allow-methods": "POST", "access-control-allow-headers": "content-type", "access-control-max-age": "600" }
    : { vary: "Origin" };
}

/** My own pages, or a browser extension. A browser writes Origin itself, so another website can't fake it for its visitors. */
export function allowedOrigin(headers: Headers): boolean {
  const origin = headers.get("origin");
  if (!origin) return false;
  if (EXTENSION.test(origin)) return true;
  const site = headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return false;
  try { return new URL(origin).host === headers.get("host"); } catch { return false; }
}

export async function readRequest(req: Request): Promise<Read> {
  if (!allowedOrigin(req.headers)) return no(403, "This only answers Bad Seed.");
  if (!/^application\/json\s*(?:;|$)/i.test(req.headers.get("content-type") ?? "")) return no(415, "Send JSON.");
  if (Number(req.headers.get("content-length") ?? 0) > BODY_BYTES) return no(413, "That's too long.");
  const parts: Uint8Array[] = [];
  let size = 0;
  try {
    const reader = req.body?.getReader();
    while (reader) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > BODY_BYTES) { await reader.cancel(); return no(413, "That's too long."); }
      parts.push(value);
    }
    const got = Body.safeParse(JSON.parse(Buffer.concat(parts).toString("utf8")));
    return got.success ? { ok: true, titles: got.data.titles } : no(400, "I couldn't read that.");
  } catch { return no(400, "I couldn't read that."); }
}
