"use client";
import { useEffect, useRef, useState } from "react";
import type { FixedCart } from "@/lib/actions";
import { CopyButton } from "./CopyButton";
import s from "../verdict/verdict.module.css";

/** "Fix my cart": one click shows the list with every flagged plant swapped for a native one, plus a copy button. */
export function FixMyCart({ cart, waiting = 0 }: { cart: FixedCart; waiting?: number }) {
  const [open, setOpen] = useState(false);
  const listRef = useRef<HTMLPreElement>(null);
  // The button goes away once the list shows, so move keyboard focus to the new list instead of losing it.
  useEffect(() => { if (open) listRef.current?.focus(); }, [open]);
  if (cart.changed === 0) return null;
  return (
    <section className={s.panel} aria-labelledby="fix-cart-h">
      <h2 id="fix-cart-h">Fix my cart</h2>
      <p className={s.small}>{cart.changed === 1 ? "1 plant is" : `${cart.changed} plants are`} on a list. I can swap {cart.changed === 1 ? "it" : "each one"} for a plant USDA lists as native to your state.{waiting > 0 && ` I leave ${waiting === 1 ? "the 1 plant you haven't confirmed as it is" : `the ${waiting} plants you haven't confirmed as they are`}.`}</p>
      {!open && <div className={s.btns}><button type="button" className={s.btn} onClick={() => setOpen(true)}>Fix my cart</button></div>}
      {open && (
        <>
          <ul className={`${s.small} ${s.fixes}`}>
            {cart.lines.filter((l) => l.action === "swap" || l.action === "remove").map((l, i) => (
              <li key={i}>
                {l.input} → {l.swap ? <a href={l.swap.url} target="_blank" rel="noreferrer">{l.swap.common.charAt(0).toUpperCase() + l.swap.common.slice(1)} (<em>{l.swap.name}</em>)</a> : "taken out, no native swap in my data"}
              </li>
            ))}
          </ul>
          <pre ref={listRef} tabIndex={-1} role="region" className={s.out} aria-label="Your new list">{cart.text}</pre>
          <div className={s.btns}><CopyButton text={cart.text} label="Copy new list" /></div>
        </>
      )}
    </section>
  );
}
