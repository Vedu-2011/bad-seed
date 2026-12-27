import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import type { DataBundle, ListEntry, Taxon } from "./schema";
import type { NameIndex } from "./match";
import { isSeedOnly } from "./copy";
import { verdictFor } from "./verdict";

/** Cal-IPC's rating and assessment answers for the plants it rates High, Moderate or Limited. Made by scripts/calipc-ratings.mjs. Server only. */
const YesNo = z.enum(["Yes", "No", "Unknown"]);
const Score = z.enum(["A", "B", "C", "D", "U", ""]); // blank = Cal-IPC gave no score
export const CalIpcPlant = z.object({
  name: z.string().min(1), // as printed, the same words as the list row's listed_as
  rating: z.enum(["High", "Moderate", "Limited"]),
  alert: z.literal(true).optional(),
  reviewed: z.string().regex(/^20\d\d$/).optional(), // the year Cal-IPC's committee reviewed it, when the file gives one
  profile: z.string().url().startsWith("https://www.cal-ipc.org/"),
  answers: z.object({ young: YesNo, many_seeds: YesNo, seed_bank: YesNo, fragments: YesNo, native_plants: Score, animals: Score, travels: Score, elsewhere: Score }),
});
export type CalIpcPlant = z.infer<typeof CalIpcPlant>;
export const CalIpcFile = z.object({ source: z.string().url(), read_on: z.string(), source_sha256: z.string(), counts: z.record(z.string(), z.number()), plants: z.array(CalIpcPlant) });

export const CAL_IPC_LIST = "Cal-IPC Inventory and Watch List";
/** What the ratings mean and what they can't tell you, in Cal-IPC's own words. */
export const CAL_IPC_ABOUT = "https://www.cal-ipc.org/plants/inventory/about-the-inventory/";

let cached: Map<string, CalIpcPlant> | null = null;
export function calIpcFor(e: ListEntry): CalIpcPlant | null {
  if (e.state !== "CA" || e.list_name !== CAL_IPC_LIST || !e.listed_as) return null;
  cached ??= new Map(CalIpcFile.parse(JSON.parse(fs.readFileSync(path.join(process.cwd(), "public-data", "live", "calipc.json"), "utf8"))).plants.map((p) => [p.name, p]));
  return cached.get(e.listed_as) ?? null;
}

/** Cal-IPC's definitions of its ratings, shortened. */
const MEANS: Record<CalIpcPlant["rating"], string> = {
  High: "severe harm to wild areas",
  Moderate: "clear harm to wild areas, but usually not severe",
  Limited: "invasive, but the harm across the state is minor or not well studied",
};
export const ratingWords = (p: CalIpcPlant): string =>
  `Cal-IPC rates it ${p.rating}: ${MEANS[p.rating]}.${p.alert ? " It also has an Alert: it isn't in many places in California yet, but it may spread much further." : ""}`;

/** Only for a plant whose whole California answer is advice: no California or federal law list names it or its group, under USDA's name or the one Cal-IPC prints. */
export const NOT_A_BAN = "Invasive in wild areas, not a sales ban in California.";
export const isAdviceOnly = (t: Taxon, printed: string, bundle: DataBundle, index: NameIndex): boolean =>
  [t.accepted_name, printed].every((name) => verdictFor(name, "CA", bundle, index).rung === "ADV");
/** A plant the state agriculture department rates itself doesn't get NOT_A_BAN: the department says its A-rated pests can't enter the state (/method quotes it). */
export const STATE_RATINGS = "CDFA Weed Pest Ratings";
export const saysNotABan = (t: Taxon, printed: string, bundle: DataBundle, index: NameIndex): boolean =>
  isAdviceOnly(t, printed, bundle, index) && !bundle.entries.some((e) => e.list_name === STATE_RATINGS && e.usda_symbol === t.usda_symbol);

/** What the assessment found, and what it marked unknown. A "no" or a low score is left out. */
export function traitWords(p: CalIpcPlant): { found: string[]; unknown: string[] } {
  const a = p.answers;
  const found: string[] = [];
  const unknown: string[] = [];
  const yes = (v: string, words: string, topic: string) => { if (v === "Yes") found.push(words); else if (v === "Unknown") unknown.push(topic); };
  const score = (v: string, words: Partial<Record<string, string>>, topic: string) => { if (v === "U") unknown.push(topic); else if (words[v]) found.push(words[v]); };
  score(a.native_plants, { A: "Changes the native plants around it severely", B: "Changes the native plants around it moderately" }, "what it does to native plants");
  score(a.animals, { A: "Severe effect on animals and other wildlife", B: "Moderate effect on animals and other wildlife" }, "what it does to animals and other wildlife");
  yes(a.many_seeds, "Makes a lot of seed", "how much seed it makes");
  yes(a.seed_bank, "Seeds can live in the soil for 3 years or more", "how long its seeds live in the soil");
  yes(a.young, "Can reproduce when it is 2 years old or younger", "how soon it can reproduce");
  yes(a.fragments, "Broken pieces can grow into new plants", "whether broken pieces can grow");
  score(a.travels, { A: "Often spreads more than 1 km by animals, wind or water", B: "Sometimes spreads more than 1 km by animals, wind or water" }, "how far it travels on its own");
  const elsewhere = "Has invaded wild areas in other states or countries too";
  score(a.elsewhere, { A: elsewhere, B: elsewhere, C: elsewhere }, "whether it has invaded other places");
  return { found, unknown };
}

const words = (name: string) => name.replace(/×\s*/g, "").split(/\s+/);
/** Other species in the plant's genus that a list I read names, for "does it have invasive relatives?". A kind of the same species isn't a relative. */
export function listedRelatives(t: Taxon, bundle: DataBundle): string[] {
  const [genus, own] = words(t.accepted_name);
  const listed = new Set(bundle.entries.filter((e) => !isSeedOnly(e) && !e.watch).map((e) => e.usda_symbol));
  const found = bundle.taxa.filter((x) => listed.has(x.usda_symbol)).map((x) => words(x.accepted_name)).filter(([g, sp]) => g === genus && !!sp && /^[a-z-]+$/.test(sp) && sp !== own);
  return [...new Set(found.map(([g, sp]) => `${g} ${sp}`))].sort();
}
