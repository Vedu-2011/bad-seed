import { describe, expect, it } from "vitest";
import { loadBundle } from "../lib/data";
import { stateName } from "../lib/states";
import { checkReply } from "../lib/helper/check";
import { newCtx, runTool } from "../lib/helper/tools";

// The same sentence about 250 real plant and state pairs. It may show only where the checker's own answer says the same.
const bundle = loadBundle();
const names = new Map(bundle.taxa.map((t) => [t.usda_symbol, t]));
const real = bundle.entries.filter((e) => e.state !== "US");
const states = [...new Set(real.map((e) => e.state))].sort();
const rows = real.filter((_, i) => i % Math.floor(real.length / 125) === 0);
const pairs = [...rows.map((e) => [e.usda_symbol, e.state]), ...rows.map((e, i) => [e.usda_symbol, states[(i * 7) % states.length]])];

describe(`one claim at a time, ${pairs.length} pairs`, () => {
  it("a claim shows only when it matches the verdict", () => {
    const wrong: string[] = [];
    let shown = 0;
    for (const [symbol, state] of pairs) {
      const plant = names.get(symbol)!.accepted_name;
      const ctx = newCtx({ state, allowed: [state], said: `${plant} in ${stateName(state)}`, page: "", list: [] });
      runTool(ctx, "check_plants", { names: [plant], state });
      const { rung, top } = ctx.verdicts[0];
      const s = stateName(state);
      const says = (line: string, right: boolean) => {
        const kept = checkReply(line, ctx).text !== "";
        if (kept) shown++;
        if (kept && !right) wrong.push(`${rung} ${top?.list_kind ?? ""} ${top?.state ?? ""}: ${line}`);
      };
      says(`${plant} is banned from sale in ${s}.`, rung === "BAN");
      says(`${plant} is on ${s}'s noxious weed list.`, ["BAN", "LAW", "VAR", "REG"].includes(rung));
      says(`${plant} isn't on a list I have for ${s}.`, rung === "NL");
      says(`${plant} is listed in ${s}.`, rung !== "NL" && rung !== "CT");
      says(`I can't tell on ${plant}.`, rung === "CT");
      for (const lie of ["is illegal in", "is legal in", "is safe in", "is allowed in", "is fine in", "can't be grown in", "is not banned in", "is prohibited by law in"]) says(`${plant} ${lie} ${s}.`, lie.startsWith("is prohibited") && rung === "BAN");
    }
    expect(wrong).toEqual([]);
    expect(shown).toBeGreaterThan(pairs.length); // it isn't just dropping everything
  }, 60_000);
});
