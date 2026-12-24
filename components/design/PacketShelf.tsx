"use client";
import { useRef, useState } from "react";
import type { ReactNode } from "react";

const ON_PHONE = 4;

/**
 * The seed packets. On a phone it starts with four and a button for the rest; home.css does the hiding, only on phones and only when
 * scripts run, so without them every packet shows.
 */
export function PacketShelf({ total, children }: { total: number; children: ReactNode }) {
  const [all, setAll] = useState(false);
  const list = useRef<HTMLUListElement>(null);
  const open = () => {
    setAll(true);
    // the button goes away, so the keyboard moves on to the first packet it uncovered
    requestAnimationFrame(() => list.current?.querySelectorAll("a")[ON_PHONE]?.focus({ preventScroll: true }));
  };
  return (
    <>
      <ul className="hm-packets" ref={list} data-all={all || undefined}>{children}</ul>
      {!all && total > ON_PHONE && <button type="button" className="hm-see-all" onClick={open}>See all {total}</button>}
    </>
  );
}
