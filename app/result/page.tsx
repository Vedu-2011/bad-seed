import { pageMeta } from "@/lib/site";
import Link from "next/link";
import { loadStates } from "@/lib/data";
import { checkList } from "@/lib/check";
import { replacerFor } from "@/lib/clean";
import { loadIndex } from "@/lib/data";
import { nameCheckFor } from "@/lib/match";
import { pastedLines, readableList } from "@/lib/typed";
import { pickerStates, stateName } from "@/lib/states";
import { tookBack, undoFor, yesFor } from "@/lib/confirm";
import { VerdictCard } from "@/components/verdict/VerdictCard";
import { QuestionCard, YES_FORM } from "@/components/verdict/QuestionCard";
import { FixMyCart } from "@/components/actions/FixMyCart";
import { StatePicker } from "@/components/verdict/StatePicker";
import { PreloadFonts } from "@/components/design/PreloadFonts";
import s from "@/components/verdict/verdict.module.css";

// The list is in the address, so a shared link should not end up in a search engine.
export const metadata = {
  ...pageMeta({ path: "/result", title: "Your plant check — Bad Seed", description: "A pasted plant list, up to 50 plants at a time, checked against one state's noxious and invasive lists, with the source for every match." }),
  robots: { index: false },
};

export default async function Result({ searchParams }: { searchParams: Promise<{ state?: string; list?: string; pasted?: string; ok?: string | string[] }> }) {
  const sp = await searchParams;
  const sent = typeof sp.list === "string" ? sp.list : "";
  const { list, pasted: cut } = readableList(sent);
  // One name check for the whole request: the retry links below reuse the answers the list check already found.
  const nameCheck = nameCheckFor(loadIndex());
  const said = [sp.ok ?? []].flat();
  const r = checkList(list, typeof sp.state === "string" ? sp.state : undefined, nameCheck, said);
  // Only the yeses that counted go on to the next check, and the lines the shopper took back.
  const yeses = [...new Set(r.items.flatMap((it) => (it.v ? (it.how === "yes" ? [yesFor(it.text, it.checked.symbol)] : []) : tookBack(said, it.text) ? [undoFor(it.text)] : [])))];
  const waiting = r.items.filter((it) => !it.v).length;
  // Set when the list was too long to send whole and only its start arrived.
  const pasted = pastedLines(sp.pasted, sent.split("\n").length) ?? cut;
  const name = r.invalid ? "" : stateName(r.state);
  // Every state + DC, so a shopper can always recover from a bad link; states with no lists of their own are labelled.
  const states = Object.fromEntries(pickerStates(loadStates()));
  const replace = replacerFor(list, nameCheck);
  /** The same check, with item number `at` swapped for another name. */
  const recheckFor = (at: number) => (replacement: string) => {
    return `/result?${new URLSearchParams([["state", r.state], ["list", replace(at, replacement)], ...(pasted ? [["pasted", String(pasted)]] : []), ...yeses.map((y) => ["ok", y])]).toString()}`;
  };
  const firstNotListed = r.items.findIndex(({ v }) => v?.rung === "NL");
  return (
    <>
      <PreloadFonts />
      <h1>{r.invalid ? "Pick your state" : `Your plants in ${name}`}</h1>
      {r.notice && <p className={s.missing} role="status">{r.notice}</p>}
      {(r.total > 0 || r.invalid) && <StatePicker state={r.state || "CA"} list={list} states={states} pasted={pasted} yeses={yeses} />}
      {r.missing.map((m, i) => <p className={s.missing} key={i}>{m}</p>)}
      {r.total === 0 && !r.invalid && (
        <section className={s.panel}>
          <h2>I didn't see any plants</h2>
          <p>Paste one plant name per line, like “Burning bush” or “Scotch broom 1 gal.”</p>
          <p><a className={s.tap} href="/#my-list">Go back and paste a list</a></p>
        </section>
      )}
      {pasted === "more" && !r.invalid && <p className={s.missing}>Your list was too long to read in one go, so I only checked the start of it. Check the rest in a second batch.</p>}
      {(r.capped || pasted) && pasted !== "more" && !r.invalid && <p className={s.missing}>You pasted {(pasted ?? r.total).toLocaleString("en-US")} {pasted ? "lines" : "plants"}. I checked the first {r.items.length}{pasted ? " plants" : ""}. Check the rest in a second batch.</p>}
      {waiting > 0 && <p className={s.missing}>I ask before I answer. {waiting === 1 ? "1 plant needs" : `${waiting} plants need`} you to say which plant it is. Then I check it in the lists.</p>}
      <FixMyCart cart={r.cart} waiting={waiting} />
      {/* Every button on the cards belongs to this one form, so saying yes works without JavaScript. The pressed button's own answer goes last, so it wins. */}
      {r.items.length > 0 && (
        <form id={YES_FORM} action="/result" method="get">
          <input type="hidden" name="state" value={r.state} />
          <input type="hidden" name="list" value={list} />
          {pasted && <input type="hidden" name="pasted" value={pasted} />}
          {yeses.map((y) => <input type="hidden" name="ok" value={y} key={y} />)}
        </form>
      )}
      {r.items.map((it, i) => (it.v
        ? <VerdictCard key={i} id={`plant-${i + 1}`} v={it.v} swaps={it.swaps} draft={it.draft} missing={r.missing} checked={it.checked} how={it.how} form={YES_FORM} openQuestions={i === firstNotListed} />
        : <QuestionCard key={i} id={`plant-${i + 1}`} line={it} state={r.state} recheck={recheckFor(i)} />
      ))}
      <p><a className={s.tap} href="/#my-list">Check another list</a> · <Link className={s.tap} href="/method">How I decide</Link></p>
    </>
  );
}
