"use client";
import { useEffect, useState, type FormEvent } from "react";
import { fitsInLink, linkFor } from "@/lib/typed";

/** `label` is the picker text: the name, plus "(federal list only)" when the state has no lists of its own. */
export interface StateStat { name: string; label: string; plants: number; lists: number; listsFrom?: string; checked: string }
interface Props {
  stats: Record<string, StateStat>;
  defaultState: string;
  defaultList: string;
  isSample: boolean;
}

/** The whole-list form: pick a state (the count follows it), paste a list, get every answer on one page. */
export function CheckForm({ stats, defaultState, defaultList, isSample }: Props) {
  const [code, setCode] = useState(defaultState);
  const cur = stats[code] ?? stats[defaultState];
  // After a quiet spell the server takes 2 to 4 s to wake up. Wake it as this page opens, so the first answer is quick.
  useEffect(() => { fetch("/result", { priority: "low" }).catch(() => { /* the button works without this */ }); }, []);
  // The list goes in the page address. A very long one gets a blank page back, so only its start is sent, with a count of the whole.
  const sendStart = (e: FormEvent<HTMLFormElement>) => {
    const list = String(new FormData(e.currentTarget).get("list") ?? "");
    if (fitsInLink(list)) return;
    e.preventDefault();
    window.location.assign(linkFor(code, list));
  };
  return (
    <form id="check-form" className="packet" action="/result" method="get" onSubmit={sendStart}>
      <div className="packet-body">
        <label htmlFor="state">Your state</label>
        <select id="state" name="state" value={code} onChange={(e) => setCode(e.target.value)} required>
          {Object.entries(stats).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <p className="note" aria-live="polite">
          {cur.plants.toLocaleString("en-US")} plants on {cur.lists} {cur.lists === 1 ? "list" : "lists"}{cur.listsFrom ? ` (${cur.listsFrom})` : ""}, checked {cur.checked}{isSample ? ", SAMPLE data" : ""}.
        </p>
      </div>
      <div className="packet-body">
        <label htmlFor="list">Your plants, one per line</label>
        <textarea id="list" name="list" defaultValue={defaultList} required rows={4} spellCheck={false} />
      </div>
      <div className="packet-act">
        <button type="submit" id="check-btn" data-magnetic>Check my plants</button>
        <p className="note">I match names. I don't read photos.</p>
      </div>
    </form>
  );
}
