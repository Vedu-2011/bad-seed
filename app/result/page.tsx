import Link from "next/link";
import { STATES } from "@/lib/data";
import { checkList, MAX_LINES } from "@/lib/check";
import { cleanPlantName } from "@/lib/clean";
import { VerdictCard } from "@/components/verdict/VerdictCard";
import { FixMyCart } from "@/components/actions/FixMyCart";
import { StatePicker } from "@/components/verdict/StatePicker";
import s from "@/components/verdict/verdict.module.css";

export default async function Result({ searchParams }: { searchParams: Promise<{ state?: string; list?: string }> }) {
  const sp = await searchParams;
  const list = typeof sp.list === "string" ? sp.list : "";
  const r = checkList(list, typeof sp.state === "string" ? sp.state : undefined);
  const name = STATES[r.state];
  /** The same check, with the line the person typed swapped for another name. */
  const recheckFor = (typed: string) => (replacement: string) => {
    const lines = list.split("\n").map((l) => (cleanPlantName(l) === typed ? replacement : l));
    return `/result?${new URLSearchParams({ state: r.state, list: lines.join("\n") }).toString()}`;
  };
  return (
    <>
      <h1>Your plants in {name}</h1>
      {r.total > 0 && <StatePicker state={r.state} list={list} states={STATES} />}
      {r.missing.map((m, i) => <p className={s.missing} key={i}>{m}</p>)}
      {r.total === 0 && (
        <section className={s.panel}>
          <h2>I didn't see any plants</h2>
          <p>Paste one plant name per line, like “Burning bush” or “Scotch broom 1 gal.”</p>
          <p><Link href="/">Go back and paste a list</Link></p>
        </section>
      )}
      {r.capped && <p className={s.missing}>You pasted {r.total} plants. I checked the first {MAX_LINES}. Check the rest in a second batch.</p>}
      <FixMyCart cart={r.cart} />
      {r.items.map(({ v, swaps, draft }, i) => (
        <VerdictCard key={i} v={v} swaps={swaps} draft={draft} missing={r.missing} recheck={recheckFor(v.input_text)} />
      ))}
      <p><Link href="/">Check another list</Link> · <Link href="/method">How I decide</Link></p>
    </>
  );
}
