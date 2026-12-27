/** Limits on the AI: how many questions one visitor gets and how much money the site may spend. All sums are in millionths of a dollar. */
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { todayISO } from "@/lib/dates";
import { NEW_SPEND, SPEND, type CounterStore } from "./store";
import { visitorId } from "./visitor";

export const CAPS = { perDay: 30, gapMs: 3_000, dayMicros: 1_000_000, totalMicros: 5_000_000 } as const;
export type Stop = "visitor_day" | "too_fast" | "site_day" | "site_total" | "store";

const TRIES = 12;
const Visits = z.object({ n: z.number().int().min(0), last: z.number() });
const Spend = z.object({ n: z.number().int().min(0), day: z.string(), dayMicros: z.number().int().min(0), totalMicros: z.number().int().min(0) });
/** The whole of one counting step, tries and all. A step that takes longer counts as a store that is down. */
const STEP_MS = 4_000;
async function inTime<T>(work: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try { return await Promise.race([work, new Promise<never>((_, no) => { timer = setTimeout(() => no(new Error("the store is slow")), STEP_MS); })]); }
  finally { clearTimeout(timer); }
}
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
const Salt = z.object({ salt: z.string().min(32), swept: z.boolean() });
/** The day's salt. It also remembers whether every older day's scrambled addresses and salts are deleted, so a delete that failed is tried again at the next question. */
async function saltFor(store: CounterStore, day: string): Promise<string> {
  const key = SALT + day;
  let hit = await store.read(key);
  if (!hit) {
    await store.write(key, { salt: randomBytes(24).toString("hex"), swept: false }, null);
    hit = await store.read(key);
  }
  const today = Salt.parse(hit?.value);
  if (!today.swept && (await forget(store, day))) await store.write(key, { ...today, swept: true }, hit!.tag).catch(() => false);
  return today.salt;
}
/** True when nothing from an older day is left. */
async function forget(store: CounterStore, day: string): Promise<boolean> {
  try {
    const old = [...(await store.list(SALT)).filter((k) => k < SALT + day), ...(await store.list(VISIT)).filter((k) => k < `${VISIT}${day}/`)];
    return (await Promise.allSettled(old.map((k) => store.remove(k)))).every((r) => r.status === "fulfilled");
  } catch { return false; }
}

/** Counts one question for this visitor, or says why not. */
export async function countVisit(store: CounterStore, address: string, now: number = Date.now()): Promise<Stop | null> {
  const day = todayISO(new Date(now));
  try {
    return await inTime(saltFor(store, day).then((salt) => change(store, `${VISIT}${day}/${visitorId(address, salt)}`, Visits, { n: 0, last: 0 }, (v) =>
      v.n >= CAPS.perDay ? "visitor_day" : now - v.last < CAPS.gapMs ? "too_fast" : { n: v.n + 1, last: now })));
  } catch { return "store"; }
}

type Spent = z.infer<typeof Spend>;
/** The most one AI call may hold; callAI never makes a dearer one. An everyday one holds about 70,000. So one save can't give back more than this. */
export const ONE_CALL_MICROS = 200_000;
/** True when no run of holds and give-backs leads from one count to the other. Every one of them adds one to `n` and moves the day's sum and the whole sum together. */
export function wentBack(before: Spent, now: Spent): boolean {
  const saves = now.n - before.n, total = now.totalMicros - before.totalMicros;
  if (saves < 0 || now.day < before.day) return true;
  if (saves === 0) return total !== 0 || now.day !== before.day || now.dayMicros !== before.dayMicros;
  // What is on hold at one time is never more than a day's money, or two days' around midnight.
  if (total < -Math.min(saves * ONE_CALL_MICROS, 2 * CAPS.dayMicros)) return true;
  // Money held before midnight and given back after it leaves the whole sum but not the new day's, so the day's sum can only fall by less.
  return now.day === before.day && now.dayMicros - before.dayMicros < total;
}
/**
 * The spend counter only counts when it can be trusted. If it can't be read, is gone, or is lower than this copy of the server last saw,
 * this throws, and the AI stays off. Nothing here ever starts a new one: a store that threw it away must not start the $5 again.
 * scripts/helper-eval/start-counter.mjs starts it once, by hand.
 */
function trusted(store: CounterStore): CounterStore {
  const note = (v: unknown) => { const now = Spend.parse(v); if (now.n >= (store.seen.spend?.n ?? 0)) store.seen.spend = now; };
  return {
    ...store,
    async read(key) {
      const before = store.seen.spend; // taken before the read: another question may save while I wait
      const hit = await store.read(key);
      if (!hit) throw new Error("the spend counter is gone");
      const now = Spend.parse(hit.value);
      if (before && wentBack(before, now)) throw new Error("the spend counter went back");
      note(now);
      return hit;
    },
    async write(key, value, tag) { const saved = await store.write(key, value, tag); if (saved) note(value); return saved; },
  };
}
/** Holds back the most one AI call can cost before it is made. `held` hears which day it was counted on: just after midnight that can be a newer day than the call's own. */
export async function reserve(store: CounterStore, micros: number, now: number = Date.now(), held: (day: string) => void = () => {}): Promise<Stop | null> {
  const day = todayISO(new Date(now));
  try {
    return await inTime(change(trusted(store), SPEND, Spend, NEW_SPEND, (s) => {
      // A call that started just before midnight counts for the new day, and never starts the old one again.
      const today = s.day >= day ? s.dayMicros : 0;
      if (s.totalMicros + micros > CAPS.totalMicros) return "site_total";
      if (today + micros > CAPS.dayMicros) return "site_day";
      const on = s.day > day ? s.day : day;
      held(on);
      return { n: s.n + 1, day: on, dayMicros: today + micros, totalMicros: s.totalMicros + micros };
    }));
  } catch { return "store"; }
}
/** Gives back what the call didn't use, to the day it was counted on. If this fails the full amount stays counted, so the count is never too low. */
export async function settle(store: CounterStore, held: number, used: number, on: number | string = Date.now()): Promise<void> {
  const back = held - used;
  if (back === 0) return;
  const day = typeof on === "string" ? on : todayISO(new Date(on));
  try {
    await inTime(change(trusted(store), SPEND, Spend, NEW_SPEND, (s) => ({
      n: s.n + 1, day: s.day, dayMicros: s.day === day ? Math.max(0, s.dayMicros - back) : s.dayMicros, totalMicros: Math.max(0, s.totalMicros - back),
    })));
  } catch { /* the full amount stays counted */ }
}
