import Link from "next/link";
import { loadBundle, STATES } from "@/lib/data";
import { splitList } from "@/lib/clean";
import { indexFor } from "@/lib/match";
import { verdictFor } from "@/lib/verdict";
import { LIST_KIND_WORDS, RESULT_LABEL } from "@/lib/copy";
import type { VerdictResult } from "@/lib/schema";

const CHIP: Record<VerdictResult, string> = { "Illegal here": "bad", "On invasive list here": "warn", "Not on any list here": "ok", "Can't tell": "na" };
const ICON: Record<VerdictResult, string> = { "Illegal here": "⛔", "On invasive list here": "▲", "Not on any list here": "●", "Can't tell": "?" };

export default async function Result({ searchParams }: { searchParams: Promise<{ state?: string; list?: string }> }) {
  const sp = await searchParams;
  const state = sp.state && STATES[sp.state] ? sp.state : "CA";
  const lines = splitList(sp.list ?? "");
  const bundle = loadBundle();
  const index = indexFor(bundle);
  const verdicts = lines.map((l) => verdictFor(l, state, bundle, index));
  return (
    <>
      <h1>Your plants in {STATES[state]}</h1>
      {lines.length === 0 && <p>I didn't see any plants. <Link href="/">Go back and paste a list.</Link></p>}
      {verdicts.map((v, i) => (
        <section className="card" key={i}>
          <h2>{v.input_text}</h2>
          <span className={`chip ${CHIP[v.result]}`}><span aria-hidden="true">{ICON[v.result]} </span>{RESULT_LABEL[v.result](STATES[state])}</span>
          <p>{v.reason}</p>
          {v.entries.map((e, j) => (
            <p className="note" key={j}>{LIST_KIND_WORDS[e.list_kind](STATES[e.state] ?? state)} — <a href={e.source_url}>{e.list_name} ({e.as_of})</a></p>
          ))}
          {v.entries[0] && <Link href={`/plant/${v.entries[0].usda_symbol}`}>See every state</Link>}
        </section>
      ))}
      <p><Link href="/">Check another list</Link></p>
    </>
  );
}
