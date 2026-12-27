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
const NO_ANSWER = "The AI reader didn't answer.";
export const offWords = (off: Off | null): string => `${off ? OFF_WORDS[off] : NO_ANSWER} ${FALLBACK}`;
const REST_STAYS = "Every line AI didn't read keeps my own name reader's answer.";
/** The address still has plants the AI read earlier, and their cards show them. */
export const OFF_WITH_READS = `${OFF_WORDS.off} ${REST_STAYS}`;
/** `answered`: how many lines the AI answered, also with "can't tell". `named`: the lines it gave a plant for. `of`: how many it was asked. */
export interface Asked { failed: boolean; off: Off | null; answered: number; named: number[]; of: number }
/** The lines as the page shows them now. `open`: still without a plant or a guess. `guessed`: the AI's guess is on the card. `dropped`: the address has a plant for an open line, and the page didn't take it. `before`: another line shows what the AI said earlier. */
export interface Shown { open: number[]; guessed: number[]; dropped: boolean; before?: boolean }
/** What to say after the AI was asked. It counts what is on the page, so a plant that failed the page's own checks is never called read. */
export function readWords(asked: Asked | null, { open, guessed, dropped, before }: Shown): string {
  if (!asked) return dropped ? NO_READ : "";
  const taken = asked.named.filter((l) => !open.includes(l)), guesses = taken.filter((l) => guessed.includes(l)).length, read = taken.length - guesses;
  const counts = [read ? `AI read ${read} of ${asked.of} lines.` : "", guesses ? `It has a guess for ${guesses}${read ? " more" : ` of ${asked.of} lines`}, on ${guesses > 1 ? "their cards" : "its card"} below.` : ""].filter(Boolean).join(" ");
  if (asked.failed) {
    if (!asked.answered) return before ? `${asked.off ? OFF_WORDS[asked.off] : NO_ANSWER} ${REST_STAYS}` : offWords(asked.off);
    const stopped = asked.off && asked.off !== "ai_down" ? OFF_WORDS[asked.off] : "The AI stopped answering.";
    return [stopped, `It answered ${asked.answered} of ${asked.of} lines.`, counts, REST_STAYS].filter(Boolean).join(" ");
  }
  return !taken.length ? NO_READ : taken.length < asked.of ? `${counts} What I couldn't read on the rest stays “Can't tell.”` : counts;
}
/** The words around a guess, on the site and in the extension. */
export const plantWords = (p: { name: string; common: string }): string => (p.common ? `${p.common} (${p.name})` : p.name);
export const GUESS_WHY = "Some words in the title could change which plant it is, so I don't take this as the answer. If that's your plant, check it.";
/** Around the AI's reading of a shop's title. Only the shopper sees both the title and the rest of the page, so only their press checks the plant. */
export const READ_WHY = "It only saw the title, not the rest of the page. Look at the page. If it sells that plant, check it.";
export const NO_READ = "The AI couldn't tell, or its answer didn't pass my checks. So this stays “Can't tell.”";

const isRead = (r: unknown): r is TitleRead => {
  const x = r as { status?: unknown; plant?: { symbol?: unknown; name?: unknown; common?: unknown; mark?: unknown } } | null;
  return x?.status === "cant_tell" || x?.status === "not_read" || ((x?.status === "plant" || x?.status === "guess") && typeof x.plant?.symbol === "string" && typeof x.plant.name === "string" && typeof x.plant.common === "string" && typeof x.plant.mark === "string");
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
