import { pageMeta } from "@/lib/site";
import { AUDIT } from "@/lib/audit";
import { SECOND, type Rate } from "@/lib/second-check";
import { formatAsOf } from "@/lib/copy";
import { SCORES } from "@/lib/scores";
import { TitleSets } from "@/components/method/TitleSets";
import css from "./audit.module.css";

const { prints_scientific_name: printed, fourth_prints_scientific_name: fourthPrinted } = SCORES.ask_first;

export const metadata = pageMeta({
  path: "/audit",
  title: "Shop audit — Bad Seed",
  description: `${AUDIT.found} of ${AUDIT.of} plant listings I read leave open a state that bans selling the plant. How I checked, and what it can't show.`,
});

/** A date like 2026-12-20 stays on one line; the words do not change. */
const wholeDates = (t: string) => t.split(/(\d{4}-\d{2}-\d{2})/).map((x, i) => (i % 2 ? <span key={i} className={css.date}>{x}</span> : x));

const Share = ({ r }: { r: Rate }) => <td><b>{r.hits} of {r.listings}</b><small>{r.rate_pct}%</small><small>{r.wilson_95[0]}–{r.wilson_95[1]}%</small></td>;

/** ck3's shop-audit sentence, its numbers read from the published audit data (review 050: no placeholder, no typed counts). */
export default function Audit() {
  return (
    <>
      <h1><span className={css.count}>{AUDIT.found} of {AUDIT.of}</span> listings leave open a state that bans selling the plant</h1>
      <div className={css.tray} aria-hidden="true">
        {Array.from({ length: AUDIT.of }, (_, i) => <i key={i} className={i < AUDIT.found ? css.found : undefined} />)}
      </div>
      <p className={`lead ${css.lead}`}>{AUDIT.sentence}</p>
      <p className="note">Read {formatAsOf(AUDIT.readDate)}. {AUDIT.openMeans} {AUDIT.stock} The shops are not named.</p>
      <details className={css.more}>
        <summary>How I checked</summary>
        <p>
          Source: {AUDIT.source}.{" "}
          <a className={css.tall} href={AUDIT.dataUrl}>The counts behind this sentence (JSON)</a>
        </p>
      </details>
      <details className={css.more}>
        <summary>What this does and doesn’t show</summary>
        <ul className={css.list}><li>{AUDIT.howSure}</li><li>{AUDIT.biggestShop}</li><li>My scripts passed over lists that my data marks only as a sale ban. So 6 more matching listings were never read, and Utah, which bans selling Scotch broom, isn’t in the count. The 3 Scotch broom pages leave Utah open too, but they are already among the {AUDIT.found}.</li>{AUDIT.limits.map((l) => <li key={l}>{wholeDates(l)}</li>)}</ul>
      </details>
      <details className={css.more}>
        <summary>Why the checker says less than this</summary>
        <p>
          For this audit, Claude read each state’s own selling rule for these plants, one by one. The checker covers far more plants, and it says “banned from sale” only when the list row it uses has that line. So for the plants and states above, it only says the plant is on that state’s law list. That’s true, but it says less than the audit does.
        </p>
      </details>
      <details className={css.more}>
        <summary>Could a misread plant name change these counts?</summary>
        <p>
          The paste box did name the wrong plant sometimes (<a className={css.tall} href="#name-tests">see the table below</a>). But neither count here comes from the paste box. Both checks used a separate name reader. The first counted a listing only if its page names the same species, and the second only if the listing gives the plant’s scientific name.
        </p>
      </details>

      <h2>Second check: <span className={css.date}>{SECOND.found} of {SECOND.of}</span>, at other shops</h2>
      <p className="note">{SECOND.added}</p>
      <div className={`${css.tray} ${css.dense}`} aria-hidden="true">
        {Array.from({ length: SECOND.of }, (_, i) => <i key={i} className={i < SECOND.found ? css.found : undefined} />)}
      </div>
      <p><strong>{SECOND.label}</strong> {SECOND.sentence}</p>
      <p>{SECOND.range}</p>
      <p className="note">Read {formatAsOf(SECOND.readDate)}. {SECOND.stock} {SECOND.checked}</p>
      <table className={css.rates}>
        <caption>Listings that leave open a state that bans the sale. The bottom line in each box is the 95% range.</caption>
        <thead><tr><th scope="col">Counted from</th><th scope="col">First check</th><th scope="col">Second check</th></tr></thead>
        <tbody>
          {SECOND.table.map((t) => <tr key={t.what}><th scope="row">{t.what}</th><Share r={t.first} /><Share r={t.second} /></tr>)}
        </tbody>
      </table>
      <p><strong>{SECOND.unclear.count}</strong> {SECOND.unclear.why}</p>
      <p className="note"><strong>Changed {formatAsOf(SECOND.changedOn)}, after the count.</strong> {SECOND.unclear.correction}</p>
      <p>{SECOND.compare}</p>
      <details className={css.more}>
        <summary>The {SECOND.found} listings, by plant and by state</summary>
        <p>Plants: {SECOND.plants.join(", ")}.</p>
        <p>States left open that ban the sale: {SECOND.states.join(", ")}. One listing can leave open several.</p>
      </details>
      <details className={css.more}>
        <summary>Shop by shop</summary>
        <p>One line per shop, biggest first, with no name. The other {SECOND.shopsWithNone} had no listing I could count.</p>
        <table className={css.rates}>
          <thead><tr><th scope="col">Listings</th><th scope="col">Found</th></tr></thead>
          <tbody>{SECOND.shopRows.map((r, i) => <tr key={i}><th scope="row">{r.listings}</th><td>{r.hits}</td></tr>)}</tbody>
        </table>
      </details>
      <details className={css.more}>
        <summary>What the second check does and doesn’t show</summary>
        <ul className={css.list}>{SECOND.limits.map((l) => <li key={l}>{l}</li>)}</ul>
      </details>
      <details className={css.more}>
        <summary>How I did the second check</summary>
        <p>I set the rules before opening any page for this check. But it wasn’t a blind test. On Dec 23 I had saved many of these pages for my plant-list research, including all {SECOND.found} found here, and my notes already said they were open in Wisconsin. Claude, an AI, wrote the code that read the pages and matched them to each state’s rule.</p>
        <p>The file below has every listing, but not which shop it’s from. I worked out the range by shop from that column, which I don’t publish, because one shop has more than half of the listings I counted. Leaving it out is a courtesy, not a guarantee: someone could still match some listings to a shop.</p>
        <p><a className={css.tall} href={SECOND.csvUrl} download>Every listing (CSV)</a></p>
        <p className={css.apart}><a className={css.tall} href={SECOND.jsonUrl}>The counts behind this section (JSON)</a></p>
      </details>

      <h2 id="name-tests">How often Bad Seed misread a plant’s name</h2>
      <p>The reader guessed wrong too often, so it now asks before it answers. This is every set of 200 real shop titles I tested, in the order I ran them. <a className={css.tall} href="/method#accuracy">My method page</a> also has an older test on 100 titles. The reader I used for the two shop checks above is a separate program.</p>
      <TitleSets />
      <p>“No answer yet” means it said “Can’t tell” or, in the last set, asked “Is this the plant?” first. When I scored the last set, a printed scientific name still got an answer right away. Now it asks about those too. The last set is also easier: {printed} of its titles print the scientific name, and only {fourthPrinted} did in the fourth. <a className={css.tall} href="/method#accuracy">How I ran these tests</a></p>
    </>
  );
}
