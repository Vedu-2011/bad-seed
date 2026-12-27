import { readerRow, SCORES, SCORES_FILE, type ScoreCount, type ScoreShare } from "@/lib/scores";
import { AUDIT_COUNTS } from "@/lib/audit";
import { SECOND } from "@/lib/second-check";
import s from "@/app/method/method.module.css";

const range = (r: readonly [number, number]) => `${r[0]}–${r[1]}`;
const tenths = (r: readonly [number, number]) => `${r[0].toFixed(1)}–${r[1].toFixed(1)}`;
const liveBox = readerRow("fresh200-box"), newerBox = readerRow("fresh200-newer-box"), claudeRow = readerRow("fresh200-claude");
const { set1_by_plant: byPlant, newer_draft_had_run_on: draftSaw, plain_claude: claude } = SCORES.notes;
const read = AUDIT_COUNTS, second = SCORES.second_check;

/** Whole percent, with its 95% range under it. */
function Whole({ v }: { v: ScoreShare | null }) {
  if (!v) return <>none<small>no answers</small></>;
  return <>{v.whole.pct}%<small>{range(v.whole.range_95)}</small></>;
}

/** One decimal, because these counts are small. */
function CountRow({ row }: { row: ScoreCount }) {
  const low = row.rate_if_strict ?? row.rate;
  const isRange = low.count !== row.rate.count;
  return (
    <tr>
      <th scope="row">{row.what}<small>{isRange && `${low.count} to `}{row.rate.count} of {row.rate.of}</small></th>
      <td>{isRange && `${low.pct}–`}{row.rate.pct}%<small>{low.range_95[0]}–{row.rate.range_95[1]}</small></td>
      <td>{row.coverage ? <>{row.coverage.whole.pct}%<small>{row.coverage.count} of {row.coverage.of}</small></> : "all"}</td>
    </tr>
  );
}

