import { pageMeta } from "@/lib/site";
import Link from "next/link";
import { loadStates } from "@/lib/data";
import { checkList, MAX_LINES } from "@/lib/check";
import { replacerFor } from "@/lib/clean";
import { loadIndex } from "@/lib/data";
import { matchName, nameCheckFor } from "@/lib/match";
import { pastedLines, readableList } from "@/lib/typed";
import { pickerStates, stateName } from "@/lib/states";
import { AiRead } from "@/components/verdict/AiRead";
import { linesForAi, movedReads, parseReads, writeReads } from "@/lib/ai-reader/lines";
import { givenReads, serverSecret, symbolsOf } from "@/lib/ai-reader/secret";
import { readerReady } from "@/lib/ai-reader/store";
import { aiOn } from "@/lib/ai-reader/surfaces";
import { VerdictCard } from "@/components/verdict/VerdictCard";
import { FixMyCart } from "@/components/actions/FixMyCart";
import { StatePicker } from "@/components/verdict/StatePicker";
import { PreloadFonts } from "@/components/design/PreloadFonts";
import s from "@/components/verdict/verdict.module.css";

// The list is in the address, so a shared link should not end up in a search engine.
export const metadata = {
  ...pageMeta({ path: "/result", title: "Your plant check — Bad Seed", description: "A pasted plant list, up to 50 plants at a time, checked against one state's noxious and invasive lists, with the source for every match." }),
  robots: { index: false },
};

export default async function Result({ searchParams }: { searchParams: Promise<{ state?: string; list?: string; pasted?: string; read?: string }> }) {
  const sp = await searchParams;
  const sent = typeof sp.list === "string" ? sp.list : "";
  const { list, pasted: cut } = readableList(sent);
  // One name check for the whole request: the retry links below reuse the answers the list check already found.
  const nameCheck = nameCheckFor(loadIndex());
  // What the AI read, line by line, if the person asked it to. Only used for lines my own reader couldn't read.
  const ai = aiOn("paste"), given = ai ? givenReads(parseReads(sp.read), list, serverSecret(process.env)) : new Map<number, string>();
  const state = typeof sp.state === "string" ? sp.state : undefined;
  // My own answer comes first. A line keeps it when a part of it has an answer without a USDA plant (a name a law prints in its own way).
  const mine = given.size ? checkList(list, state, nameCheck).items : [];
  const reads = new Map([...given].filter(([line]) => mine.every((i) => i.line !== line || i.v.rung === "CT" || matchName(i.v.input_text, loadIndex()).usda_symbol)));
  const r = checkList(list, state, nameCheck, symbolsOf(reads));
  // Set when the list was too long to send whole and only its start arrived.
  const pasted = pastedLines(sp.pasted, sent.split("\n").length) ?? cut;
  const name = r.invalid ? "" : stateName(r.state);
  // Every state + DC, so a shopper can always recover from a bad link; states with no lists of their own are labelled.
  const states = Object.fromEntries(pickerStates(loadStates()));
  const replace = replacerFor(list, nameCheck);
  const lineCount = (text: string) => text.split("\n").length;
  /** The same check, with item number `at` swapped for another name. */
  const recheckFor = (at: number, line: number) => (replacement: string) => {
    const next = replace(at, replacement), read = writeReads(movedReads(reads, line, lineCount(next) - lineCount(list)));
    return `/result?${new URLSearchParams({ state: r.state, list: next, ...(pasted ? { pasted: String(pasted) } : {}), ...(read ? { read } : {}) }).toString()}`;
  };
  const guessed = r.items.filter((i) => i.guess).map((i) => i.line);
  // A line the AI already answered isn't offered again, also when another part of it is still "Can't tell".
  const askable = ai && !r.invalid ? linesForAi(list, loadIndex(), nameCheck, MAX_LINES).filter((l) => !guessed.includes(l.line) && r.items.some((i) => i.line === l.line && i.v.rung === "CT") && !r.items.some((i) => i.line === l.line && i.ai)) : [];
  return (
    <>
      <PreloadFonts />
      <h1>{r.invalid ? "Pick your state" : `Your plants in ${name}`}</h1>
      {r.notice && <p className={s.missing} role="status">{r.notice}</p>}
      {(r.total > 0 || r.invalid) && <StatePicker state={r.state || "CA"} list={list} states={states} pasted={pasted} read={writeReads(reads)} />}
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
      <FixMyCart cart={r.cart} />
      {askable.length > 0 && <AiRead key={list} ready={readerReady(process.env)} lines={askable} guessed={guessed} state={r.state} list={list} pasted={pasted ? String(pasted) : ""} read={writeReads(reads)} />}
      {r.items.map(({ v, swaps, draft, at, line, ai: aiName, guess }, i) => (
        <VerdictCard key={i} v={v} swaps={swaps} draft={draft} missing={r.missing} recheck={recheckFor(at, line)} aiName={aiName} guess={guess} />
      ))}
      <p><a className={s.tap} href="/#my-list">Check another list</a> · <Link className={s.tap} href="/method">How I decide</Link></p>
    </>
  );
}
