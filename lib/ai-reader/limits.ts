/** How much the AI title reader may be used. The counts live in a shared store, never in one server's memory, and no answer from the store means no AI. */
import { visitorMark } from "./secret";
import { networkOf } from "./visitor";

export const TITLES_PER_REQUEST = 10;
export const VISITOR_TITLES_A_DAY = 100;
/** One internet connection can hold many IPv6 networks, so all the visitors in one /48 share this. */
export const CONNECTION_TITLES_A_DAY = 300;
export const SITE_TITLES_A_DAY = 1_500;
/** Millionths of a dollar. One dollar a day for everyone together. */
export const SITE_MICROS_A_DAY = 1_000_000;
/** The most of that dollar one connection can hold or spend. */
export const CONNECTION_MICROS_A_DAY = 500_000;
/** The most of that dollar one visitor can hold or spend, so a neighbor on the same connection still gets a turn. Ten titles at once hold up to $0.22 for a moment. A hundred cost about $0.15, so all of a visitor's titles fit. */
export const VISITOR_MICROS_A_DAY = 400_000;
const DAY_SECONDS = 86_400;
/** Counts outlive their own day a little, so a request that crosses midnight still settles on the right one. */
const KEEP_COUNTS = 2 * DAY_SECONDS;
export const KEEP_ANSWERS = 30 * DAY_SECONDS;

export interface Store {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, seconds: number): Promise<void>;
  /** Saves the value only if the key is empty, and gives back whichever value is there now. */
  first(key: string, value: string, seconds: number): Promise<string>;
  /** Adds in one step, and only if the total stays at or under the limit. The time starts at the first add, so later ones never make a count live longer. */
  addUpTo(key: string, by: number, limit: number, seconds: number): Promise<boolean>;
  giveBack(key: string, by: number): Promise<void>;
  /** Clears the key only if it still holds this value. */
  clear(key: string, value: string): Promise<void>;
}
/** The scrambled names one visitor's money is counted under. */
export interface Payer { visitor: string; connection: string }
export type Stop = "visitor_limit" | "site_limit" | "store";

export const dayOf = (at: number): string => new Date(at).toISOString().slice(0, 10);
const goodCount = (n: number): boolean => Number.isSafeInteger(n) && n > 0;

/** Counts the titles before anything else happens, also the ones whose answers are already saved. */
export async function countVisitor(store: Store, address: string, titles: number, at: number, newSalt: () => string, secret: string): Promise<{ stop: Stop } | { stop: null; payer: Payer }> {
  if (!goodCount(titles)) return { stop: "store" };
  try {
    const day = dayOf(at);
    // The salt is random and deleted with the counts, within 2 days. After that a count can't be tied to an address. The server's secret is mixed in too, so the database alone can't be used to check an address.
    const salt = await store.first(`salt:${day}`, newSalt(), KEEP_COUNTS);
    if (salt.length < 32 || !secret) return { stop: "store" };
    const scramble = (network: string) => visitorMark(secret, `${salt}|${network}`);
    const payer = { visitor: scramble(networkOf(address)), connection: scramble(`connection ${networkOf(address, 3)}`) };
    if (!(await store.addUpTo(`visitor:${day}:${payer.visitor}`, titles, VISITOR_TITLES_A_DAY, KEEP_COUNTS))) return { stop: "visitor_limit" };
    if (!(await store.addUpTo(`connection:${day}:${payer.connection}`, titles, CONNECTION_TITLES_A_DAY, KEEP_COUNTS))) return { stop: "visitor_limit" };
    return { stop: null, payer };
  } catch { return { stop: "store" }; }
}

const moneyKeys = (day: string, payer: Payer): string[] => [`spent:${day}:${payer.visitor}`, `spent:${day}:${payer.connection}`, `micros:${day}`];

/** Holds the most one title can cost. The hold is only given back once the real cost is known, or when a later limit says no and nothing was asked. */
export async function holdSpend(store: Store, micros: number, at: number, payer: Payer): Promise<Stop | null> {
  if (!goodCount(micros)) return "store";
  const day = dayOf(at), [visitor, connection, site] = moneyKeys(day, payer);
  const steps: [string, number, number, Stop][] = [
    [visitor, micros, VISITOR_MICROS_A_DAY, "visitor_limit"], [connection, micros, CONNECTION_MICROS_A_DAY, "visitor_limit"],
    [`titles:${day}`, 1, SITE_TITLES_A_DAY, "site_limit"], [site, micros, SITE_MICROS_A_DAY, "site_limit"],
  ];
  try {
    for (const [i, [key, by, limit, stop]] of steps.entries()) {
      if (await store.addUpTo(key, by, limit, KEEP_COUNTS)) continue;
      for (const [done, had] of steps.slice(0, i)) await store.giveBack(done, had);
      return stop;
    }
    return null;
  } catch { return "store"; }
}

/** Gives back what a title didn't use, or counts what it cost on top. If giving back fails, the whole hold stays counted, which only makes the day's money run out sooner. */
export async function settleSpend(store: Store, held: number, used: number, at: number, payer: Payer): Promise<void> {
  const back = held - used;
  if (!goodCount(Math.abs(back)) || used < 0) return;
  for (const key of moneyKeys(dayOf(at), payer)) try { await (back > 0 ? store.giveBack(key, back) : store.addUpTo(key, -back, Number.MAX_SAFE_INTEGER, KEEP_COUNTS)); } catch { /* stays counted */ }
}
