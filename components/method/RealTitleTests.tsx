import { Fragment } from "react";
import { readerRow, SCORES, type ScoreShare } from "@/lib/scores";
import { TitleSets } from "@/components/method/TitleSets";
import s from "@/app/method/method.module.css";

const box = readerRow("newest200-live-box"), fixedBox = readerRow("newest200-fixed-box"), fixedExt = readerRow("newest200-fixed-ext");
const first = readerRow("fresh200-box"), third = readerRow("third200-live-box"), left = readerRow("left-live-box"), fixedLeft = readerRow("left-fixed-box");
const { shops, bar, missed_warnings: hid } = SCORES.notes.newest_test;
const { paste, extension, shops: newShops, prints_scientific_name: printed, fourth_prints_scientific_name: fourthPrinted, left_out: skipped, at_once_now: now, asked_now: asks, first_changed_now: changed, bar: askBar, passes } = SCORES.ask_first;
const met = [passes.paste, passes.extension].every((p) => p.question_path && p.scientific_name_path);
const SETS = [["newest200", "The fourth 200", "Sealed, so this is the fair test of the fix"], ["third200", "The third 200", "I built the fix from these mistakes, so its own score here is not a fair test"], ["second200", "The second 200", "Not a fair test for the fix"], ["fresh200", "The first 200, from Dec 25", "Not a fair test for the fix"]] as const;

const Of = ({ v }: { v: ScoreShare }) => <td>{v.count}<small>{v.whole.pct}%, {v.whole.range_95[0]}–{v.whole.range_95[1]}</small></td>;

