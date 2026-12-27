/** Titles in, plants out. The AI only suggests names; decide.ts picks the plant and the law lists give the verdict somewhere else. */
import { createHash } from "node:crypto";
import type { NameIndex } from "../match";
import { askParams, tidyTitle, tooLong } from "./ask";
import { askTitle, CALL_MS, type Ask } from "./call";
import { decide } from "./decide";
import type { Listed } from "./name-words";
import { readMark } from "./secret";
import { countVisitor, dayOf, holdSpend, KEEP_ANSWERS, settleSpend, type Stop, type Store } from "./limits";

/** `mark` shows the result page that this answer came from here. */
export interface ReadPlant { symbol: string; name: string; common: string; mark: string }
/** "guess": the title has words my code can't explain, so the plant is no answer unless the shopper says it is theirs. */
export type TitleRead = { status: "plant" | "guess"; plant: ReadPlant } | { status: "cant_tell" } | { status: "not_read" };
export type Off = "off" | "visitor_limit" | "site_limit" | "store" | "ai_down";
export interface Answer { reads: TitleRead[]; off: Off | null }
export interface Tools { ask: Ask; store: Store; index: NameIndex; listed: Listed; address: string; now: () => number; wait: (ms: number) => Promise<void>; newSalt: () => string; secret: string }

/** Saved under everything the AI was sent, so a new prompt or model never gets an old answer. The title itself is not saved. */
export const answerKey = (title: string): string => `answer:${createHash("sha256").update(JSON.stringify(askParams(title))).digest("hex")}`;

/** Only one visitor at a time asks about a title. The others wait for that answer, so many requests at once can't fish for the answer they like. */
const CLAIM_SECONDS = 20, WAITS = [500, 1_000, 2_000, 2_000, 2_500];

/** Nothing is asked so late in a day (UTC) that its answer could come on the next one. The wait for an answer ends after CALL_MS. */
export const LATE_MS = CALL_MS + 2_000;

export const allOff = (titles: number, off: Off): Answer => ({ reads: Array.from({ length: titles }, () => ({ status: "not_read" as const })), off });

const parsed = (text: string): unknown => { try { return JSON.parse(text) as unknown; } catch { return null; } };

export async function readTitles(titles: string[], t: Tools): Promise<Answer> {
  const at = t.now();
  const counted = await countVisitor(t.store, t.address, titles.length, at, t.newSalt, t.secret);
  if (counted.stop) return allOff(titles.length, counted.stop);
  const { payer } = counted,
    // A visit that began before midnight (UTC) is counted under that day, so after midnight it can't buy anything on that day's money.
    today = () => dayOf(t.now()) === dayOf(at) && dayOf(t.now() + LATE_MS) === dayOf(at),
    money = {
      hold: async (m: number): Promise<Stop | null> => {
        if (!today()) return "store";
        const stop = await holdSpend(t.store, m, at, payer);
        if (stop || today()) return stop;
        await settleSpend(t.store, m, 0, at, payer); // the day ended while the store was working, and nothing was asked
        return "store";
      },
      settle: (h: number, u: number) => settleSpend(t.store, h, u, at, payer),
    };
  const one = async (title: string): Promise<{ read: TitleRead; off: Off | null }> => {
    const key = answerKey(title);
    const usable = (reply: unknown): boolean => decide(reply, title, t.index, t.listed).why !== "bad_reply";
    const claim = `asking:${key}`, mine = t.newSalt();
    let saved: string | null = null, reply: unknown = null, myTurn = false;
    const answered = async (): Promise<boolean> => {
      saved = await t.store.get(key);
      reply = saved === null ? null : parsed(saved);
      return usable(reply);
    };
    try {
      for (let i = 0; ; i++) {
        if (await answered()) break;
        myTurn = (await t.store.first(claim, mine, CLAIM_SECONDS)) === mine;
        if (myTurn) break;
        if (i === WAITS.length) return { read: { status: "not_read" }, off: "ai_down" };
        await t.wait(WAITS[i]);
      }
    } catch { return { read: { status: "not_read" }, off: "store" }; }
    if (myTurn) try {
      // Someone may have finished between my look and my turn, so I look once more before paying for a second answer.
      let ready: boolean;
      try { ready = await answered(); } catch { return { read: { status: "not_read" }, off: "store" }; }
      const asked = ready ? null : await askTitle(title, t.ask, money);
      if (asked && !asked.ok) return { read: { status: "not_read" }, off: asked.why };
      if (asked) reply = asked.reply;
      // The first answer saved for a title is the one everyone gets, so a slow second answer can't swap it. Only a broken one is written over.
      if (asked && usable(reply)) try {
        const text = JSON.stringify(reply);
        if (saved === null) reply = parsed(await t.store.first(key, text, KEEP_ANSWERS)) ?? reply;
        else await t.store.set(key, text, KEEP_ANSWERS);
      } catch { /* it will be asked again */ }
    } finally {
      // Cleared at once, so someone who is over their limit can't hold a title up, and only if it is still mine.
      try { await t.store.clear(claim, mine); } catch { /* the claim runs out by itself */ }
    }
    // The saved reply goes through the same checks every time, so a new plant list counts at once.
    const { taxon, guess } = decide(reply, title, t.index, t.listed), plant = taxon ?? guess;
    return { read: plant ? { status: taxon ? "plant" : "guess", plant: { symbol: plant.usda_symbol, name: plant.accepted_name, common: plant.common_names[0] ?? "", mark: readMark(t.secret, title, plant.usda_symbol) } } : { status: "cant_tell" }, off: null };
  };
  // The same title twice is asked once.
  // One that grows past the limit when it is tidied is not asked at all: the AI would only see the start of it.
  const tidy = titles.map((title) => (tooLong(title) ? null : tidyTitle(title))), jobs = new Map([...new Set(tidy)].flatMap((title) => (title === null ? [] : [[title, one(title)] as const])));
  const done = await Promise.all(tidy.map((title) => (title === null ? { read: { status: "cant_tell" as const }, off: null } : jobs.get(title)!)));
  return { reads: done.map((d) => d.read), off: done.find((d) => d.off)?.off ?? null };
}
