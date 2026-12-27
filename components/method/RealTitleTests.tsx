import { Fragment } from "react";
import { readerRow, SCORES } from "@/lib/scores";
import s from "@/app/method/method.module.css";

const box = readerRow("newest200-live-box"), ext = readerRow("newest200-live-ext"), fixedBox = readerRow("newest200-fixed-box"), fixedExt = readerRow("newest200-fixed-ext");
const first = readerRow("fresh200-box"), third = readerRow("third200-live-box"), left = readerRow("left-live-box"), fixedLeft = readerRow("left-fixed-box");
const { shops, bar, passes, missed_warnings: hid } = SCORES.notes.newest_test;
const missed = !passes.paste || !passes.extension;
const SETS = [["newest200", "The newest 200", "Sealed, so this is the fair test"], ["third200", "A third 200", "I built the fix from these mistakes, so its own score here is not a fair test"], ["second200", "A second 200", "Not a fair test for the fix"], ["fresh200", "The first 200, from Dec 25", "Not a fair test for the fix"]] as const;

/** Every set of 200 real shop titles, with the reader that was live and with the fix. The bad ones too. */
export function RealTitleTests() {
  return (
    <>
      <p><strong>{missed ? "It still names the wrong plant too often." : "The newest test."}</strong> My newest test is {box.n} real titles from {shops} shops that none of my older title tests used. The shops weren’t new to me: my first shop check read the same {shops} with its own name reader, and I built the extension with some of their pages. So a script left out the titles it found in my older tests, code and saved pages. Then it picked {box.n} and locked them before the paste box or the extension ran on them. When the paste box that was live on Dec 27, 2026 named a plant, it was wrong {box.wrong} times out of {box.coverage.count}. The extension was wrong {ext.wrong} times out of {ext.coverage.count}, reading only the title.</p>
      <p>I had just written a fix, and it did better: {fixedBox.wrong} wrong out of {fixedBox.coverage.count} in the paste box and {fixedExt.wrong} out of {fixedExt.coverage.count} in the extension. {missed && <>But before the run I had set a limit of {bar.wrong_at_most} wrong and no warning about the wrong plant, and it missed both. {fixedBox.wrong_plant_warnings} of the wrong answers in each would warn you about a plant that isn&apos;t the one for sale. {hid.fixed_paste} more in the paste box and {hid.fixed_extension} in the extension hid a warning: the right plant is on an advice list in a state where the card would say it isn&apos;t listed. </>}{SCORES.fix_is_here && "This site has the fix in it. "}So check the name on the card, after “I read this as”.</p>
      <p>My first {first.n} titles, on Dec 25, made the reader look better than it is: {first.wrong} wrong out of {first.coverage.count}. A later version, which gives the same answers on those {first.n}, then got {third.wrong} wrong on the third set. So the change came from the titles, not the reader. It says “Can&apos;t tell” on most real titles in every set.</p>
      <table className={s.scores} aria-label="The reader on each set of 200 real shop titles, before and after the fix.">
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
      <p>I also ran both on the {left.n.toLocaleString("en-US")} titles from the same {shops} shops that weren&apos;t picked. The paste box got {left.wrong} wrong out of {left.coverage.count} before the fix and {fixedLeft.wrong} out of {fixedLeft.coverage.count} after it. Code took all these answers from the scientific name each shop prints, and no botanist checked them. I know one answer, in the third set, is a mistake: the shop&apos;s text only names a weed its grass can crowd out. I still count that title as wrong.</p>
      <p>The fix checks everyday names against a second public list, <a href="https://npgsweb.ars-grin.gov/gringlobal/taxon/abouttaxonomy" target="_blank" rel="noreferrer">GRIN</a> from the USDA&apos;s Agricultural Research Service. If GRIN gives a name to a second plant, the reader now says “Can&apos;t tell” and lets you pick. The exceptions are names that US gardeners and the state lists use for one plant, like “butterfly bush”. Claude went through those one by one, and no botanist checked them.</p>
    </>
  );
}
