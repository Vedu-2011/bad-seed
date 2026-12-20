import { loadBundle, loadStates } from "@/lib/data";
import { stateName } from "@/lib/states";
import { formatAsOf } from "@/lib/copy";

export const metadata = { title: "How Bad Seed decides" };

export default function Method() {
  const b = loadBundle();
  const states = loadStates();
  const lists = new Set(b.entries.map((e) => `${e.state}|${e.list_name}`)).size;
  const saleBan = new Set(b.entries.filter((e) => e.legal_effect === "sale_ban" && e.sale_quote).map((e) => e.state));
  const missing = Object.entries(b.missing_lists ?? {}).sort(([a], [c]) => stateName(a).localeCompare(stateName(c)));
  return (
    <>
      <h1>How I decide</h1>
      <p>I match each plant name to one plant in the USDA PLANTS name list. My code makes the match and picks the words. AI never decides a verdict. If a name could be more than one plant, or I can't find it, I say “Can't tell” instead of guessing.</p>

      <h2>The words I use</h2>
      <ul>
        <li><strong>Banned from sale</strong>: only when the state's own law has a line that stops sales, and I quote that line. Right now that's {saleBan.size} {saleBan.size === 1 ? "state" : "states"}: {[...saleBan].map(stateName).sort().join(", ") || "none"}.</li>
        <li><strong>On the noxious weed list</strong>: a state or federal list that is law. Being on one doesn't always mean a shop can't sell it, so I don't say “banned” unless the law says so.</li>
        <li><strong>Depends on the variety</strong>: the list names only some kinds, like certain cultivars. I show which ones.</li>
        <li><strong>On the invasive list (advice, not a law)</strong>: a council or advisory list. It's good advice, but it is not a law.</li>
        <li><strong>Not on any list I check</strong>: none of my lists name it. That doesn't make it native or harmless.</li>
        <li><strong>Can't tell</strong>: I couldn't match the name to exactly one plant.</li>
      </ul>

      <h2 id="sources">Sources</h2>
      <p>{b.entries.length.toLocaleString("en-US")} list rows from {lists} lists: the federal noxious weed list (7 CFR 360.200) and lists for {states.length} states. Each row was read from the state's own page or law and keeps its link and date. Every verdict shows them. Data built {formatAsOf(b.as_of)}.</p>

      <h2>Lists I don't have yet</h2>
      {missing.length === 0 ? <p>None.</p> : (
        <ul>{missing.map(([st, ms]) => <li key={st}>{stateName(st)}: {ms.map((m) => `${m.kind === "invasive" ? "invasive council list" : "noxious weed list"} (${m.status.toLowerCase()})`).join("; ")}</li>)}</ul>
      )}

      <h2>Native swaps</h2>
      <p>Swaps come from USDA PLANTS: I only suggest a plant USDA lists as native to your state, and never one that is on your state's lists. USDA doesn't publish sun or soil needs, so I don't claim a swap fits your yard.</p>

      <h2>Limits</h2>
      <p>Lists change, and I may be behind. This is not legal advice. Check the linked source before you act.</p>
    </>
  );
}
