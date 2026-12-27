"use client";
import { useEffect, useId, useRef, useState } from "react";
import type { PickAnswer, PickOption } from "@/lib/pick";
import { MAX_NAME, PICK_BUTTON, PICK_LABEL } from "@/lib/pick-rule";
import type { PickTools } from "./pick-data";
import s from "./verdict.module.css";

const LOADING = "Getting my plant names…";
const CHECK_FAILED = "I couldn't check that name, so I still can't tell. Try its scientific name.";
const LOAD_FAILED = "My plant names didn't load. Check your connection and try again.";

/** One download for every box on the page. A failed one is forgotten, so the next try starts over. */
let tools: Promise<PickTools> | null = null;
function loadTools(): Promise<PickTools> {
  tools ??= import("./pick-data").then((m) => m.fetchTools()).catch((e: unknown) => { tools = null; throw e; });
  return tools;
}

/** The small box under a "Can't tell" that only needs a plant's name. Everything typed here stays in this tab. */
export function NamePick({ state }: { state: string }) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  /** Goes up with every key and pick, so a slow download never answers for older text. */
  const turn = useRef(0);
  const [ready, setReady] = useState<PickTools | null>(null);
  const [options, setOptions] = useState<PickOption[]>([]);
  const [say, setSay] = useState("");
  const [answer, setAnswer] = useState<PickAnswer | null>(null);

  useEffect(() => { if (answer) heading.current?.focus(); }, [answer]);

  async function withTools(run: (t: PickTools, typed: string) => void) {
    const mine = ++turn.current;
    if (!ready) setSay(LOADING);
    const t = ready ?? await loadTools().catch(() => null);
    if (t) setReady(t);
    if (mine !== turn.current) return;
    if (!t) return setSay(LOAD_FAILED);
    try {
      run(t, input.current?.value ?? "");
    } catch {
      show(null, [], CHECK_FAILED);
    }
  }
  const show = (next: PickAnswer | null, list: PickOption[], words: string) => { setAnswer(next); setOptions(list); setSay(words); };
  const suggest = () => withTools((t, typed) => { const found = t.suggest(typed); show(null, found.options, found.say); });
  const check = () => withTools((t, typed) => {
    const reply = t.typed(typed, state);
    if (reply.kind === "answer") show(reply.answer, [], "");
    else show(null, reply.kind === "choose" ? reply.options : [], reply.say);
  });
  const pick = (option: PickOption) => withTools((t) => show(t.pick(option, state), [], ""));

  return (
    <div className={s.pick}>
      <label className={s.label} htmlFor={id}>{PICK_LABEL}</label>
      <input
        id={id} ref={input} className={s.field} type="text" maxLength={MAX_NAME} autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="search"
        aria-describedby={`${id}-say`} onFocus={() => { loadTools().then(setReady, () => undefined); }} onChange={suggest}
        onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); check(); } }}
      />
      <div className={s.btns}><button type="button" className={s.btnAlt} onClick={check}>{PICK_BUTTON}</button></div>
      <p className={s.status} id={`${id}-say`} role="status">{say}</p>
      {options.length > 0 && (
        <ul className={s.options} aria-label="Plants with that name">
          {options.map((o) => (
            <li key={o.symbol}>
              <button type="button" className={s.option} onClick={() => pick(o)}>
                {o.common && <span>{o.common.charAt(0).toUpperCase() + o.common.slice(1)}</span>} <em>{o.name}</em>
                {o.other && <span className={s.otherName}>Other name: {o.other}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {answer && ready && <ready.Answer answer={answer} bundle={ready.bundle} headingRef={heading} />}
    </div>
  );
}
