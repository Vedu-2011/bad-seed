import type { Pasted } from "@/lib/typed";
import s from "./verdict.module.css";

/**
 * The result page's one form: the list, every yes so far, and the state. A plain GET form, so it works without JavaScript.
 * The yes, pick and undo buttons on the cards belong to it too (`id`), so a yes is always answered for the state the menu shows.
 * The pressed button's own `ok` goes last, so it wins. Sits on the page field, so the select and button take the site theme.
 */
export function StatePicker({ id, state, list, states, pasted, yeses = [] }: { id: string; state: string; list: string; states: Record<string, string>; pasted?: Pasted | null; yeses?: string[] }) {
  return (
    <form id={id} action="/result" method="get" className={s.btns}>
      <input type="hidden" name="list" value={list} />
      {pasted && <input type="hidden" name="pasted" value={pasted} />}
      {yeses.map((y) => <input type="hidden" name="ok" value={y} key={y} />)}
      <label className={s.label} htmlFor="recheck-state">Check for another state</label>
      <select id="recheck-state" name="state" defaultValue={state} autoComplete="off">
        {Object.entries(states).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>
      <button type="submit">Check again</button>
    </form>
  );
}
