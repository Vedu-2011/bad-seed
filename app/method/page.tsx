import { pageMeta } from "@/lib/site";
import { loadBundle } from "@/lib/data";
import { countStates, offeredStates, stateName } from "@/lib/states";
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { HACCP_URL, ISCC_URL, formatAsOf, missingFor, missingWhy, readWords } from "@/lib/copy";
import { CULTIVAR_LINE } from "@/lib/cultivars";
import { todayISO } from "@/lib/dates";
import { caLawSplit, coverageFor, splitFor } from "@/lib/stats";
import { EXPERTS, type ExpertNote } from "@/lib/experts";
import { EVIDENCE, EVIDENCE_OPENED } from "@/lib/evidence";
import { AUDIT } from "@/lib/audit";
import { PreloadFonts } from "@/components/design/PreloadFonts";
import s from "./method.module.css";

/** Blind runs copied from _data/cracklehacks/tests/results/*.json (aggregate fields only). Only these numbers are quoted. */
const Benchmark = z.object({
  total: z.number(), right: z.number(), wrong: z.number(), cant_tell: z.number(),
  ai_enabled: z.boolean(), resolver_commit: z.string(), completed_at_utc: z.string(),
});
const BENCHMARK_FILE = "/benchmark/resolver-heldout.json";
const BENCHMARK_FILES = {
  v1Rules: BENCHMARK_FILE,
  v1Ai: "/benchmark/resolver-ai-heldout.json",
  sealedRules: "/benchmark/resolver-frozen-sealed-v2.json",
  sealedAi: "/benchmark/resolver-ai-sealed-v2.json",
} as const;
function loadBenchmark(file: string = BENCHMARK_FILE) {
  return Benchmark.parse(JSON.parse(fs.readFileSync(path.join(process.cwd(), "public", file), "utf8")));
}

type Score = z.infer<typeof Benchmark>;

