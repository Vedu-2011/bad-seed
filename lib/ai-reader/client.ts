/** What the site and the extension share: reading the answer of /api/read-title, and what to say when the AI can't be used. */
import type { Answer, Off, TitleRead } from "./read";

const OFF_WORDS: Record<Off, string> = {
  off: "The AI reader is off right now.",
  visitor_limit: "The AI reader can't take more titles from you right now. You may have reached today's limit.",
  site_limit: "The AI reader can't take more titles right now. It may have reached its limit for today.",
  store: "The AI reader is off right now.",
  ai_down: "The AI didn't answer.",
};
export const FALLBACK = "So I used my own name reader, and its answer stays as it is.";
export const offWords = (off: Off | null): string => `${off ? OFF_WORDS[off] : "The AI reader didn't answer."} ${FALLBACK}`;
/** Some lines got their answer before the AI stopped, so only the rest keep mine. */
export const partWords = (off: Off | null, found: number, of: number): string => `${off ? OFF_WORDS[off] : "The AI reader didn't answer."} It read ${found} of ${of} lines before that. The other lines keep my own name reader's answer.`;
export interface Asked { failed: boolean; off: Off | null; found: number[]; of: number }
/** What to say after the AI was asked. `dropped`: lines whose answer the page didn't take, because it failed the page's own checks. */
export function readWords(asked: Asked | null, dropped: number[]): string {
  if (!asked) return dropped.length ? NO_READ : "";
  const kept = asked.found.filter((l) => !dropped.includes(l)).length;
  if (asked.failed) return kept ? partWords(asked.off, kept, asked.of) : offWords(asked.off);
  return kept === 0 ? NO_READ : kept < asked.of ? `AI read ${kept} of ${asked.of} lines. The rest stay “Can't tell.”` : "";
}
export const NO_READ = "The AI couldn't tell, or its answer didn't pass my checks. So this stays “Can't tell.”";

const isRead = (r: unknown): r is TitleRead => {
  const x = r as { status?: unknown; plant?: { symbol?: unknown; name?: unknown; mark?: unknown } } | null;
  return x?.status === "cant_tell" || x?.status === "not_read" || (x?.status === "plant" && typeof x.plant?.symbol === "string" && typeof x.plant.name === "string" && typeof x.plant.mark === "string");
};
/** Null when the answer isn't one, so the caller falls back to the old reader. */
export function readAnswer(body: unknown, titles: number): Answer | null {
  const b = body as Partial<Answer> | null;
  if (!b || !Array.isArray(b.reads) || b.reads.length !== titles || !b.reads.every(isRead)) return null;
  return { reads: b.reads, off: typeof b.off === "string" && Object.hasOwn(OFF_WORDS, b.off) ? b.off : null };
}

export const ASK_MS = 20_000;
/** Sends the titles and nothing else: no cookies and no page address. */
export async function askServer(url: string, titles: string[]): Promise<Answer | null> {
  try {
    const res = await fetch(url, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ titles }),
      credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store", signal: AbortSignal.timeout(ASK_MS),
    });
    return res.ok ? readAnswer(await res.json(), titles.length) : null;
  } catch { return null; }
}
