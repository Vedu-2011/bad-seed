"use client";
import { useState } from "react";
import { Seed } from "./Seed";

/** One plant on the law list, swapped for a native one at the press of a button. */
export function Swap({ bad, badSays, good, stateName }: { bad: string; badSays: string; good: string; stateName: string }) {
  const [done, setDone] = useState(false);
  return (
    <>
      <div className={`hm-swap${done ? " is-done" : ""}`} aria-live="polite">
        <div className="hm-pl is-bad"><b>{bad}</b><small>{badSays}</small></div>
        <div className="hm-arrow" aria-hidden="true"><span><i /><i /><i /></span></div>
        <div className="hm-pl is-good" aria-hidden={!done}><b>{good}</b><small>Native to {stateName}</small></div>
      </div>
      <div className="hm-foot-row hm-needs-js"><button type="button" className="hm-btn" onClick={() => setDone(!done)}>{done ? "Put it back" : "Fix my cart"} <Seed /></button></div>
    </>
  );
}