/** The readers on this site and in the extension, scored by scripts/score-app-reader.mjs (totals only). tests/app-reader-score.test.ts fails if the reader changes and these files don't. */
const Totals = z.object({ total: z.number(), expected_resolvable: z.number(), right: z.number(), wrong: z.number(), cant_tell: z.number() });
const AppScore = z.object({ paste_box: Totals, extension: Totals, reader_commit: z.string(), completed_at_utc: z.string() });
const APP_FILES = { dev: "/benchmark/app-dev.json", set1: "/benchmark/app-heldout.json" } as const;
const loadAppScore = (file: string) => AppScore.parse(JSON.parse(fs.readFileSync(path.join(process.cwd(), "public", file), "utf8")));
/** One run on real shop titles, scored by scripts/benchmark/shop-titles (its README has the plan and the limits). */
const RealTotals = z.object({ total: z.number(), right: z.number(), wrong: z.number(), cant_tell: z.number(), missed_resolvable: z.number() });
const RealTitles = z.object({ app_reader: RealTotals, extension_reader: RealTotals, titles_that_name_no_single_plant: z.number() });
const REAL_FILE = "/benchmark/shop-titles.json";
const REAL_PLAN_URL = "https://github.com/Vedu-2011/bad-seed/blob/main/scripts/benchmark/shop-titles/README.md";
const loadRealTitles = () => RealTitles.parse(JSON.parse(fs.readFileSync(path.join(process.cwd(), "public", REAL_FILE), "utf8")));
/** The same titles after I worked on the reader: half to work on, half kept shut, each scored beside the older reader (score_half.py). */
const HalfTotals = z.object({ right: z.number(), wrong: z.number(), cant_tell: z.number(), range_95: z.object({ right: z.tuple([z.number(), z.number()]), wrong: z.tuple([z.number(), z.number()]) }) });
const HalfReader = z.object({ before: HalfTotals, after: HalfTotals });
const Half = z.object({ titles: z.number(), titles_that_name_no_single_plant: z.number(), scored_at_utc: z.string(), paste_box: HalfReader, extension: HalfReader });
const HALVES_FILE = "/benchmark/shop-titles-halves.json";
const loadShutHalf = () => z.object({ held_out_2: Half }).parse(JSON.parse(fs.readFileSync(path.join(process.cwd(), "public", HALVES_FILE), "utf8"))).held_out_2;
/** 200 new shop titles, sealed before I finished the reader. The baselines and the finished reader each ran once (scripts/benchmark/fresh-200). */
const FreshTotals = z.object({ total: z.number(), right: z.number(), variety: z.number(), wrong: z.number(), cant_tell: z.number(), range_95_by_title: z.object({ right: z.tuple([z.number(), z.number()]), wrong: z.tuple([z.number(), z.number()]) }) });
const FreshReader = z.object({ plants: FreshTotals.extend({ of_wrong: z.object({ genus_only: z.number(), not_in_the_usda_list: z.number() }) }), goods: z.object({ total: z.number(), wrong: z.number() }), plants_never_run_by_my_readers: FreshTotals });
const FRESH_FILES = { before: "/benchmark/fresh-200-baselines.json", after: "/benchmark/fresh-200-after.json" } as const;
const FRESH_PLAN_URL = "https://github.com/Vedu-2011/bad-seed/blob/main/scripts/benchmark/fresh-200/README.md";
const loadFresh = () => {
  const read = (file: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), "public", file), "utf8"));
  const before = z.object({ readers: z.object({ live_paste_box: FreshReader, live_extension_title_only: FreshReader, plain_claude: FreshReader }) }).parse(read(FRESH_FILES.before)).readers;
  const after = z.object({ reader_commit: z.string(), run_started_at_utc: z.string(), readers: z.object({ paste_box: FreshReader.extend({ split_into_several_plants: z.number() }), extension_title_only: FreshReader }) }).parse(read(FRESH_FILES.after));
  return { ...after, before };
};
const range = ([low, high]: [number, number]) => `${Math.round(low * 100)}–${Math.round(high * 100)}%`;
const count = (n: number, one: string, many: string) => `${n === 0 ? "no" : n === 1 ? "one" : n} ${n === 1 ? one : many}`;
/** What the AI step changed on a set, read from the two score files. */
function aiEffect(rules: Score, ai: Score) {
  const right = ai.right - rules.right;
  const wrong = ai.wrong - rules.wrong;
  return { right, wrong, words: right === 0 && wrong === 0 ? "No change." : `${right} more right, ${wrong} more wrong.` };
}

export const metadata = pageMeta({
  path: "/method",
  title: "How Bad Seed decides",
  description: "Where the plant lists come from, how a name is matched, how often the check was right in my tests, and what it can miss.",
});

