import { describe, expect, it } from "vitest";
import { loadBundle } from "../lib/data";
import { checkList } from "../lib/check";
import { nameCheck, chipOf } from "../lib/helper/facts";
import { newCtx, runTool } from "../lib/helper/tools";
import type { VerdictRow } from "../lib/helper/types";

// The chat may never say something the checker doesn't: the same plant in the same state has to come out the same both ways.
const bundle = loadBundle();
const names = new Map(bundle.taxa.map((t) => [t.usda_symbol, t]));
const real = bundle.entries.filter((e) => e.state !== "US");
/** Every 40th list row by common name, then the same plants in a state that isn't theirs, then names on no list. */
const picked = real.filter((_, i) => i % Math.floor(real.length / 220) === 0);
const states = [...new Set(real.map((e) => e.state))].sort();
const pairs: [string, string][] = [
  ...picked.map((e): [string, string] => [names.get(e.usda_symbol)!.common_names[0] ?? names.get(e.usda_symbol)!.accepted_name, e.state]),
  ...picked.filter((_, i) => i % 2 === 0).map((e, i): [string, string] => [names.get(e.usda_symbol)!.accepted_name, states[i % states.length]]),
  ...["lavender", "California poppy", "zzyzx madeupia", "ivy", "Burning bush", "Scotch broom"].flatMap((n) => ["CA", "OR", "OH", "NH", "TX"].map((s): [string, string] => [n, s])),
];

describe("the chat's check and the site's check agree", () => {
  it(`on ${pairs.length} plant and state pairs`, () => {
    expect(pairs.length).toBeGreaterThanOrEqual(300);
    const off: string[] = [];
    const rungs = new Set<string>();
    for (const [name, state] of pairs) {
      const site = checkList(name, state, nameCheck()).items.map((i) => i.v);
      for (const v of site) rungs.add(v.rung);
      const ctx = newCtx({ state, allowed: [], said: name, page: "", list: [] });
      runTool(ctx, "check_plants", { names: [name], state });
      const key = (v: { usda_symbol?: string | null; rung: string; state: string }) => `${v.usda_symbol ?? "-"} ${v.rung} ${v.state}`;
      if (JSON.stringify(ctx.verdicts.map(key)) !== JSON.stringify(site.map(key))) off.push(`${name} ${state}: chat ${ctx.verdicts.map(key)} | site ${site.map(key)}`);
      // The card on the screen is drawn from the same answer.
      const rows = ctx.blocks.flatMap((b): VerdictRow[] => (b.kind === "verdicts" ? b.rows : []));
      if (JSON.stringify(rows.map((r) => r.chip.words)) !== JSON.stringify(site.map((v) => chipOf(v).words))) off.push(`${name} ${state}: card differs`);
    }
    expect(off).toEqual([]);
    expect([...rungs]).toEqual(expect.arrayContaining(["BAN", "LAW", "VAR", "ADV", "NL", "CT"]));
  }, 60_000);
});
