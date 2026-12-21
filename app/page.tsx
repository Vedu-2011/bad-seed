import Link from "next/link";
import { loadBundle, STATES } from "@/lib/data";
import { indexFor } from "@/lib/match";
import { verdictFor } from "@/lib/verdict";
import { RUNG_LABEL, entryWords } from "@/lib/copy";
import { currentRows, todayISO } from "@/lib/dates";
import { Hero, type StateStat } from "@/components/design/Hero";
import { SeedCard, SeedCardStyles } from "@/components/design/SeedCard";
import { kindFor } from "@/components/design/seed-card-data";
import type { DataBundle, Verdict } from "@/lib/schema";
import type { NameIndex } from "@/lib/match";

const SAMPLE_LIST = "Burning bush\nButterfly bush 3 Gal.\nCalifornia poppy\nScotch broom";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-20" to "Dec 20, 2026" without time-zone shifts. Anything else is printed as it is. */
function prettyDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${MONTHS[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}` : iso;
}

/** Distinct plants and lists the checker uses for a state: that state's rows plus the federal list (the verdict function applies it everywhere). */
function statsFor(b: DataBundle): Record<string, StateStat> {
  const out: Record<string, StateStat> = {};
  const live = currentRows(b.entries, todayISO()); // rows past their end date don't count, as in the checker
  for (const [code, name] of Object.entries(STATES)) {
    const rows = live.filter((e) => e.state === code || e.state === "US");
    out[code] = { name, plants: new Set(rows.map((e) => e.usda_symbol)).size, lists: new Set(rows.map((e) => e.list_name)).size };
  }
  return out;
}

const PREVIEW_FIRST = "Scotch broom";
const flagged = (v: Verdict) => v.rung === "BAN" || v.rung === "LAW";
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** A real plant whose check in California really comes out on a law list, so the preview card is a real check, not a guess. */
function demoPlant(b: DataBundle, index: NameIndex): { plant: string; v: Verdict } {
  const first = verdictFor(PREVIEW_FIRST, "CA", b, index);
  if (flagged(first)) return { plant: PREVIEW_FIRST, v: first };
  const legal = new Set(b.entries.filter((e) => e.state === "CA" && e.list_kind === "state_noxious").map((e) => e.usda_symbol));
  for (const t of b.taxa) {
    if (!legal.has(t.usda_symbol) || !t.common_names[0]) continue;
    const plant = cap(t.common_names[0]);
    const v = verdictFor(plant, "CA", b, index);
    if (flagged(v)) return { plant, v };
  }
  return { plant: PREVIEW_FIRST, v: first };
}

export default function Home() {
  const b = loadBundle();
  const stats = statsFor(b);
  const { plant, v } = demoPlant(b, indexFor(b));
  return (
    <>
      <Hero stats={stats} defaultState="CA" defaultList={SAMPLE_LIST} checkedOn={prettyDate(b.as_of)} isSample={b.is_sample} />
      <section className="bleed onshop" aria-labelledby="onshop-h">
        <SeedCardStyles />
        <div className="onshop-copy">
          <h2 id="onshop-h">Shopping instead of pasting?</h2>
          <p className="lead">Open a plant page at a shop and click the icon. A card like this shows up on the page.</p>
          <p className="row">
            <Link className="btn" href="/extension">Get the extension</Link>
            <Link className="btn alt" href="/demo-shop">Try the demo shop</Link>
          </p>
        </div>
        <div className="onshop-card">
          <SeedCard
            kind={kindFor(v.result)}
            plant={plant}
            headline={RUNG_LABEL[v.rung](v.state, v.top)}
            reason={v.reason}
            notes={v.top ? [`${entryWords(v.top)}: ${v.top.list_name}`] : []}
            sample={b.is_sample}
          />
        </div>
      </section>
    </>
  );
}
