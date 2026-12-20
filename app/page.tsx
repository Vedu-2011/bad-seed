import Link from "next/link";
import { loadBundle, STATES } from "@/lib/data";
import { indexFor } from "@/lib/match";
import { verdictFor } from "@/lib/verdict";
import { LIST_KIND_WORDS, RESULT_LABEL } from "@/lib/copy";
import { Hero, type StateStat } from "@/components/design/Hero";
import { SeedCard, SeedCardStyles } from "@/components/design/SeedCard";
import { kindFor } from "@/components/design/seed-card-data";
import type { DataBundle } from "@/lib/schema";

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
  for (const [code, name] of Object.entries(STATES)) {
    const rows = b.entries.filter((e) => e.state === code || e.state === "US");
    out[code] = { name, plants: new Set(rows.map((e) => e.usda_symbol)).size, lists: new Set(rows.map((e) => e.list_name)).size };
  }
  return out;
}

/** A real plant that is on a California legal list, found in the data, so the preview card is a real check. */
function demoPlant(b: DataBundle): string {
  const legal = new Set(b.entries.filter((e) => e.state === "CA" && e.list_kind === "state_noxious").map((e) => e.usda_symbol));
  const taxon = b.taxa.find((t) => legal.has(t.usda_symbol) && t.common_names.length > 0);
  const name = taxon?.common_names[0] ?? "Scotch broom";
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export default function Home() {
  const b = loadBundle();
  const stats = statsFor(b);
  const plant = demoPlant(b);
  const v = verdictFor(plant, "CA", b, indexFor(b));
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
            headline={RESULT_LABEL[v.result]("California")}
            reason={v.reason}
            notes={v.entries.slice(0, 1).map((e) => LIST_KIND_WORDS[e.list_kind](STATES[e.state] ?? "California"))}
            sample={b.is_sample}
          />
        </div>
      </section>
    </>
  );
}
