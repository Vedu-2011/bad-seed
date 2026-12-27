import { UNTESTED } from "@/lib/untested";

const { whole_pages: w, state_answers: a } = UNTESTED;
const RESULTS_URL = "https://github.com/Vedu-2011/bad-seed/blob/main/docs/checks/untested-results.md";
const range = (r: readonly [number, number]) => `${r[0].toFixed(1)}–${r[1].toFixed(1)}%`;
const names = new Intl.ListFormat("en-US", { type: "conjunction" }).format(a.shared_names);

// The sentences below say both tests failed, and why. A new run that changes that has to change them too.
if (w.passed || a.passed || w.different_plant !== 0 || w.biggest_shop.right !== 0 || a.missed_law_list !== 0 || a.same + a.cant_tell !== a.cells) throw new Error("The whole-page and state-answer results changed: rewrite components/method/NotRunBefore.tsx.");

/** Two tests this page used to say I hadn't run. Both missed the pass mark I wrote down first. */
export function NotRunBefore() {
  return (
    <>
      <h3 id="pages-and-states">Whole shop pages and state answers</h3>
      <p>This page used to say I hadn't tested either one. I ran both on December 27, 2026, after writing down what would count as a pass. <strong>Both failed.</strong></p>
      <ul>
        <li><strong>Whole shop pages:</strong> I ran the extension on {w.pages} saved pages from {w.shops} shops. It named the right plant on <strong>{w.right} ({w.right_pct}%, range {range(w.range_95)})</strong>, never named a different one, and said “Can't tell” on {w.cant_tell}. I needed half right. One shop has {w.biggest_shop.pages} of the pages, and the extension couldn't read any of them. At the other {w.shops - 1} shops it read {w.other_shops.right} of {w.other_shops.pages}. If I redraw whole shops, the range is {range(w.range_95_by_shop)}. These are all pages for listed plants that print a scientific name, so other pages may do worse.</li>
        <li><strong>State answers:</strong> I compared the app's answers for {a.plants} plants in {a.states} states with a table an AI made earlier from the same official lists. They agree on <strong>{a.same} of {a.cells} ({a.same_pct}%)</strong> about whether the plant is listed. I needed {a.bar_pct}%. The other {a.cant_tell} are all “Can't tell”, on {a.shared_names.length} common names that fit more than one plant: {names}. With their scientific names it's {a.with_scientific_names.same} of {a.cells}. The app never said a plant wasn't listed when the table had it on a law list.</li>
      </ul>
      <p>No person has checked these. <a href={RESULTS_URL} target="_blank" rel="noreferrer">Every test I ran that day, with each miss</a>. I haven't fixed what they found yet.</p>
    </>
  );
}
