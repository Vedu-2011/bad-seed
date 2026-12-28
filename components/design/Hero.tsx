"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Seed } from "@/components/home/Seed";
import { fitsInLink, linkFor } from "@/lib/typed";

/** `label` is the picker text: the name, plus "(federal list only)" when the state has no lists of its own. */
export interface StateStat { name: string; label: string; plants: number; lists: number; listsFrom?: string; checked: string }
interface Props {
  stats: Record<string, StateStat>;
  defaultState: string;
  isSample: boolean;
}

/** The paste box: pick a state (the count follows it), paste a list, get every answer on one page. */
export function CheckForm({ stats, defaultState, isSample }: Props) {
  const [code, setCode] = useState(defaultState);
  const cur = stats[code] ?? stats[defaultState];
  const picker = useRef<HTMLSelectElement>(null);
  // After Back, the browser puts the last picked state back in the menu without telling React. Read it, so the count is for the state shown.
  useEffect(() => {
    const readPicker = () => { if (picker.current) setCode(picker.current.value); };
    readPicker();
    window.addEventListener("pageshow", readPicker);
    return () => window.removeEventListener("pageshow", readPicker);
  }, []);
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
    <form id="check-form" className="hm-form" action="/result" method="get" onSubmit={sendStart}>
      <div>
        <label htmlFor="list">Your plants, one per line</label>
        <textarea id="list" name="list" placeholder={"Scotch broom 1 Gal.\nCalifornia poppy"} required rows={5} spellCheck={false} />
      </div>
      <div>
        <label htmlFor="state">Your state</label>
        <select ref={picker} id="state" name="state" value={code} onChange={(e) => setCode(e.target.value)} required>
          {Object.entries(stats).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <p aria-live="polite">
          {cur.plants.toLocaleString("en-US")} plants on {cur.lists} {cur.lists === 1 ? "list" : "lists"}{cur.listsFrom ? ` (${cur.listsFrom})` : ""}, checked {cur.checked}{isSample ? ", SAMPLE data" : ""}.
        </p>
      </div>
      <button type="submit" id="check-btn" className="hm-btn">Check my plants <Seed /></button>
      <p>I match names. I don't read photos.</p>
    </form>
  );
}
