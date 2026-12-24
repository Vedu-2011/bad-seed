import { loadBundle, loadStates } from "@/lib/data";
import { pickerStates } from "@/lib/states";
import { indexFor } from "@/lib/match";
import { verdictFor } from "@/lib/verdict";
import { checkList } from "@/lib/check";
import { RUNG_ICON, RUNG_LABEL, adviceList, entryWords, toneOf } from "@/lib/copy";
import { chipWords, todayISO } from "@/lib/dates";
import { splitFor, statsFor } from "@/lib/stats";
import { kindFor } from "@/components/design/seed-card-data";
import type { DataBundle, Verdict } from "@/lib/schema";
import type { NameIndex } from "@/lib/match";

const HOME_STATE = "CA";
const PREVIEW_FIRST = "Scotch broom";
/** The native plant I have an old drawing of. */
export const PICTURED_NATIVE = "western azalea";
const flagged = (v: Verdict) => v.rung === "BAN" || v.rung === "LAW";
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Plants I have an old drawing of. The first one leads the packets. Law or advice on each packet comes from a real check, never from here. */
const PLATES = [
  ["Foxglove", "foxglove"], ["Scotch broom", "scotch-broom"], ["Giant reed", "giant-reed"], ["Yellow flag iris", "yellow-flag-iris"],
  ["English ivy", "english-ivy"], ["Gorse", "gorse"], ["English holly", "english-holly"], ["Fennel", "fennel"],
] as const;

/** A real plant whose check in California really comes out on a law list, so the preview card is a real check, not a guess. */
function demoPlant(b: DataBundle, index: NameIndex): { plant: string; v: Verdict } {
  const first = verdictFor(PREVIEW_FIRST, HOME_STATE, b, index);
  if (flagged(first)) return { plant: PREVIEW_FIRST, v: first };
  const legal = new Set(b.entries.filter((e) => e.state === HOME_STATE && e.list_kind === "state_noxious").map((e) => e.usda_symbol));
  for (const t of b.taxa) {
    if (!legal.has(t.usda_symbol) || !t.common_names[0]) continue;
    const plant = cap(t.common_names[0]);
    const v = verdictFor(plant, HOME_STATE, b, index);
    if (flagged(v)) return { plant, v };
  }
  return { plant: PREVIEW_FIRST, v: first };
}

export const resultHref = (list: string) => `/result?${new URLSearchParams({ state: HOME_STATE, list })}`;

/** The list behind "Try a sample garden", also filled in on the full form. Real plants, the flagged one first; the check itself is a normal one. */
export const SAMPLE_GARDEN = "Scotch broom\nButterfly bush 3 Gal.\nCalifornia poppy\nBurning bush";
export const sampleGardenHref = resultHref(SAMPLE_GARDEN);

/** Every number, verdict and link on the home page, worked out from the data the checker uses. */
export function homeData() {
  const b = loadBundle();
  const today = todayISO();
  const stats = statsFor(b, pickerStates(loadStates()), today); // every state + DC (job 050 item 4, codex 050 round 2)
  const total = stats[HOME_STATE].plants;
  const index = indexFor(b);
  const { plant, v } = demoPlant(b, index);
  const packets = PLATES.map(([name, file]) => ({ name, file, v: verdictFor(name, HOME_STATE, b, index) }))
    .filter((p) => flagged(p.v) || p.v.rung === "ADV")
    .map((p) => ({ name: p.name, file: p.file, law: flagged(p.v), reason: p.v.reason, words: flagged(p.v) ? "Law: noxious weed list" : p.v.top?.watch ? `Advice: ${adviceList(p.v.top)}` : "Advice: invasive plant list", href: resultHref(p.name) }));
  /** The sample button's answers: the normal check of the sample garden, in the result page's own words. */
  const sample = checkList(SAMPLE_GARDEN, HOME_STATE).items.map(({ v: a }) => ({ name: cap(a.input_text), words: chipWords(a, today), icon: RUNG_ICON[a.rung], tone: toneOf(a) }));
  /** What to plant instead of each flagged plant in the sample garden: one of the checker's own swaps. The plant drawn further down the page gets the swap drawn with it. */
  const instead = Object.fromEntries(checkList(SAMPLE_GARDEN, HOME_STATE).items.flatMap(({ v: a, swaps }) => {
    const pictured = a.input_text === plant ? swaps?.find((s) => s.common.toLowerCase() === PICTURED_NATIVE) : undefined;
    const pick = pictured ?? swaps?.[0];
    return pick ? [[cap(a.input_text), cap(pick.common)]] : [];
  }));
  return {
    instead, sample, stats, total, ...splitFor(b, HOME_STATE, today), stateName: stats[HOME_STATE].name, state: HOME_STATE,
    checkedOn: stats[HOME_STATE].checked, isSample: b.is_sample, packets,
    demo: {
      plant, href: resultHref(plant), kind: kindFor(v.result), headline: RUNG_LABEL[v.rung](v.state, v.top), reason: v.reason,
      notes: v.top ? [`${entryWords(v.top)}: ${v.top.list_name}`] : [], source: v.top, plate: PLATES.find(([n]) => n === plant)?.[1],
      swaps: checkList(plant, HOME_STATE).items[0]?.swaps ?? [],
    },
  };
}
