import Link from "next/link";
import { loadStates } from "@/lib/data";
import { checkList, MAX_LINES } from "@/lib/check";
import { replaceItem } from "@/lib/clean";
import { loadIndex } from "@/lib/data";
import { nameCheckFor } from "@/lib/match";
import { pickerStates, stateName } from "@/lib/states";
import { VerdictCard } from "@/components/verdict/VerdictCard";
import { FixMyCart } from "@/components/actions/FixMyCart";
import { StatePicker } from "@/components/verdict/StatePicker";
import { PreloadFonts } from "@/components/design/PreloadFonts";
import s from "@/components/verdict/verdict.module.css";

export const metadata = { title: "Your plant check — Bad Seed" };

export default async function Result({ searchParams }: { searchParams: Promise<{ state?: string; list?: string }> }) {
  const sp = await searchParams;
  const list = typeof sp.list === "string" ? sp.list : "";
  // One name check for the whole request: the retry links below reuse the answers the list check already found.
  const nameCheck = nameCheckFor(loadIndex());
  const r = checkList(list, typeof sp.state === "string" ? sp.state : undefined, nameCheck);
  const name = r.invalid ? "" : stateName(r.state);
  // Every state + DC, so a shopper can always recover from a bad link; states with no lists of their own are labelled.
  const states = Object.fromEntries(pickerStates(loadStates()));
  /** The same check, with item number `at` swapped for another name. */
  const recheckFor = (at: number) => (replacement: string) => {
    return `/result?${new URLSearchParams({ state: r.state, list: replaceItem(list, at, replacement, nameCheck) }).toString()}`;
  };
  return (
    <>
      <PreloadFonts />
      <h1>{r.invalid ? "Pick your state" : `Your plants in ${name}`}</h1>
      {r.notice && <p className={s.missing} role="status">{r.notice}</p>}
      {(r.total > 0 || r.invalid) && <StatePicker state={r.state || "CA"} list={list} states={states} />}
      {r.missing.map((m, i) => <p className={s.missing} key={i}>{m}</p>)}
      {r.total === 0 && !r.invalid && (
        <section className={s.panel}>
          <h2>I didn't see any plants</h2>
          <p>Paste one plant name per line, like “Burning bush” or “Scotch broom 1 gal.”</p>
          <p><a className={s.tap} href="/#my-list">Go back and paste a list</a></p>
        </section>
      )}
      {r.capped && <p className={s.missing}>You pasted {r.total} plants. I checked the first {MAX_LINES}. Check the rest in a second batch.</p>}
      <FixMyCart cart={r.cart} />
      {r.items.map(({ v, swaps, draft }, i) => (
        <VerdictCard key={i} v={v} swaps={swaps} draft={draft} missing={r.missing} recheck={recheckFor(i)} />
      ))}
      <p><a className={s.tap} href="/#my-list">Check another list</a> · <Link className={s.tap} href="/method">How I decide</Link></p>
    </>
  );
}
