import fs from "node:fs";
import { loadBundle, loadIndex, loadStates } from "../lib/data";
import { compactBundle, expandBundle } from "../lib/ext-bundle";
import { indexFor, extensionNames, type NameOnly } from "../lib/match";
import { verdictFor } from "../lib/verdict";
import { shop } from "./shop-names";

/** Every common name of a listed plant where the site and the extension answer differently in these states. Split over files so they run at the same time. */
export function disagreements(states: string[]): { names: number; bad: string[] } {
  const bundle = loadBundle();
  const index = loadIndex();
  const other: NameOnly[] = JSON.parse(fs.readFileSync("public-data/live/names_other.json", "utf8"));
  const ext = expandBundle(JSON.stringify(compactBundle({ ...bundle, ...extensionNames(bundle, other, shop) }, {}))).bundle;
  const extIndex = indexFor(ext);
  const names = [...new Set(bundle.taxa.flatMap((t) => t.common_names))];
  const bad: string[] = [];
  for (const state of states) {
    if (!loadStates().includes(state)) throw new Error(`${state} is not a state the app offers`);
    for (const n of names) {
      const a = verdictFor(n, state, bundle, index).rung;
      const b = verdictFor(n, state, ext, extIndex).rung;
      if (a !== b) bad.push(`${state} ${n}: site ${a}, extension ${b}`);
    }
  }
  return { names: names.length, bad };
}
