import { SCORES } from "@/lib/scores";
import s from "@/app/method/method.module.css";

/** Every set of 200 real titles through the paste box, good and bad, in the order I ran them. /method, /audit and the write-up show the same rows. */
export function TitleSets() {
  return (
    <table className={s.scores} aria-label={`The paste box on every set of ${SCORES.title_sets[0].n} real shop titles, in the order I ran them.`}>
      <thead><tr><th scope="col">{SCORES.title_sets[0].n} real titles in each</th><th scope="col">Right</th><th scope="col">Wrong</th><th scope="col">No answer yet</th></tr></thead>
      <tbody>
        {SCORES.title_sets.map((r) => (
          <tr key={r.id}>
            <th scope="row">{r.name}{r.variety > 0 && <small>plus {r.variety} wrong variety</small>}{r.wrong > 0 && !!r.wrong_plant_warnings && <small>{r.wrong_plant_warnings} of the wrong ones would warn about a plant that isn&apos;t for sale</small>}</th>
            <td>{r.right}</td><td>{r.wrong}</td><td>{r.no_answer}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
