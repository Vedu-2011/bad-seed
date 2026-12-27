/** Server only: marks made with a secret that never leaves the server. The API key itself is never written into a mark. */
import { createHmac, timingSafeEqual } from "node:crypto";
import { tidyTitle } from "./ask";
import type { Reads } from "./reads";

type Env = Record<string, string | undefined>;
export const serverSecret = (env: Env): string => (env.ANTHROPIC_API_KEY ?? "").trim();

/** Each use has its own key, so a mark made for one can't be used for another. */
const mark = (secret: string, use: "read link" | "visitor", text: string): Buffer =>
  createHmac("sha256", createHmac("sha256", secret).update(`bad-seed ${use}`).digest()).update(text).digest();

export const visitorMark = (secret: string, text: string): string => mark(secret, "visitor", text).toString("hex").slice(0, 32);

const READ_MARK_CHARS = 22;
/** Says that this server's AI step gave this plant for this title. */
export const readMark = (secret: string, title: string, symbol: string): string => mark(secret, "read link", JSON.stringify([tidyTitle(title), symbol])).toString("base64url").slice(0, READ_MARK_CHARS);

/** The reads in an address that this server really gave for these lines. Everything else in the address is dropped. */
export function givenReads(reads: Reads, list: string, secret: string): Reads {
  const lines = list.split(/\r?\n/);
  return new Map(secret ? [...reads].filter(([line, read]) => {
    const cut = read.indexOf("-"), right = Buffer.from(readMark(secret, lines[line] ?? "", read.slice(0, cut))), got = Buffer.from(read.slice(cut + 1));
    return cut > 0 && got.length === right.length && timingSafeEqual(got, right);
  }) : []);
}
/** Only the plant's symbol, for checkList. */
export const symbolsOf = (reads: Reads): Reads => new Map([...reads].map(([line, read]) => [line, read.split("-")[0]]));
