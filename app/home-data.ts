import { loadBundle, loadStates } from "@/lib/data";
import { pickerStates } from "@/lib/states";
import { checkList, checkMine } from "@/lib/check";
import { yesFor } from "@/lib/confirm";
import { RUNG_LABEL, effectOf, isSeedOnly, readWords } from "@/lib/copy";
import { todayISO } from "@/lib/dates";
import { caLawSplit, caPlants, caWatched, splitFor, statsFor } from "@/lib/stats";
import { DEMO_PLANTS } from "@/lib/demo-shop";
import { answerOf } from "@/components/home/answer";
import type { DataBundle, ListEntry, Verdict } from "@/lib/schema";

const HOME_STATE = "CA";
/** The two states the shop card on the first screen can answer for. */
const SHOP_STATES = ["CA", "PA"];
/** The listing on that card, and the plant in the swap. Every question, answer, source and swap comes from a real check, never from here. */
const SHOP_SLUG = "tree-of-heaven", SWAP_SLUG = "scotch-broom";
/** The four plants to try. Only the plant names are written here; every answer is worked out below. */
export const SAMPLE_GARDEN = "Scotch broom\nButterfly bush 3 Gal.\nCalifornia poppy\nBurning bush";
/** The native plant to show in the swap, by USDA symbol. It shows only when the checker itself offers it. */
const SWAP_NATIVE = "PHCA11";

export type Tone = "law" | "adv" | "ok" | "other";
const toneFor = (v: Verdict): Tone => (v.rung === "BAN" || v.rung === "LAW" ? "law" : v.rung === "ADV" ? "adv" : v.rung === "NL" ? "ok" : "other");
const SHORT: Record<Exclude<Tone, "other">, string> = { law: "Law list", adv: "Advice list", ok: "Not listed" };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Which lists name the plant, in the data's own list names. It says which one is law, and when a list only has the plant on its watch part. */
function listedOn(v: Verdict): string {
  const law = new Set(v.entries.filter((e) => effectOf(e) !== "advisory").map((e) => e.list_name));
  const watchOnly = (name: string) => v.entries.filter((e) => e.list_name === name).every((e) => e.watch);
  return [...new Set(v.entries.map((e) => e.list_name))].map((name) => (law.has(name) ? `${name} (law)` : watchOnly(name) ? `${name} (watch only)` : name)).join(" and ");
}

/** An unlisted plant: is it on another state's list, or on none of the lists I read? */
function notListed(v: Verdict, b: DataBundle, stateName: string): string {
  const elsewhere = b.entries.some((e) => e.usda_symbol === v.usda_symbol && !isSeedOnly(e));
  return elsewhere ? `Not on a ${stateName} list` : "Not on any list I read";
}

/** A list I read as a raw data file, and the same list as a page people can read (docs/prep/STATE-LISTS-VERIFIED.csv). */
const READABLE_PAGE: Record<string, string> = { "https://www.cal-ipc.org/paf-csv/": "https://www.cal-ipc.org/plants/inventory/" };

/** The two kinds of list, each with a real California list to open. */
function listOf(b: DataBundle, kind: ListEntry["list_kind"]): { name: string; url: string } | null {
  const e = b.entries.find((x) => x.state === HOME_STATE && x.list_kind === kind);
  return e ? { name: e.list_name, url: READABLE_PAGE[e.source_url] ?? e.source_url } : null;
}

/** The checker's question about one line, and its answer once somebody says yes to that plant. */
function askThenAnswer(line: string, state: string) {
  const { reading } = checkList(line, state).items[0];
  if (reading?.kind !== "ask") throw new Error(`Bad Seed: the home page needs a plant I can ask about, and "${line}" isn't one.`);
  const ok = yesFor(line, reading.best.symbol);
  const { v } = checkList(line, state, undefined, [ok]).items[0];
  if (!v) throw new Error(`Bad Seed: a yes to "${line}" gave no answer.`);
  return { ask: reading.best, others: reading.others, ok, v };
}

/** Every number, verdict, source and date on the home page, worked out from the data the checker uses. */
export function homeData() {
  const b = loadBundle();
  const stats = statsFor(b, pickerStates(loadStates()), todayISO()); // every state + DC (job 050 item 4, codex 050 round 2)
  const { name: stateName, plants: total } = stats[HOME_STATE];

  const sample = SAMPLE_GARDEN.split("\n").map((name) => {
    const { ask, ok, v } = askThenAnswer(name, HOME_STATE);
    const tone = toneFor(v);
    return { name, plant: ask.name, ok, tone, says: tone === "other" ? RUNG_LABEL[v.rung](v.state, v.top) : SHORT[tone], why: v.entries.length ? listedOn(v) : notListed(v, b, stateName) };
  });

  const listing = DEMO_PLANTS.find((p) => p.slug === SHOP_SLUG)!;
  const shop = {
    name: listing.name, price: listing.price, img: listing.img, credit: listing.credit.replace(" (public domain)", ""),
    states: SHOP_STATES.map((code) => {
      const { ask, others, v } = askThenAnswer(listing.name, code);
      return { code, name: stats[code].name, ask, others, answer: answerOf(v, b) };
    }),
  };

  const bad = DEMO_PLANTS.find((p) => p.slug === SWAP_SLUG)!.plant;
  const { v, swaps } = checkMine(bad, HOME_STATE).items[0];
  const native = toneFor(v) === "law" ? swaps.find((s) => s.symbol === SWAP_NATIVE) : undefined;
  const plants = caPlants(b, todayISO());
  return {
    stats, total, stateName, state: HOME_STATE, checkedOn: readWords(b.entries, b.as_of), isSample: b.is_sample, sample, shop,
    plants, watched: caWatched(b, todayISO()), split: caLawSplit(b, todayISO()), watchOnly: splitFor(b, HOME_STATE, todayISO()).watchOnly,
    lawList: listOf(b, "state_noxious"), adviceList: listOf(b, "state_invasive_advisory"),
    swap: native ? { bad, badSays: RUNG_LABEL[v.rung](v.state, v.top), good: cap(native.common) } : null,
  };
}
