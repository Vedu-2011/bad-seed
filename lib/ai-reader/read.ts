/** Titles in, plants out. The AI only suggests names; decide.ts picks the plant and the law lists give the verdict somewhere else. */
import { createHash } from "node:crypto";
import type { NameIndex } from "../match";
import { askParams, tidyTitle } from "./ask";
import { askTitle, type Ask } from "./call";
import { decide } from "./decide";
import { countVisitor, holdSpend, KEEP_ANSWERS, settleSpend, type Store } from "./limits";

export interface ReadPlant { symbol: string; name: string }
export type TitleRead = { status: "plant"; plant: ReadPlant } | { status: "cant_tell" } | { status: "not_read" };
export type Off = "off" | "visitor_limit" | "site_limit" | "store" | "ai_down";
export interface Answer { reads: TitleRead[]; off: Off | null }
export interface Tools { ask: Ask; store: Store; index: NameIndex; address: string; now: () => number; newSalt: () => string }

/** Saved under everything the AI was sent, so a new prompt or model never gets an old answer. The title itself is not saved. */
export const answerKey = (title: string): string => `answer:${createHash("sha256").update(JSON.stringify(askParams(title))).digest("hex")}`;

export const allOff = (titles: number, off: Off): Answer => ({ reads: Array.from({ length: titles }, () => ({ status: "not_read" as const })), off });

const parsed = (text: string): unknown => { try { return JSON.parse(text) as unknown; } catch { return null; } };

export async function readTitles(titles: string[], t: Tools): Promise<Answer> {
  const at = t.now();
  const counted = await countVisitor(t.store, t.address, titles.length, at, t.newSalt);
  if (counted.stop) return allOff(titles.length, counted.stop);
  const { payer } = counted, money = { hold: (m: number) => holdSpend(t.store, m, at, payer), settle: (h: number, u: number) => settleSpend(t.store, h, u, at, payer) };
  const one = async (title: string): Promise<{ read: TitleRead; off: Off | null }> => {
    const key = answerKey(title);
    const usable = (reply: unknown): boolean => decide(reply, title, t.index).why !== "bad_reply";
    let saved: string | null;
    try { saved = await t.store.get(key); } catch { return { read: { status: "not_read" }, off: "store" }; }
    let reply = saved === null ? null : parsed(saved);
    if (!usable(reply)) {
      const asked = await askTitle(title, t.ask, money);
      if (!asked.ok) return { read: { status: "not_read" }, off: asked.why };
      reply = asked.reply;
      // The first answer saved for a title is the one everyone gets, so a slow second answer can't swap it. Only a broken one is written over.
      if (usable(reply)) try {
        const text = JSON.stringify(reply);
        if (saved === null) reply = parsed(await t.store.first(key, text, KEEP_ANSWERS)) ?? reply;
        else await t.store.set(key, text, KEEP_ANSWERS);
      } catch { /* it will be asked again */ }
    }
    // The saved reply goes through the same checks every time, so a new plant list counts at once.
    const { taxon } = decide(reply, title, t.index);
    return { read: taxon ? { status: "plant", plant: { symbol: taxon.usda_symbol, name: taxon.accepted_name } } : { status: "cant_tell" }, off: null };
  };
  // The same title twice is asked once.
  const tidy = titles.map(tidyTitle), jobs = new Map([...new Set(tidy)].map((title) => [title, one(title)] as const));
  const done = await Promise.all(tidy.map((title) => jobs.get(title)!));
  return { reads: done.map((d) => d.read), off: done.find((d) => d.off)?.off ?? null };
}