/** Every score with its size, its range and how often it answered. The numbers come from scripts/score-ranges.mjs. */
export function ScoreRanges() {
  return (
    <>
      <h3 id="ranges">Every score, with its size and range</h3>
      <p>A score means little without how many titles it used and how often the reader gave an answer. The small numbers under each percent are its 95% range (Wilson method): how far the score could move just because of which titles I happened to use. A reader that says “Can't tell” a lot can look very accurate on the few it names, so read the three columns together. “Right, of all” counts every “Can't tell” as not right, even on the few titles that name no single plant.</p>
      <p>These ranges treat each title as separate, but one shop's titles are alike. If I redraw whole shops instead, the range for the paste box on the 200 titles goes from {range(liveBox.right_of_all.whole.range_95)}% to {range(liveBox.right_range_by_shop!)}%, and the newer version's goes from {range(newerBox.right_of_all.whole.range_95)}% to {range(newerBox.right_range_by_shop!)}%.</p>
      <p>The made-up titles have the same problem. Set 1 has only {byPlant.plants} plants with {byPlant.titles_per_plant} titles each, plus {byPlant.titles_with_no_plant} titles that name no plant, and one plant's titles tend to pass or fail together. Counted plant by plant, the range for the audit reader's {readerRow("set1-audit").right_of_all.whole.pct}% on set 1 is about {range(byPlant.audit_right_range_95)}%.</p>
      <p>“Live on Dec 25” is the version that was on this site that day. “Newer version” is one I finished later that day{SCORES.newer_is_live ? "" : ", and it isn't on the site or in the extension yet"}. “Plain Claude” is the AI model Claude Opus 5.6, given the same titles and one simple question. It took about {Math.round(claude.middle_seconds)} second a title (the middle of {claude.titles}) and cost about {claude.cents_per_title} cents each. The site and the extension don't use it.</p>
      <p>“Live on Dec 27” is the version that was on this site when I ran the second, third and fourth 200, and “after the fix” is the one with that day's fix. The fix was built from the mistakes on the older sets, so only its row on the fourth 200 is a fair test. I haven't worked out the wider range by shop for those sets. The fifth 200 isn't in this table, because a question isn't an answer. Its numbers are in <a href="#accuracy">their own table</a>.</p>
      <p>An earlier draft of the newer version had already run on {draftSaw} of the 200 titles while I was building it. That's why the other {readerRow("fresh81-newer-box").n} have their own row.</p>
      <p>“Wrong variety” means the right plant but the wrong variety. I don't count it as right. Counting those as wrong too, plain Claude has {claudeRow.wrong + claudeRow.variety} wrong ({claudeRow.wrong} + {claudeRow.variety}) on the {claudeRow.n} titles.</p>
      <table className={s.scores} aria-label="Reader scores. The small numbers under each percent are its 95% range.">
        <thead><tr><th scope="col">Reader</th><th scope="col">Named a plant</th><th scope="col">Right, of all</th><th scope="col">Right, when it named one</th></tr></thead>
        {SCORES.titles.map((t) => (
          <tbody key={t.id}>
            <tr><th scope="rowgroup" colSpan={4}>{t.name}<small>{t.note}</small></th></tr>
            {t.rows.map((r) => (
              <tr key={r.id}>
                <th scope="row">{r.reader}<small>{r.right} right, {r.variety > 0 && `${r.variety} wrong variety, `}{r.wrong} wrong ({range(r.wrong_of_all.whole.range_95)}%), {r.cant_tell} can't tell, of {r.n}</small></th>
                <td><Whole v={r.coverage} /></td><td><Whole v={r.right_of_all} /></td><td><Whole v={r.right_of_answered} /></td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>
      <p><strong>When “Can't tell” is the right answer.</strong> I also gave the readers things that aren't plants, like tools and soil, and some of the real titles name no single plant.</p>
      <table className={s.scores} aria-label="How often each reader said Can't tell when that was right, with 95% ranges.">
        <thead><tr><th scope="col">Reader</th><th scope="col">Said “Can't tell”</th></tr></thead>
        {[...new Set(SCORES.cant_tell.map((r) => r.what))].map((what) => (
          <tbody key={what}>
            <tr><th scope="rowgroup" colSpan={2}>{what}</th></tr>
            {SCORES.cant_tell.filter((r) => r.what === what).map((r) => (
              <tr key={r.id}><th scope="row">{r.reader}<small>{r.right.count} of {r.right.of}</small></th><td><Whole v={r.right} /></td></tr>
            ))}
          </tbody>
        ))}
      </table>
      <p><strong>My first shop check, and the state data.</strong> For the shop check, a script read {read.listings_read.toLocaleString("en-US")} listings at {read.sellers_read} shops. It followed each shop's robots.txt, waited 2 seconds between pages, and never logged in or ordered. {read.matched_to_usda_plant.toLocaleString("en-US")} listings matched a USDA plant and {read.on_a_state_law_list_by_resolver} of those were on a state's law list. I kept the {read.page_confirms_species} whose pages name the same species.</p>
      <p>“Could settle” is how many pages, shops or listings gave a clear answer. For the states, that's out of the listings that print the exact listed name. In the shop check I count a page I couldn't settle as “not open”, so the real count could be higher. The state rows count every plant on the list, so their range is only a rough guide. If two counts are shown, it depends on how the state reads its own rule. See both <a href="/audit">shop checks</a> and the <a href="/data">state data</a>.</p>
      <table className={s.scores} aria-label="First shop check and state counts, with 95% ranges.">
        <thead><tr><th scope="col">What I counted</th><th scope="col">Percent</th><th scope="col">Could settle</th></tr></thead>
        {([["The first shop check", SCORES.audit], [`Plants for sale in ${SCORES.states.length} states`, SCORES.states]] as const).map(([name, rows]) => (
          <tbody key={name}>
            <tr><th scope="rowgroup" colSpan={3}>{name}</th></tr>
            {rows.map((r) => <CountRow key={r.id} row={r} />)}
          </tbody>
        ))}
      </table>
      <p><strong>My second shop check: {second.how}.</strong> It covers {second.shops} other shops, so I keep it apart and never add it to the first one. One shop's listings are alike. If I redraw whole shops instead of single listings, the range goes from {tenths(second.row.rate.range_95)}% to {tenths(second.range_95_by_shop)}%. Most pages don't say which states they ship to, and I count those as “not open”.</p>
      <p className="note">{SECOND.added}</p>
      <table className={s.scores} aria-label="Second shop check, with its 95% range.">
        <thead><tr><th scope="col">What I counted</th><th scope="col">Percent</th><th scope="col">Could settle</th></tr></thead>
        <tbody><CountRow row={second.row} /></tbody>
      </table>
      <ul className={s.links}><li><a href={SCORES_FILE}>all of these as JSON, with the file each one came from</a></li></ul>
    </>
  );
}
