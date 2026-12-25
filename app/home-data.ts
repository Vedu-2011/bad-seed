import { loadBundle, loadStates } from "@/lib/data";
import { pickerStates } from "@/lib/states";
import { checkList } from "@/lib/check";
import { RUNG_ICON, RUNG_LABEL, effectOf, formatAsOf, isSeedOnly, readWords } from "@/lib/copy";
import { todayISO } from "@/lib/dates";
import { statsFor } from "@/lib/stats";
import { DEMO_PLANTS } from "@/lib/demo-shop";
import type { DataBundle, ListEntry, Verdict } from "@/lib/schema";

const HOME_STATE = "CA";
/** The plant in the shop card and the swap. Its verdict, source and swap come from a real check, never from here. */
const DEMO_SLUG = "scotch-broom";
/** What "Try a sample garden" checks. Only the plant names are written here; every answer is worked out below. */
export const SAMPLE_GARDEN = "Scotch broom\nButterfly bush 3 Gal.\nCalifornia poppy\nBurning bush";
/** Native plants I have a drawing of, by USDA symbol. */
const NATIVE_PLATES: Record<string, string> = { PHCA11: "/clips/plates/pacific-ninebark.svg" };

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

export const resultHref = (list: string) => `/result?${new URLSearchParams({ state: HOME_STATE, list })}`;

/** A list I read as a raw data file, and the same list as a page people can read (docs/prep/STATE-LISTS-VERIFIED.csv). */
const READABLE_PAGE: Record<string, string> = { "https://www.cal-ipc.org/paf-csv/": "https://www.cal-ipc.org/plants/inventory/" };

/** The two kinds of list, each with a real California list to open. */
function listOf(b: DataBundle, kind: ListEntry["list_kind"]): { name: string; url: string } | null {
  const e = b.entries.find((x) => x.state === HOME_STATE && x.list_kind === kind);
  return e ? { name: e.list_name, url: READABLE_PAGE[e.source_url] ?? e.source_url } : null;
}

/** Every number, verdict, source and date on the home page, worked out from the data the checker uses. */
export function homeData() {
  const b = loadBundle();
  const stats = statsFor(b, pickerStates(loadStates()), todayISO()); // every state + DC (job 050 item 4, codex 050 round 2)
  const { name: stateName, plants: total } = stats[HOME_STATE];

  const lines = SAMPLE_GARDEN.split("\n");
  const sample = checkList(SAMPLE_GARDEN, HOME_STATE).items.map(({ v }, i) => {
    const tone = toneFor(v);
    return { name: lines[i], tone, says: tone === "other" ? RUNG_LABEL[v.rung](v.state, v.top) : SHORT[tone], why: v.entries.length ? listedOn(v) : notListed(v, b, stateName) };
  });

  const shop = DEMO_PLANTS.find((p) => p.slug === DEMO_SLUG)!;
  const { v, swaps } = checkList(shop.plant, HOME_STATE).items[0];
  const native = toneFor(v) === "law" ? swaps.find((s) => NATIVE_PLATES[s.symbol]) : undefined;
  return {
    stats, total, stateName, state: HOME_STATE, checkedOn: readWords(b.entries, b.as_of), isSample: b.is_sample, sample,
    lawList: listOf(b, "state_noxious"), adviceList: listOf(b, "state_invasive_advisory"),
    demo: {
      ...shop, icon: RUNG_ICON[v.rung], headline: RUNG_LABEL[v.rung](v.state, v.top),
      source: v.top && { name: v.top.list_name, readOn: formatAsOf(v.top.read_on ?? b.as_of) },
    },
    swap: native ? { name: cap(native.common), img: NATIVE_PLATES[native.symbol] } : null,
  };
}
