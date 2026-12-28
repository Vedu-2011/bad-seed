"use client";
import { useEffect, useMemo, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import type { ListedPlant, NamedPlant } from "@/lib/stats";
import { findSeed } from "./find-seed";
import { rand } from "./rand";

type Kind = "all" | "law" | "advice";
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const SPREAD_S = 0.7, SHOWS_AT = 0.15;

interface Props { plants: ListedPlant[]; watched: NamedPlant[]; law: number; advice: number; stateName: string }

/** One seed for every listed plant. Point at one, or type a name, to see which plant it is. */
export function SeedTray({ plants, watched, law, advice, stateName }: Props) {
  const [kind, setKind] = useState<Kind>("all");
  const [typed, setTyped] = useState("");
  const [on, setOn] = useState<number | null>(null);
  const [byName, setByName] = useState(false); // the plant in the panel came from the box, not from pointing
  const [grown, setGrown] = useState(false);
  const tray = useRef<HTMLDivElement>(null);

  // The seeds grow in once, the first time the tray is on screen.
  useEffect(() => {
    if (!tray.current) return;
    const eye = new IntersectionObserver((seen) => { if (seen.some((s) => s.isIntersecting)) { setGrown(true); eye.disconnect(); } }, { threshold: SHOWS_AT });
    eye.observe(tray.current);
    return () => eye.disconnect();
  }, []);

  const search = (k: Kind, text: string) => findSeed(plants, watched, text, (p) => k === "all" || (k === "law") === p.law);
  const found = useMemo(() => search(kind, typed), [plants, watched, kind, typed]);
  /** A new filter or name moves the panel to the first plant that fits. */
  const look = (nextKind: Kind, text: string) => {
    setKind(nextKind); setTyped(text);
    if (text.trim()) { setOn(search(nextKind, text).best); setByName(true); return; }
    // An empty box: keep the plant in the panel unless the search put it there, or the new filter leaves it out.
    if (byName || (on !== null && nextKind !== "all" && (nextKind === "law") !== plants[on].law)) setOn(null);
    setByName(false);
  };
  const point = (e: MouseEvent | PointerEvent) => {
    const i = (e.target as HTMLElement).dataset.i;
    if (i !== undefined) { setOn(Number(i)); setByName(false); }
  };

  const p = on === null ? null : plants[on];
  const named = byName && typed.trim() !== "";
  const watch = !p && named ? found.watched : undefined;
  const shown = p ?? watch;
  const nothing = !shown && named;
  const kicker = nothing ? "No match" : watch ? "Only on a watch list" : !p ? <><span className="hm-mouse">Point at</span><span className="hm-touch">Tap</span> a seed</>
    : named && found.total > 1 ? `${found.total} matches · showing one` : p.law ? "On a law list" : "On an advice list";
  const also = named && p && found.also ? `, also called ${found.also}` : "";
  const chip = (k: Kind, words: string, dot?: string) => (
    <button type="button" className="hm-chip" aria-pressed={kind === k} onClick={() => look(k, typed)}>{dot && <i className={dot} aria-hidden="true" />}{words}</button>
  );
  const seeds = useMemo(() => plants.map((_, i) => ({ "--d": `${(rand(i) * SPREAD_S).toFixed(2)}s` }) as React.CSSProperties), [plants]);
  return (
    <>
      <div className="hm-chips hm-needs-js">
        {chip("all", `All ${plants.length}`)}
        {chip("law", `Law list · ${law}`, "is-law")}
        {chip("advice", `Advice list · ${advice}`, "is-adv")}
        <input className="hm-find" type="search" placeholder="Find a plant, like ivy" aria-label="Find a plant" value={typed} onChange={(e) => look(kind, e.target.value)} />
      </div>
      <div className="hm-tray-grid">
        <div className={`hm-tray${grown ? " is-in" : ""}`} ref={tray} role="img" aria-label={`${plants.length} seeds, one for each plant listed in ${stateName}. To look one up, type its name in the box above.`}
          onPointerMove={(e) => { if (e.pointerType === "mouse") point(e); }} onClick={point}>
          {plants.map((s, i) => <span key={s.name} data-i={i} style={seeds[i]} className={`${s.law ? "is-law" : "is-adv"}${found.fits[i] || on === i ? "" : " is-dim"}${on === i ? " is-on" : ""}`} />)}
        </div>
        <div className={`hm-tell${p ? (p.law ? " is-law" : " is-adv") : ""}`} aria-live="polite">
          <p className="hm-tell-k">{kicker}</p>
          <p className="hm-tell-n">{nothing ? "I can't find that name here." : !shown ? "Which plant is it?" : shown.common ? cap(shown.common) : shown.name}</p>
          <p className="hm-tell-s">{shown?.common ? shown.name : ""}{also}</p>
          <p className="hm-tell-l">{p && <><i aria-hidden="true" /><span>{p.list}</span></>}
            {watch && <span>On Cal-IPC&apos;s watch list. That is advice, not a law, and it isn&apos;t one of the {plants.length} seeds.</span>}
            {nothing && <span>That doesn&apos;t mean it isn&apos;t listed. Try another name for it, or <a href="#my-list">check it by name</a>.</span>}</p>
        </div>
      </div>
    </>
  );
}
