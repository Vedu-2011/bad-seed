/** Limits on the AI: how many questions one visitor gets and how much money the site may spend. All sums are in millionths of a dollar. */
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { todayISO } from "@/lib/dates";
import type { CounterStore } from "./store";
import { visitorId } from "./visitor";

export const CAPS = { perDay: 30, gapMs: 3_000, dayMicros: 1_000_000, totalMicros: 5_000_000 } as const;
export type Stop = "visitor_day" | "too_fast" | "site_day" | "site_total" | "store";

const TRIES = 12;
const Visits = z.object({ n: z.number().int().min(0), last: z.number() });
const Spend = z.object({ day: z.string(), dayMicros: z.number().int().min(0), totalMicros: z.number().int().min(0) });
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Reads, changes and saves one counter, trying again when someone else saved first. `change` returns a Stop to leave it alone. */
async function change<T>(store: CounterStore, key: string, shape: z.ZodType<T>, empty: T, next: (now: T) => T | Stop): Promise<Stop | null> {
  for (let i = 0; i < TRIES; i++) {
    const hit = await store.read(key);
    const now = hit ? shape.parse(hit.value) : empty; // a broken counter throws, and that turns the AI off
    const to = next(now);
    if (typeof to === "string") return to as Stop;
    if (await store.write(key, to, hit ? hit.tag : null)) return null;
    await wait(Math.random() * 25 * (i + 1));
  }
  return "store";
}

const SALT = "salt/";
const VISIT = "visit/";
async function saltFor(store: CounterStore, day: string): Promise<string> {
  const key = SALT + day;
  const text = z.string().min(32);
  const hit = await store.read(key);
  if (hit) return text.parse(hit.value);
  if (await store.write(key, randomBytes(24).toString("hex"), null)) await forget(store, day);
  const mine = await store.read(key);
  return text.parse(mine?.value);
}
/** The first question of a new day deletes every older day's scrambled addresses and salts. */
async function forget(store: CounterStore, day: string): Promise<void> {
  const old = [...(await store.list(SALT)).filter((k) => k < SALT + day), ...(await store.list(VISIT)).filter((k) => k < `${VISIT}${day}/`)];
  await Promise.allSettled(old.map((k) => store.remove(k)));
}

/** Counts one question for this visitor, or says why not. */
export async function countVisit(store: CounterStore, address: string, now: number = Date.now()): Promise<Stop | null> {
  const day = todayISO(new Date(now));
  try {
    const id = visitorId(address, await saltFor(store, day));
    return await change(store, `${VISIT}${day}/${id}`, Visits, { n: 0, last: 0 }, (v) =>
      v.n >= CAPS.perDay ? "visitor_day" : now - v.last < CAPS.gapMs ? "too_fast" : { n: v.n + 1, last: now });
  } catch { return "store"; }
}

const SPEND = "spend";
const NOTHING = { day: "", dayMicros: 0, totalMicros: 0 };
/** Holds back the most one AI call can cost before it is made. */
export async function reserve(store: CounterStore, micros: number, now: number = Date.now()): Promise<Stop | null> {
  const day = todayISO(new Date(now));
  try {
    return await change(store, SPEND, Spend, NOTHING, (s) => {
      // A call that started just before midnight counts for the new day, and never starts the old one again.
      const today = s.day >= day ? s.dayMicros : 0;
      if (s.totalMicros + micros > CAPS.totalMicros) return "site_total";
      if (today + micros > CAPS.dayMicros) return "site_day";
      return { day: s.day > day ? s.day : day, dayMicros: today + micros, totalMicros: s.totalMicros + micros };
    });
  } catch { return "store"; }
}
/** Gives back what the call didn't use, to the day it was held (`now` is when that was). If this fails the full amount stays counted, so the count is never too low. */
export async function settle(store: CounterStore, held: number, used: number, now: number = Date.now()): Promise<void> {
  const back = held - used;
  if (back === 0) return;
  const day = todayISO(new Date(now));
  try {
    await change(store, SPEND, Spend, NOTHING, (s) => ({
      day: s.day, dayMicros: s.day === day ? Math.max(0, s.dayMicros - back) : s.dayMicros, totalMicros: Math.max(0, s.totalMicros - back),
    }));
  } catch { /* the full amount stays counted */ }
}