export default function Method() {
  const b = loadBundle();
  const states = offeredStates(b.entries); // every state with a list loaded, seed laws included
  const lists = new Set(b.entries.map((e) => `${e.state}|${e.list_name}`)).size;
  const undated = b.entries.filter((e) => e.as_of === "not printed").length;
  const saleBan = new Set(b.entries.filter((e) => e.legal_effect === "sale_ban" && e.sale_quote).map((e) => e.state));
  const bench = loadBenchmark();
  const v1Ai = loadBenchmark(BENCHMARK_FILES.v1Ai);
  const sealedRules = loadBenchmark(BENCHMARK_FILES.sealedRules);
  const sealedAi = loadBenchmark(BENCHMARK_FILES.sealedAi);
  const [appDev, appSet1] = [loadAppScore(APP_FILES.dev), loadAppScore(APP_FILES.set1)];
  const real = loadRealTitles();
  const shut = loadShutHalf();
  const fresh = loadFresh();
  const freshBox = fresh.readers.paste_box;
  const claude = fresh.before.plain_claude;
  const neverRun = freshBox.plants_never_run_by_my_readers;
  const [onSet1, onSet2] = [aiEffect(bench, v1Ai), aiEffect(sealedRules, sealedAi)];
  const missing = Object.keys(b.missing_lists ?? {}).map((st) => [st, missingFor(b, st)] as const).filter(([, ms]) => ms.length > 0).sort(([a], [c]) => stateName(a).localeCompare(stateName(c)));
  const coverage = coverageFor(b, todayISO());
  const split = splitFor(b, "CA", todayISO());
  const caSplit = caLawSplit(b, todayISO());
  const federalOnly = coverage.filter((c) => c.law + c.advice === 0);
  return (
    <>
      <PreloadFonts />
      <h1>How I decide</h1>
      <p>I match each plant name to one plant, using the USDA PLANTS name list. A few plants on the lists have no USDA page, so I use the list's own name for those. My code makes the match and picks the words. AI never decides a verdict. If I see that a name fits more than one plant, or I can't find it, I say “Can't tell” instead of guessing.</p>

      <h2>The words I use</h2>
      <ul>
        <li><strong>Banned from sale</strong>: only when I have a quoted line that bars or limits sales, from the state's rule or an official page about it, and I show that line. Right now that's {saleBan.size} {saleBan.size === 1 ? "state" : "states"}: {[...saleBan].map(stateName).sort().join(", ") || "none"}.</li>
        <li><strong>On the noxious weed list</strong>: a state or federal list that is law. Being on one doesn't always mean a shop can't sell it, so I don't say “banned” without a quoted line.</li>
        <li><strong>Depends on the variety</strong>: the list names only some kinds, like certain cultivars. I show which ones.</li>
        <li><strong>On the invasive list (advice, not a law)</strong>: a council or advisory list. It's good advice, but it is not a law. Indiana's page also says when a state rule covers a plant. I haven't read those rules myself, so the card tells you to check.</li>
        <li><strong>California's number</strong>: of the {caSplit.law + caSplit.noLine} plants I count there, {caSplit.law} are on a law list, the state's own or the federal one. The other {caSplit.noLine} have no line of their own on a law list. Sometimes a law list has a line for a plant's species or whole genus instead, and then I show that law list. {caSplit.ratingsOnly} of the {caSplit.noLine} are there only because of the state agriculture department's own weed ratings. “Advice” is a soft word for a state agency's rating, but the department says its ratings “<a href="https://www.cdfa.ca.gov/plant/ipc/encycloweedia/winfo_weedratings.html" target="_blank" rel="noreferrer">are not laws, but are policy guidelines</a>.” It also says A-rated pests “are prohibited from entering the state.”</li>
        <li><strong>On California's invasive plant watch list (advice, not a law)</strong>: Cal-IPC keeps California's invasive plant list and a watch list with it. It says watch plants “are not currently invasive in California” but are at high risk of becoming invasive. I still show them, but I don't count the {split.watchOnly} plants that are only named there in the number on my home page. Some other states' lists have watch plants too. I haven't split those out yet, so they still say “invasive list”.</li>
        <li><strong>Not on any list I check</strong>: none of the list rows I loaded name it. My lists aren't complete (see <a href="#sources">Sources</a>), and it doesn't mean the plant is native or harmless.</li>
        <li><strong>I only have the federal list</strong>: the federal list doesn't name it, and I don't have your state's own lists yet. So I can't say more than that.</li>
        <li><strong>Can't tell</strong>: I couldn't match the name to exactly one plant. If the name fits a few plants, I say what each one is in your state and let you pick.</li>
        <li><strong>Dates</strong>: when a list says a plant comes off it on a date, like Wisconsin's updated list, I show the date next to the answer.</li>
        <li><strong>New Jersey</strong>: its new law (P.L. 2025, c.290) phases in sale and growing limits, with exceptions. I haven't matched the start dates to the law yet, so I only say a plant is on New Jersey's invasive plant list and link the <a href="https://www.nj.gov/agriculture/divisions/pi/prog/InvasivePlants.shtml" target="_blank" rel="noreferrer">state's page</a>. I don't offer a report for these.</li>
        <li><strong>Seed laws</strong>: some states list a plant only as a weed seed in seed sold for planting. That's about seed purity, so it never flags a live plant. I mention it in the answer.</li>
        <li><strong>Named varieties</strong>: {CULTIVAR_LINE} Some law lists leave varieties out without naming them, like Wisconsin's burning bush. If your listing names a variety one of those lists may leave out, I say “Depends on the variety”. I keep a short list of official cultivar assessments. None of the ones I have shows a cultivar is sterile and easy to tell apart, so right now a variety I know, or one your listing puts in quotes, gets its plant's answer, unless the list leaves it out. If a trade name is new to me, I check the plant type in the title instead, and say “Depends on the variety” when a law list names that plant.</li>
        <li><strong>Named exemptions</strong>: if a list exempts a variety by name, like Pennsylvania's ‘Fine Line’ buckthorn, and your listing names it, that row doesn't count.</li>
      </ul>

      <h2 id="count">Where the {split.own + split.federalOnly} comes from</h2>
      <p>The home page counts the plants on a noxious or invasive plant list in California:</p>
      <div className={s.count}>
        <p><strong>{split.own}</strong> <span>are on California's own lists.</span></p>
        <p><strong>+ {split.federalOnly}</strong> <span>more count because of the federal list.</span></p>
        <p className={s.total}><strong>{split.own + split.federalOnly}</strong> <span>in all.</span></p>
      </div>
      <p>I left out {split.watchOnly} plants that are only named on a watch list. <a href="/#my-list">Not in California? Pick your state</a>.</p>

      <h2 id="accuracy">How often I read the name right</h2>
      <p>Two programs read plant names here. One is in the paste box and the extension, the parts you use. The other did my shop audit. I tested both on made-up shop titles, {appSet1.paste_box.total} in each set. I also tested the paste box and the extension on real ones, {real.app_reader.total} at first and then {freshBox.plants.total} new ones.</p>

      <h3>The paste box and the extension</h3>
      <p><strong>{freshBox.plants.total} new real titles, the reader you use now:</strong> on {formatAsOf(todayISO(new Date(fresh.run_started_at_utc)))} I ran the finished reader once on {freshBox.plants.total} plant titles from real shops. They were picked and sealed before I finished it. This is my best test so far. Its fairest part is the {neverRun.total} titles no version had run on.</p>
      <table className={s.scores}>
        <thead><tr><th scope="col">The {freshBox.plants.total} new titles</th><th scope="col">Right</th><th scope="col">Wrong</th><th scope="col">Can't tell</th></tr></thead>
        {([["Paste box", fresh.before.live_paste_box.plants, freshBox.plants], ["Extension, from the title alone", fresh.before.live_extension_title_only.plants, fresh.readers.extension_title_only.plants]] as const).map(([who, before, now]) => (
          <tbody key={who}>
            <tr><th scope="rowgroup" colSpan={4}>{who}<small>Now: right {range(now.range_95_by_title.right)}, wrong {range(now.range_95_by_title.wrong)} (95% ranges)</small></th></tr>
            {([["Before", before], ["Now", now]] as const).map(([when, t]) => (
              <tr key={when}><th scope="row">{when}</th><td>{t.right}</td><td>{t.wrong}</td><td>{t.cant_tell}</td></tr>
            ))}
          </tbody>
        ))}
        <tbody>
          <tr><th scope="rowgroup" colSpan={4}>Plain Claude, for comparison<small>Asked which plant each title sells, or to say it can't tell</small></th></tr>
          <tr><th scope="row">Claude Opus 5.6</th><td>{claude.plants.right}</td><td>{claude.plants.wrong}</td><td>{claude.plants.cant_tell}</td></tr>
        </tbody>
      </table>
      <p>“Before” is the reader that was live when I picked these titles. It's newer than the “Before” in my second test. The table leaves out answers with the right species but another variety: {freshBox.plants.variety} for each of my readers now, and {claude.plants.variety} for Claude. My second test counted those as wrong. Counted that way, each of my readers has {freshBox.plants.wrong + freshBox.plants.variety} wrong here and Claude has {claude.plants.wrong + claude.plants.variety}.</p>
      <p>Claude knows far more plant names than my reader does, and my reader still misses most of these plants. Claude also got {claude.plants.wrong} wrong: {claude.plants.wrong - claude.plants.of_wrong.genus_only - claude.plants.of_wrong.not_in_the_usda_list} were a different plant, {claude.plants.of_wrong.genus_only} gave only the genus, and {claude.plants.of_wrong.not_in_the_usda_list} gave a name the USDA list doesn't have, which can be a newer name. It named a plant for {claude.goods.wrong} of {claude.goods.total} things that aren't plants, like tools and soil. A wrong name here can turn into a wrong answer about a law, so I would rather miss a plant than guess.</p>
      <p>When my reader gave one answer, it was never a different plant. But the paste box split {freshBox.split_into_several_plants} of the {freshBox.plants.total + freshBox.goods.total} titles into several plants. I count those as “Can't tell”, and some of the parts may name the wrong plant. For example, it reads “Mint, Apple” as mint and an apple tree.</p>
      <p>The limits: an earlier version had already run on {freshBox.plants.total - neverRun.total} of these titles while I was building, and I had checked its answers against the shops' text. On the other {neverRun.total}, the paste box now gets {neverRun.right} right and {neverRun.wrong} wrong, and says “Can't tell” on {neverRun.cant_tell}. Code took each correct answer from the scientific name in the shop's own text, and no botanist checked them. Only listings that print one could be picked, so this isn't every title you'll meet. Half were picked because the plant is on a list. All of them come from 8 shops, and titles from one shop are alike, so the ranges should be wider than I show.</p>
      <p><strong>Real titles, first test:</strong> on December 23 I ran an older reader once on {real.app_reader.total} titles from real plant and seed shops. The paste box got <strong>{real.app_reader.right} right, {real.app_reader.wrong} wrong</strong>, and said “Can't tell” on {real.app_reader.cant_tell}. The extension got {real.extension_reader.right} right, {real.extension_reader.wrong} wrong and {real.extension_reader.cant_tell} “Can't tell” from the title alone. AI wrote the answers, and no botanist checked them. Half the titles were picked because the shop's text names a listed plant.</p>
      <p><strong>Real titles, second test:</strong> I split those titles in two. I worked on one half and kept the other {shut.titles} shut. On December 24 I ran the older reader and a newer one on the shut half.</p>
      <table className={s.scores}>
        <thead><tr><th scope="col">The {shut.titles} shut titles</th><th scope="col">Right</th><th scope="col">Wrong</th><th scope="col">Can't tell</th></tr></thead>
        {([["Paste box", shut.paste_box], ["Extension", shut.extension]] as const).map(([who, r]) => (
          <tbody key={who}>
            <tr><th scope="rowgroup" colSpan={4}>{who}<small>After: right {range(r.after.range_95.right)}, wrong {range(r.after.range_95.wrong)} (95% ranges)</small></th></tr>
            {([["Before", r.before], ["After", r.after]] as const).map(([when, t]) => (
              <tr key={when}><th scope="row">{when}</th><td>{t.right}</td><td>{t.wrong}</td><td>{t.cant_tell}</td></tr>
            ))}
          </tbody>
        ))}
      </table>
      <p>This is the second time I scored that half. The first was for an earlier try that never went live. I built this reader partly from it, and I knew what kind of mistakes to expect, but not the titles. So it's a weaker test than titles nobody has scored. {shut.titles_that_name_no_single_plant} of the {shut.titles} don't name one plant, so “Can't tell” is right for those.</p>
      <p>After the score was saved, I opened the {shut.paste_box.after.wrong} wrong titles. One is the right plant under another scientific name. The other is the right species, but the reader named a variety the answer doesn't have. Both still count as wrong. Neither one changed what the app tells you in any state. I then fixed the rules behind both, which is why I needed the new titles above.</p>
      <p><strong>Made-up titles:</strong></p>
      <table className={s.scores}>
        <thead><tr><th scope="col">Titles</th><th scope="col">Right</th><th scope="col">Wrong</th><th scope="col">Can't tell</th></tr></thead>
        {([["Practice titles", "I tuned on these, so this is not a fair test", appDev], ["Set 1", "I had already seen the audit reader's mistakes on it, so this is not a clean test", appSet1]] as const).map(([name, note, score]) => (
          <tbody key={name}>
            <tr><th scope="rowgroup" colSpan={4}>{name}<small>{note}</small></th></tr>
            {([["Paste box", score.paste_box], ["Extension", score.extension]] as const).map(([who, t]) => (
              <tr key={who}><th scope="row">{who}</th><td>{t.right}</td><td>{t.wrong}</td><td>{t.cant_tell}</td></tr>
            ))}
          </tbody>
        ))}
      </table>
      <p>In each set, {appSet1.paste_box.total - appSet1.paste_box.expected_resolvable} titles don't name one plant, so “Can't tell” is the right answer for those. On the rest it means I missed the plant. All {appSet1.paste_box.wrong} wrong answers on set 1 are the right plant under an older Latin name, like Japanese knotweed. My answer key uses the newer name, so I count them as wrong. I would rather say “Can't tell” than give you the wrong plant. I ran this on {formatAsOf(todayISO(new Date(appSet1.completed_at_utc)))} (commit {appSet1.reader_commit.slice(0, 7)}). I have not run the paste box or the extension on set 2, the sealed set below, so they have no clean score on made-up titles. The scores as JSON:</p>
      <ul className={s.links}>
        <li><a href={FRESH_FILES.after}>new real titles, the reader you use now</a></li>
        <li><a href={FRESH_FILES.before}>new real titles, the older reader and plain Claude</a></li>
        <li><a href={FRESH_PLAN_URL} target="_blank" rel="noreferrer">how I ran the new titles, with the limits</a></li>
        <li><a href={APP_FILES.dev}>practice titles</a></li>
        <li><a href={APP_FILES.set1}>set 1, paste box and extension</a></li>
        <li><a href={REAL_FILE}>real titles, first test</a></li>
        <li><a href={HALVES_FILE}>real titles, second test</a></li>
        <li><a href={REAL_PLAN_URL} target="_blank" rel="noreferrer">how I ran the real titles, with the limits</a></li>
      </ul>

      <h3>The shop audit's reader</h3>
      <p>This is a separate program, so its scores don't tell you how the paste box does. I tuned it on the practice titles too, and I don't count that score.</p>
      <ul>
        <li><strong>Set 1 (partly disclosed):</strong> I looked at its mistakes after the first run, so don't trust it as a clean test. Rules only: <strong>{bench.right} right, {bench.wrong} wrong</strong>, “Can't tell” on {bench.cant_tell}. With the AI step: <strong>{v1Ai.right} right, {v1Ai.wrong} wrong</strong>, “Can't tell” on {v1Ai.cant_tell}. {onSet1.words}</li>
        <li><strong>Set 2 (sealed, the clean test):</strong> nobody looked at it while I built the reader. Rules only: <strong>{sealedRules.right} right, {sealedRules.wrong} wrong</strong>, “Can't tell” on {sealedRules.cant_tell}. With the AI step: <strong>{sealedAi.right} right, {sealedAi.wrong} wrong</strong>, “Can't tell” on {sealedAi.cant_tell}.</li>
      </ul>
      <p>So the AI step got {count(onSet2.right, "more name", "more names")} right on the clean set and {count(onSet1.right, "more name", "more names")} right on the other, and it added {count(onSet1.wrong + onSet2.wrong, "wrong answer", "wrong answers")}. Many of the {bench.wrong} wrong answers on set 1 are plants the USDA list files under a different name than the shop used (for example Japanese knotweed), and no AI step is allowed to fix that.</p>
      <p>The AI step is small on purpose. It runs only when my rules find no match for a name, and it can only <em>suggest</em> a scientific name. My code accepts the suggestion only if it matches a name or synonym on the USDA list exactly, and a suggestion that names only a species, when the USDA list has named varieties of it, stays “Can't tell”. Anything else stays “Can't tell”. The AI only suggests which plant a title names. It never decides a verdict, a list or a law. With no key, an error or a timeout, the reader gives the rules-only answer, and the paste box and the extension don't use it at all.</p>
      <p>Each score is one run. Set 1 rules-only ran on {formatAsOf(bench.completed_at_utc.slice(0, 10))} (commit {bench.resolver_commit.slice(0, 7)}); the other three ran with the final reader (commit {sealedAi.resolver_commit.slice(0, 7)}). Only the AI step changed between those two commits, so the rules-only and AI numbers compare like for like. None of these tests, for either program, reads a whole shop page or checks whether each state's answer is right. The scores as JSON:</p>
      <ul className={s.links}>
        <li><a href={BENCHMARK_FILES.v1Rules}>set 1, rules only</a></li>
        <li><a href={BENCHMARK_FILES.v1Ai}>set 1, with AI</a></li>
        <li><a href={BENCHMARK_FILES.sealedRules}>set 2, rules only</a></li>
        <li><a href={BENCHMARK_FILES.sealedAi}>set 2, with AI</a></li>
      </ul>

      <h2 id="not-a-guarantee">A clean result is not a guarantee</h2>
      <p>A list check only knows the plant's name. It can't see bugs, snails or weed seeds riding along in the pot or the soil. Dr. Samuel Chan, an invasive species specialist at Oregon State University Sea Grant, told me lists “are only fully effective as part of a layered biosecurity defense.” So every clean result says this too.</p>
      <ul className={s.links}>
        <li><a href={HACCP_URL} target="_blank" rel="noreferrer">How the U.S. Fish and Wildlife Service plans for hitchhikers (HACCP)</a></li>
        <li><a href={ISCC_URL} target="_blank" rel="noreferrer">California's invasive species list (ISCC)</a></li>
      </ul>

      <h2 id="experts">What experts told me, and what I changed</h2>
      <p>I emailed people who study invasive plants and asked them to check my thinking. These are their points and what I changed because of them. Where I haven't built it yet, I say so. They don't endorse Bad Seed, and any mistakes are mine.</p>
      {EXPERTS.map((x) => <ExpertBlock key={x.id} x={x} />)}

      <h2 id="evidence">What studies say about invasive plants for sale</h2>
      <p>I didn't run these studies. Claude opened each one for me on {formatAsOf(EVIDENCE_OPENED)} and wrote one line on what it found and one on what it doesn't show.</p>
      {EVIDENCE.map((e) => (
        <section key={e.id} className={s.expert} aria-labelledby={`evidence-${e.id}`}>
          <h3 id={`evidence-${e.id}`}>{e.who}</h3>
          <p className={s.who}>{e.where}. What was read: {e.read}.</p>
          <p>{e.shows}</p>
          <p><strong>What it doesn't show:</strong> {e.notShown}</p>
          <p><a className={s.tap} href={e.url} target="_blank" rel="noreferrer">Open the source</a></p>
        </section>
      ))}
      <p><strong>Why the listing is the place to check.</strong> Many listed plants are still for sale, and the rules change at each state line. Minnesota says most online sellers of species that could be invasive there are out of state. The shop page is where you pick the plant. Some shop pages say which states they won't ship to: {AUDIT.withStateList} of the {AUDIT.of} I read for <a href="/audit">my shop check</a> did. Those were six shops I picked, so don't read that as normal: the first study found shipping limits on only 16% of the nursery offers it found on Google, and a warning that the plant is a problem on 4%. That study includes plants no state regulates, so the counts aren't like for like. Bad Seed reads the plant's name there and checks it against your state's lists.</p>
      <p><strong>What nobody has shown yet.</strong> None of these tested a warning on an online shop page, and I haven't measured whether Bad Seed changes what anyone buys. None shows that a sale caused an invasion. Four of the eight studies come from one research group, so they aren't four separate checks. The Québec study, from another group, only partly backs the idea that wider sales help a plant grow wild.</p>

      <h2 id="sources">Sources</h2>
      <p>{b.entries.length.toLocaleString("en-US")} list rows from {lists} lists: the federal noxious weed list (7 CFR 360.200) and lists for {countStates(states).replace(/\.$/, "")}. Each row comes from the law, a state page, or the page of the council or group that keeps the list. It keeps its link, the date the list prints, and the day I read it. {undated.toLocaleString("en-US")} rows come from lists that print no date, so those say “no date printed” and the day I read them. Every answer that a list flags shows its row with that link and those dates. “Not on any list” and “Can't tell” answers have no row to show. Lists checked {readWords(b.entries, b.as_of)}. On Dec 23, 2026 Claude compared what I first read from the lists with the app's rows and found at least 135 entries, from 43 of the lists, that had never made it in. They are in now. In the lists I loaded, two things can still be missing: the 41 plants that join Wisconsin's list on January 1, 2027, and any plant my first read of a list skipped. So the app can still miss a listed plant, or say it is only on an advice list when a law list names it too.</p>
      <p><a href="/data">See the plant listing data</a>: listed plants I found for sale online in Minnesota, California, Oregon and Washington, with the files to download.</p>

      <h2 id="coverage">What I check in each state</h2>
      <p>I check the federal list everywhere. {federalOnly.length === 0 ? "Every state has a list of its own too." : `${federalOnly.map((c) => c.name).join(" and ")} ${federalOnly.length === 1 ? "gets" : "get"} the federal list only, because I couldn't read ${federalOnly.length === 1 ? "its" : "their"} current official lists.`} Seed laws aren't counted here, and neither are plants that are only on California's watch list.</p>
      <details className={s.coverage}>
        <summary>See all {countStates(coverage.map((c) => c.code))}</summary>
        <table>
          <thead><tr><th scope="col">State</th><th scope="col">Law lists</th><th scope="col">Advice lists</th><th scope="col">Plants listed</th></tr></thead>
          <tbody>{coverage.map((c) => (
            <tr key={c.code}><th scope="row">{c.name}{c.law + c.advice === 0 && <small>federal list only</small>}</th><td>{c.law}</td><td>{c.advice}</td><td>{c.plants}</td></tr>
          ))}</tbody>
        </table>
      </details>

      <h2>Lists I don't have yet</h2>
      {missing.length === 0 ? <p>None.</p> : (
        <ul>{missing.map(([st, ms]) => <li key={st}>{stateName(st)}: {ms.map((m) => `${m.kind === "water" ? "separate list of prohibited water plants" : m.kind === "invasive" ? "invasive council list" : "noxious weed list"}${m.status === "Partly loaded" ? " (I only have part of it)" : missingWhy(m.status) ? ` (${missingWhy(m.status)})` : ""}`).join("; ")}</li>)}</ul>
      )}

      <h2>Native swaps</h2>
      <p>Swaps come from USDA PLANTS: I only suggest a plant USDA lists as native to your state, and never one that is on your state's lists. I don't check sun, soil or water needs, so I don't claim a swap fits your yard.</p>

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
