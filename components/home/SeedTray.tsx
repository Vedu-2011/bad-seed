"use client";
import { useEffect, useMemo, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import type { ListedPlant } from "@/lib/stats";
import { rand } from "./rand";

type Kind = "all" | "law" | "advice";
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const SPREAD_S = 0.7, SHOWS_AT = 0.15;

interface Props { plants: ListedPlant[]; law: number; advice: number; stateName: string }

/** One seed for every listed plant. Point at one, or type a name, to see which plant it is. */
export function SeedTray({ plants, law, advice, stateName }: Props) {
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

  const q = typed.trim().toLowerCase();
  const fits = useMemo(() => plants.map((p) => (kind === "all" || (kind === "law") === p.law) && (!q || `${p.common} ${p.name}`.toLowerCase().includes(q))), [plants, kind, q]);
  const matches = q ? fits.filter(Boolean).length : 0;
  /** A new filter or name moves the panel to the first plant that fits. */
  const look = (nextKind: Kind, text: string) => {
    setKind(nextKind); setTyped(text);
    const want = text.trim().toLowerCase();
    if (!want) return;
    const first = plants.findIndex((p) => (nextKind === "all" || (nextKind === "law") === p.law) && `${p.common} ${p.name}`.toLowerCase().includes(want));
    setOn(first < 0 ? null : first);
    setByName(true);
  };
  const point = (e: MouseEvent | PointerEvent) => {
    const i = (e.target as HTMLElement).dataset.i;
    if (i !== undefined) { setOn(Number(i)); setByName(false); }
  };

  const p = on === null ? null : plants[on];
  const nothing = !p && byName && q !== "";
  const kicker = nothing ? "No match" : !p ? "Point at a seed" : byName && q ? `${matches} ${matches === 1 ? "match" : "matches"} · showing the first` : p.law ? "On a law list" : "On an advice list";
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
          {plants.map((s, i) => <span key={s.name} data-i={i} style={seeds[i]} className={`${s.law ? "is-law" : "is-adv"}${fits[i] ? "" : " is-dim"}${on === i ? " is-on" : ""}`} />)}
        </div>
        <div className={`hm-tell${p ? (p.law ? " is-law" : " is-adv") : ""}`} aria-live="polite">
          <p className="hm-tell-k">{kicker}</p>
          <p className="hm-tell-n">{nothing ? `Not on a ${stateName} list I read.` : !p ? "Which plant is it?" : p.common ? cap(p.common) : p.name}</p>
          <p className="hm-tell-s">{p?.common ? p.name : ""}</p>
          <p className="hm-tell-l">{p && <><i aria-hidden="true" /><span>{p.list}</span></>}</p>
        </div>
      </div>
    </>
  );
}
