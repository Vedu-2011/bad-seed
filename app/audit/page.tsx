import { pageMeta } from "@/lib/site";
import { AUDIT } from "@/lib/audit";
import { formatAsOf } from "@/lib/copy";
import { PageHead } from "@/components/design/Page";
import css from "./audit.module.css";

export const metadata = pageMeta({
  path: "/audit",
  title: "Shop audit — Bad Seed",
  description: `${AUDIT.found} of ${AUDIT.of} plant listings I read leave open a state that bans selling the plant. How I checked, and what it can't show.`,
});

/** A date like 2026-12-20 stays on one line; the words do not change. */
const wholeDates = (t: string) => t.split(/(\d{4}-\d{2}-\d{2})/).map((x, i) => (i % 2 ? <span key={i} className={css.date}>{x}</span> : x));

/** ck3's shop-audit sentence, its numbers read from the published audit data (review 050: no placeholder, no typed counts). */
export default function Audit() {
  return (
    <>
      <PageHead side={(
        <div className={`stage ${css.tray}`} aria-hidden="true">
          {Array.from({ length: AUDIT.of }, (_, i) => <i key={i} className={i < AUDIT.found ? css.found : undefined} />)}
        </div>
      )}>
        <h1 className={css.title}><span className={css.count}>{AUDIT.found} of {AUDIT.of}</span> listings leave open a state that bans selling the plant</h1>
      </PageHead>
      <div className={`bleed sec wrap two ${css.page}`}>
        <div>
          <p className="lead">{AUDIT.sentence}</p>
          <p className="note">Read {formatAsOf(AUDIT.readDate)}. {AUDIT.openMeans} {AUDIT.stock} The shops are not named.</p>
        </div>
        <div className={css.asks}>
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
              For this audit, Claude read each state’s own selling rule for these plants, one by one. The checker covers far more plants, and it says “banned from sale” only when the list row it uses has that line. So for the plants and states above, it says “on the noxious weed list”. That’s true, but it says less than the audit does.
            </p>
          </details>
        </div>
      </div>
    </>
  );
}
