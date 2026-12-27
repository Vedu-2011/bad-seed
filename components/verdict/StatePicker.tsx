import type { Pasted } from "@/lib/typed";
import s from "./verdict.module.css";

/** Re-check the same list for another state. A plain GET form, so it works without JavaScript. Sits on the page field, so the select and button take the site theme. */
export function StatePicker({ state, list, states, pasted, yeses = [] }: { state: string; list: string; states: Record<string, string>; pasted?: Pasted | null; yeses?: string[] }) {
  return (
    <form action="/result" method="get" className={s.btns}>
      <input type="hidden" name="list" value={list} />
      {pasted && <input type="hidden" name="pasted" value={pasted} />}
      {yeses.map((y) => <input type="hidden" name="ok" value={y} key={y} />)}
      <label className={s.label} htmlFor="recheck-state">Check for another state</label>
      <select id="recheck-state" name="state" defaultValue={state}>
        {Object.entries(states).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>
      <button type="submit">Check again</button>
    </form>
  );
}