/** Why Bad Seed asks first, every set of 200 real shop titles, and how the newest one went. The bad ones too. */
export function RealTitleTests() {
  return (
    <>
      <p><strong>The reader guessed wrong too often, so it now asks before it answers.</strong> For a shop title or a line you paste, it asks “Is this the plant?” and gives no answer until you say yes or pick another plant. It asks even when the title prints a scientific name. Only a plant you pick, or a name you type in the box on the card, gets an answer right away.</p>
      <p>This is every set of {first.n} real titles I gave the paste box. “No answer yet” means it said “Can&apos;t tell” or, in the fifth set, asked first. When I scored that set, a printed scientific name still got an answer right away. It doesn&apos;t now.</p>
      <TitleSets />
      <p>My first set made the reader look better than it was. A later version, which gives the same answers on those {first.n}, got {third.wrong} wrong on the third set. On the fourth set it was wrong {box.wrong} of the {box.coverage.count} times it named a plant. I wrote a fix, and set a limit before I ran it: at most {bar.wrong_at_most} wrong, and no warning about the wrong plant. It missed both, with {fixedBox.wrong} wrong and {fixedBox.wrong_plant_warnings} of those warnings. So I stopped trying to fix the guesses and changed what happens before an answer.</p>

      <h4>The fifth set, one step at a time</h4>
      <p>These {paste.n} titles come from {newShops} shops that none of my earlier tests used. A script picked them after the change was built and I ran them once, on Dec 27, 2026. The app still had one exception then: a title that printed one plant&apos;s full scientific name got an answer right away. I have since taken that out. I set two limits first: {askBar.question_path_unconfirmed_verdicts === 0 ? "no" : askBar.question_path_unconfirmed_verdicts} answers before a yes, unless the scientific name was printed, and at most {askBar.scientific_name_path_wrong_at_most} wrong answer when it was. {met ? "The paste box and the extension both met them." : "It didn't meet both."}</p>
      <table className={s.scores} aria-label={`What the paste box and the extension did with the fifth set of ${paste.n} titles.`}>
        <thead><tr><th scope="col">Out of {paste.n} titles</th><th scope="col">Paste box</th><th scope="col">Extension</th></tr></thead>
        <tbody>
          <tr><th scope="row">Answered before a yes, with no scientific name printed</th><td>{paste.answers_nobody_asked_for}</td><td>{extension.answers_nobody_asked_for}</td></tr>
          <tr><th scope="row">Answered right away, from the scientific name</th><td>{paste.at_once.titles}<small>{paste.at_once.wrong} wrong</small></td><td>{extension.at_once.titles}<small>{extension.at_once.wrong} wrong</small></td></tr>
          <tr><th scope="row">Asked “Is this the plant?”</th><td>{paste.asked.titles}<small>{paste.asked.right} right</small></td><td>{extension.asked.titles}<small>{extension.asked.right} right</small></td></tr>
          <tr><th scope="row">Said “Can&apos;t tell”</th><td>{paste.cant_tell.titles}</td><td>{extension.cant_tell.titles}</td></tr>
        </tbody>
        <tbody>
          <tr><th scope="row">The first plant it named was right</th><Of v={paste.first_right} /><Of v={extension.first_right} /></tr>
          <tr><th scope="row">The right plant was in its first three</th><Of v={paste.top3_right} /><Of v={extension.top3_right} /></tr>
          <tr><th scope="row">It had nothing to suggest</th><td>{paste.nothing_offered}</td><td>{extension.nothing_offered}</td></tr>
        </tbody>
      </table>
      <p>The small percents are of all {paste.n}, with their 95% range.</p>
      <p><strong>Don&apos;t compare this set with the others too closely.</strong> {printed} of the {paste.n} titles print the scientific name, and only {fourthPrinted} did in the fourth set, so it&apos;s an easier set. My answer key is the scientific name the shop prints, so the ones answered from that name were likely to match it. {paste.at_once.wrong} wrong of {paste.at_once.titles} could still mean up to about {paste.at_once.wrong_share.whole.range_95[1]} in 100, and {extension.at_once.wrong} of {extension.at_once.titles} in the extension up to about {extension.at_once.wrong_share.whole.range_95[1]}. Under “Can&apos;t tell” the first plant it offers is wrong more often than not: {paste.cant_tell.first_wrong} of {paste.cant_tell.titles} in the paste box and {extension.cant_tell.first_wrong} of {extension.cant_tell.titles} in the extension. So read the name before you press yes. I haven&apos;t measured how often a shopper says yes to the wrong plant.</p>
      <p><strong>What this set left out.</strong> The script skipped {skipped.variety} titles that name a variety, {skipped.other_plant} with another plant in the text, and {skipped.two_meanings} with a name that can mean two plants, because my answer key can&apos;t settle those. Most of what it skipped had a plainer reason: {skipped.no_scientific_name.toLocaleString("en-US")} listings print no scientific name, {skipped.not_in_usda} have one the USDA list doesn&apos;t have, {skipped.maybe_not_a_plant} may not be plants, and for {skipped.list_unclear} I couldn&apos;t say if the plant is on a list. And I only tested titles. The extension also reads a page&apos;s “Botanical Name” line to choose which plant to ask about, and that has no test on new pages.</p>
      <p><strong>What I changed after the test.</strong> Three checks of my app found holes that the set couldn&apos;t show. “Phragmites australis v. americanus” is a native plant, and the app still answered for the invasive one without asking. After I fixed that, a comma before the last part still got past it. Then a third check typed about 3,500 names and made-up shop pages. In Florida, “Melaleuca leucadendra” got the answer for <em>Melaleuca quinquenervia</em>, a different tree that is on the state&apos;s noxious weed list. USDA files the first name under the second plant. So I took the exception out, and now it asks about every title.</p>
      <p>On the same {paste.n} titles it now answers {now.paste} right away in the paste box instead of {paste.at_once.titles}, and asks about {asks.paste}. The extension answers {now.extension} instead of {extension.at_once.titles}, and asks about {asks.extension}. The other titles still get “Can&apos;t tell”. {changed.paste === 1 && changed.extension === 0 ? "One title in the paste box now offers the wrong plant first, because a comma splits it into two cards and only the first one counts. For every other title the first plant is the same." : ""} That isn&apos;t a new score. The question can still name the wrong plant for a name like that, and so can the answer when you type one in the box, so read which plant the card names.</p>

      <details className={s.coverage}>
        <summary>The first four sets, before and after the fix, with the extension</summary>
        <p>The fourth set comes from {shops} shops that none of my older title tests used. The shops weren’t new to me: my first shop check read the same {shops} with its own name reader, and I built the extension with some of their pages. So a script left out the titles it found in my older tests, code and saved pages before it picked {box.n}. “Before the fix” is the reader that was live on Dec 27, 2026, or on Dec 25 for the first set. The extension read only the title.</p>
        <table className={s.scores} aria-label="The reader on the first four sets of 200 real shop titles, before and after the fix.">
          <thead><tr><th scope="col">200 real titles in each</th><th scope="col">Right</th><th scope="col">Wrong</th><th scope="col">Can&apos;t tell</th></tr></thead>
          {SETS.map(([id, name, note]) => (
            <tbody key={id}>
              <tr><th scope="rowgroup" colSpan={4}>{name}<small>{note}</small></th></tr>
              {([["box", "Paste box"], ["ext", "Extension"]] as const).map(([short, who]) => {
                const before = readerRow(id === "fresh200" ? `fresh200-${short}` : `${id}-live-${short}`), after = readerRow(`${id}-fixed-${short}`);
                return <Fragment key={short}>{([[`${who}, before the fix`, before], [`${who}, after the fix`, after]] as const).map(([label, r]) => (
                  <tr key={label}><th scope="row">{label}{r.variety > 0 && <small>plus {r.variety} wrong variety</small>}</th><td>{r.right}</td><td>{r.wrong}</td><td>{r.cant_tell}</td></tr>
                ))}</Fragment>;
              })}
            </tbody>
          ))}
        </table>
        <p>After the fix, {fixedBox.wrong_plant_warnings} of the wrong answers in the paste box and {fixedExt.wrong_plant_warnings} in the extension would warn you about a plant that isn&apos;t the one for sale. {hid.fixed_paste} more in the paste box and {hid.fixed_extension} in the extension hid a warning: the right plant is on an advice list in a state where the card would have said it isn&apos;t listed.</p>
        <p>I also ran both on the {left.n.toLocaleString("en-US")} titles from the same {shops} shops that weren&apos;t picked. The paste box got {left.wrong} wrong out of {left.coverage.count} before the fix and {fixedLeft.wrong} out of {fixedLeft.coverage.count} after it. Code took all these answers from the scientific name each shop prints, and no botanist checked them. I know one answer, in the third set, is a mistake: the shop&apos;s text only names a weed its grass can crowd out. I still count that title as wrong.</p>
        <p>The fix is still in the reader. It checks everyday names against a second public list, <a href="https://npgsweb.ars-grin.gov/gringlobal/taxon/abouttaxonomy" target="_blank" rel="noreferrer">GRIN</a> from the USDA&apos;s Agricultural Research Service. If GRIN gives a name to a second plant, the reader says “Can&apos;t tell” and lets you pick. The exceptions are names that US gardeners and the state lists use for one plant, like “butterfly bush”. Claude went through those one by one, and no botanist checked them.</p>
      </details>
    </>
  );
}
