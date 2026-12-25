/** How much the AI title reader may be used. The counts live in a shared store, never in one server's memory, and no answer from the store means no AI. */
import { createHash } from "node:crypto";
import { networkOf } from "./visitor";

export const TITLES_PER_REQUEST = 10;
export const VISITOR_TITLES_A_DAY = 100;
/** One internet connection can hold many IPv6 networks, so all the visitors in one /48 share this. */
export const CONNECTION_TITLES_A_DAY = 300;
export const SITE_TITLES_A_DAY = 1_500;
/** Millionths of a dollar. One dollar a day for everyone together. */
export const SITE_MICROS_A_DAY = 1_000_000;
/** The most of that dollar one connection can hold or spend. A hundred normal titles cost about a sixth of it. */
export const CONNECTION_MICROS_A_DAY = 100_000;
const DAY_SECONDS = 86_400;
/** Counts outlive their own day a little, so a request that crosses midnight still settles on the right one. */
const KEEP_COUNTS = 2 * DAY_SECONDS;
export const KEEP_ANSWERS = 30 * DAY_SECONDS;

export interface Store {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, seconds: number): Promise<void>;
  /** Saves the value only if the key is empty, and gives back whichever value is there now. */
  first(key: string, value: string, seconds: number): Promise<string>;
  /** Adds in one step, and only if the total stays at or under the limit. */
  addUpTo(key: string, by: number, limit: number, seconds: number): Promise<boolean>;
  giveBack(key: string, by: number): Promise<void>;
}
export type Stop = "visitor_limit" | "site_limit" | "store";

export const dayOf = (at: number): string => new Date(at).toISOString().slice(0, 10);
const goodCount = (n: number): boolean => Number.isSafeInteger(n) && n > 0;

/** Counts the titles before anything else happens, also the ones whose answers are already saved. `payer` is the scrambled name the connection's money is counted under. */
export async function countVisitor(store: Store, address: string, titles: number, at: number, newSalt: () => string): Promise<{ stop: Stop } | { stop: null; payer: string }> {
  if (!goodCount(titles)) return { stop: "store" };
  try {
    const day = dayOf(at);
    // The salt is random and gone after the day, so a saved count can't be turned back into an address.
    const salt = await store.first(`salt:${day}`, newSalt(), KEEP_COUNTS);
    if (salt.length < 32) return { stop: "store" };
    const scramble = (network: string) => createHash("sha256").update(`${salt}|${network}`).digest("hex").slice(0, 32);
    const who = scramble(networkOf(address)), payer = scramble(`connection ${networkOf(address, 3)}`);
    if (!(await store.addUpTo(`visitor:${day}:${who}`, titles, VISITOR_TITLES_A_DAY, KEEP_COUNTS))) return { stop: "visitor_limit" };
    if (!(await store.addUpTo(`connection:${day}:${payer}`, titles, CONNECTION_TITLES_A_DAY, KEEP_COUNTS))) return { stop: "visitor_limit" };
    return { stop: null, payer };
  } catch { return { stop: "store" }; }
}

/** Holds the most one title can cost. The hold is only given back once the real cost is known. */
export async function holdSpend(store: Store, micros: number, at: number, payer: string): Promise<Stop | null> {
  if (!goodCount(micros)) return "store";
  try {
    const day = dayOf(at), own = `spent:${day}:${payer}`;
    if (!(await store.addUpTo(own, micros, CONNECTION_MICROS_A_DAY, KEEP_COUNTS))) return "visitor_limit";
    if (!(await store.addUpTo(`titles:${day}`, 1, SITE_TITLES_A_DAY, KEEP_COUNTS))) return "site_limit";
    if (await store.addUpTo(`micros:${day}`, micros, SITE_MICROS_A_DAY, KEEP_COUNTS)) return null;
    await store.giveBack(own, micros); // nothing was asked, so the connection keeps its share
    return "site_limit";
  } catch { return "store"; }
}

/** If this fails, the whole hold stays counted, which only makes the day's money run out sooner. */
export async function settleSpend(store: Store, held: number, used: number, at: number, payer: string): Promise<void> {
  const back = held - used;
  if (!goodCount(back) || used < 0) return;
  for (const key of [`micros:${dayOf(at)}`, `spent:${dayOf(at)}:${payer}`]) try { await store.giveBack(key, back); } catch { /* stays counted */ }
}
