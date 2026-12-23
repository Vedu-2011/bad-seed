import { loadBundle } from "@/lib/data";
import { countStates, offeredStates, stateName } from "@/lib/states";
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { HACCP_URL, ISCC_URL, formatAsOf } from "@/lib/copy";
import { CULTIVAR_LINE } from "@/lib/cultivars";
import { todayISO } from "@/lib/dates";
import { coverageFor } from "@/lib/stats";
import { EXPERTS, type ExpertNote } from "@/lib/experts";
import { PreloadFonts } from "@/components/design/PreloadFonts";
import s from "./method.module.css";

/** ck5's one held-out run (copied from _data/cracklehacks/tests/results/resolver-heldout.json). Only these numbers are quoted. */
const Benchmark = z.object({
  total: z.number(), right: z.number(), wrong: z.number(), cant_tell: z.number(),
  ai_enabled: z.boolean(), resolver_commit: z.string(), completed_at_utc: z.string(),
});
const BENCHMARK_FILE = "/benchmark/resolver-heldout.json";
function loadBenchmark() {
  return Benchmark.parse(JSON.parse(fs.readFileSync(path.join(process.cwd(), "public", BENCHMARK_FILE), "utf8")));
}

export const metadata = { title: "How Bad Seed decides" };

export default function Method() {
  const b = loadBundle();
  const states = offeredStates(b.entries); // every state with a list loaded, seed laws included
  const lists = new Set(b.entries.map((e) => `${e.state}|${e.list_name}`)).size;
  const saleBan = new Set(b.entries.filter((e) => e.legal_effect === "sale_ban" && e.sale_quote).map((e) => e.state));
  const bench = loadBenchmark();
  const missing = Object.entries(b.missing_lists ?? {}).sort(([a], [c]) => stateName(a).localeCompare(stateName(c)));
  const coverage = coverageFor(b, todayISO());
  const federalOnly = coverage.filter((c) => c.law + c.advice === 0);
  return (
    <>
      <PreloadFonts />
      <h1>How I decide</h1>
      <p>I match each plant name to one plant in the USDA PLANTS name list. My code makes the match and picks the words. AI never decides a verdict. If a name could be more than one plant, or I can't find it, I say “Can't tell” instead of guessing.</p>

      <h2>The words I use</h2>
      <ul>
        <li><strong>Banned from sale</strong>: only when the state's own law has a line that stops sales, and I quote that line. Right now that's {saleBan.size} {saleBan.size === 1 ? "state" : "states"}: {[...saleBan].map(stateName).sort().join(", ") || "none"}.</li>
        <li><strong>On the noxious weed list</strong>: a state or federal list that is law. Being on one doesn't always mean a shop can't sell it, so I don't say “banned” unless the law says so.</li>
        <li><strong>Depends on the variety</strong>: the list names only some kinds, like certain cultivars. I show which ones.</li>
        <li><strong>On the invasive list (advice, not a law)</strong>: a council or advisory list. It's good advice, but it is not a law.</li>
        <li><strong>Not on any list I check</strong>: none of my lists name it. That doesn't make it native or harmless.</li>
        <li><strong>Can't tell</strong>: I couldn't match the name to exactly one plant. If the name fits a few plants, I say what each one is in your state and let you pick.</li>
        <li><strong>Dates</strong>: when a list says a plant comes off it on a date, like Wisconsin's updated list, I show the date instead of a plain yes or no.</li>
        <li><strong>New Jersey</strong>: its new law (P.L. 2025, c.290) phases in sale and growing limits, with exceptions. I haven't matched the start dates to the law yet, so I only say a plant is on New Jersey's invasive plant list and link the <a href="https://www.nj.gov/agriculture/divisions/pi/prog/InvasivePlants.shtml" target="_blank" rel="noreferrer">state's page</a>. I don't offer a report for these.</li>
        <li><strong>Seed laws</strong>: some states list a plant only as a weed seed in seed sold for planting. That's about seed purity, so it never flags a live plant. I mention it in the answer.</li>
        <li><strong>Named varieties</strong>: {CULTIVAR_LINE} I keep a short list of official cultivar assessments for that. None of the ones I have shows a cultivar is sterile and easy to tell apart, so right now a variety I know, or one your listing puts in quotes, gets its plant's answer. If a trade name is new to me, I check the plant type in the title instead, and say “Depends on the variety” when a list names that plant.</li>
        <li><strong>Named exemptions</strong>: if a list exempts a variety by name, like Pennsylvania's ‘Fine Line’ buckthorn, and your listing names it, that row doesn't count.</li>
      </ul>

      <h2 id="accuracy">How often I read the name right</h2>
      <p>I tested the name reader on {bench.total} made-up shop titles it had never seen. It got <strong>{bench.right} right, {bench.wrong} wrong</strong>, and said “Can't tell” on {bench.cant_tell}. I tuned it on a different set of made-up titles first, so I don't count that set: a score on names I tuned on looks better than it really is.</p>
      <p>That was one run on {formatAsOf(bench.completed_at_utc.slice(0, 10))} of the shop-audit name reader, with AI {bench.ai_enabled ? "on" : "off"} (commit {bench.resolver_commit.slice(0, 7)}). The paste box and the extension use their own matcher on the same USDA name list, and this test didn't score it. It also doesn't measure real shop pages or whether each state's answer is right. <a href={BENCHMARK_FILE}>The scores as JSON</a>.</p>

      <h2 id="not-a-guarantee">A clean result is not a guarantee</h2>
      <p>A list check only knows the plant's name. It can't see bugs, snails or weed seeds riding along in the pot or the soil. Dr. Samuel Chan, an invasive species specialist at Oregon State University Sea Grant, told me lists “are only fully effective as part of a layered biosecurity defense.” So every clean result says this too.</p>
      <ul className={s.links}>
        <li><a href={HACCP_URL} target="_blank" rel="noreferrer">How the U.S. Fish and Wildlife Service plans for hitchhikers (HACCP)</a></li>
        <li><a href={ISCC_URL} target="_blank" rel="noreferrer">California's invasive species list (ISCC)</a></li>
      </ul>

      <h2 id="experts">What experts told me, and what I changed</h2>
      <p>I emailed people who study invasive plants and asked them to check my thinking. These are their points and what I changed because of them. Where I haven't built it yet, I say so. They don't endorse Bad Seed, and any mistakes are mine.</p>
      {EXPERTS.map((x) => <ExpertBlock key={x.id} x={x} />)}

      <h2 id="sources">Sources</h2>
      <p>{b.entries.length.toLocaleString("en-US")} list rows from {lists} lists: the federal noxious weed list (7 CFR 360.200) and lists for {countStates(states)}. Each row was read from the state's own page or law and keeps its link and date. Every answer that a list flags shows its row with that link and date. “Not on any list” and “Can't tell” answers have no row to show. Data built {formatAsOf(b.as_of)}.</p>

      <h2 id="coverage">What I check in each state</h2>
      <p>I check the federal list everywhere. {federalOnly.length === 0 ? "Every state has a list of its own too." : `${federalOnly.map((c) => c.name).join(" and ")} ${federalOnly.length === 1 ? "gets" : "get"} the federal list only, because I haven't loaded ${federalOnly.length === 1 ? "its" : "their"} own lists yet.`} Seed laws aren't counted here.</p>
      <details className={s.coverage}>
        <summary>See all {countStates(coverage.map((c) => c.code))}</summary>
        <table>
          <thead><tr><th scope="col">State</th><th scope="col">Law lists</th><th scope="col">Advice lists</th><th scope="col">Plants flagged</th></tr></thead>
          <tbody>{coverage.map((c) => (
            <tr key={c.code}><th scope="row">{c.name}{c.law + c.advice === 0 && <small>federal list only</small>}</th><td>{c.law}</td><td>{c.advice}</td><td>{c.plants}</td></tr>
          ))}</tbody>
        </table>
      </details>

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

function ExpertBlock({ x }: { x: ExpertNote }) {
  return (
    <section className={s.expert} aria-labelledby={`expert-${x.id}`}>
      <h3 id={`expert-${x.id}`}>{x.who}</h3>
      <p className={s.who}>{x.role}</p>
      {x.quote && <blockquote>“{x.quote}”</blockquote>}
      {x.said && <p>{x.said}</p>}
      <p><strong>{x.notYet ? "Not in the app yet:" : "What I changed:"}</strong> {x.changed}</p>
      {x.link && <p><a className={s.tap} href={x.link.url} target="_blank" rel="noreferrer">{x.link.label}</a></p>}
    </section>
  );
}
