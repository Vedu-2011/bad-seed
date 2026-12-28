"use client";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { QUESTION, YES } from "@/lib/confirm-words";
import type { PickOption } from "@/lib/pick";
import { MAX_NAME, PICK_BUTTON, PICK_LABEL, PICK_NOTE } from "@/lib/pick-rule";
import type { PickTools } from "@/components/verdict/pick-data";
import { CHECK_FAILED, LOADING, LOAD_FAILED, loadTools } from "@/components/verdict/pick-tools";
import { answerOf, type HomeAnswer } from "./answer";
import { Seed } from "./Seed";

interface ShopState { code: string; name: string; ask: PickOption; others: PickOption[]; answer: HomeAnswer }
interface Props { name: string; price: string; img: string; credit: string; states: ShopState[] }

type Stage = "idle" | "ask" | "yes" | "pick" | "picked";
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/**
 * The made-up shop page with Bad Seed on it. The question and both answers were worked out by the checker when the page was built; the
 * answer shows only after a yes. "Pick another" searches the real plant names in this tab. Without JavaScript the button opens the
 * same check on the result page.
 */
export function ShopCheck({ name, price, img, credit, states }: Props) {
  const [code, setCode] = useState(states[0].code);
  const [stage, setStage] = useState<Stage>("idle");
  const [picked, setPicked] = useState<PickOption | null>(null);
  const [tools, setTools] = useState<PickTools | null>(null);
  const [options, setOptions] = useState<PickOption[]>([]);
  const [say, setSay] = useState("");
  const head = useRef<HTMLParagraphElement>(null), picker = useRef<HTMLSelectElement>(null), typed = useRef<HTMLInputElement>(null);
  const turn = useRef(0); // goes up with every key and pick, so a slow download never answers for older text
  const now = states.find((s) => s.code === code) ?? states[0];

  // After Back, the browser puts the last picked state back in the menu without telling React.
  useEffect(() => {
    const readPicker = () => { if (picker.current) setCode(picker.current.value); };
    readPicker();
    window.addEventListener("pageshow", readPicker);
    return () => window.removeEventListener("pageshow", readPicker);
  }, []);
  // The button that was pressed is gone after each step, so the keyboard goes to the new words.
  // In the name box only with a mouse, because on a phone the keyboard would cover the plants to pick from.
  useEffect(() => { if (stage !== "idle") (stage === "pick" && matchMedia("(pointer: fine)").matches ? typed : head).current?.focus({ preventScroll: true }); }, [stage]);

  const start = () => { turn.current++; setPicked(null); setOptions([]); setSay(""); setStage("ask"); };
  const openPicker = () => { setOptions(now.others); setSay(""); setStage("pick"); loadTools().then(setTools, () => undefined); };

  async function withTools(run: (t: PickTools, text: string) => void) {
    const mine = ++turn.current;
    if (!tools) setSay(LOADING);
    const t = tools ?? await loadTools().catch(() => null);
    if (t) setTools(t);
    if (mine !== turn.current) return;
    if (!t) return setSay(LOAD_FAILED);
    try { run(t, typed.current?.value ?? ""); } catch { setOptions([]); setSay(CHECK_FAILED); }
  }
  const suggest = () => withTools((t, text) => { const found = t.suggest(text); setOptions(found.options); setSay(found.say); });
  const choose = (o: PickOption) => withTools(() => { setPicked(o); setStage("picked"); });
  const checkTyped = (e: FormEvent) => {
    e.preventDefault();
    withTools((t, text) => {
      const reply = t.typed(text, code);
      if (reply.kind === "answer") { setPicked(reply.answer.option); setStage("picked"); return; }
      setOptions(reply.kind === "choose" ? reply.options : []);
      setSay(reply.say);
    });
  };

  const tag = (words: ReactNode) => <p className="hm-card-tag"><i aria-hidden="true" />{words}</p>;
  /** A plant the reader named was never asked about, so its tag says whose pick it is. */
  const answered = (words: string, plant: PickOption, a: HomeAnswer, extra?: string) => (
    <>
      {tag(`${words}: ${plant.name}`)}
      <p className="hm-card-q" ref={head} tabIndex={-1}>{a.says}</p>
      {a.quote && <blockquote>&quot;{a.quote}&quot;</blockquote>}
      {a.notes.map((n) => <p className="hm-card-sub" key={n}>{n}</p>)}
      {a.source && <p className="hm-card-sub">Source: {a.source}</p>}
      {extra && <p className="hm-card-sub">{extra}</p>}
      <div className="hm-card-btns"><button type="button" className="hm-btn is-ghost" onClick={start}>Start over</button></div>
    </>
  );

  let body: ReactNode = null, law = false;
  if (stage === "ask") body = (
    <>
      {tag("Bad Seed")}
      <p className="hm-card-q" ref={head} tabIndex={-1}>{QUESTION}</p>
      <p className="hm-card-sub">{now.ask.common ? <>{cap(now.ask.common)} · <em>{now.ask.name}</em></> : <em>{now.ask.name}</em>}</p>
      <div className="hm-card-btns">
        <button type="button" className="hm-btn is-white" onClick={() => setStage("yes")}>{YES}</button>
        <button type="button" className="hm-btn is-ghost" onClick={openPicker}>Pick another</button>
      </div>
    </>
  );
  if (stage === "yes") { law = now.answer.law; body = answered("Plant confirmed", now.ask, now.answer); }
  if (stage === "picked" && picked && tools) { const a = answerOf(tools.pick(picked, code).v, tools.bundle); law = a.law; body = answered("Your pick", picked, a, PICK_NOTE); }
  if (stage === "pick") body = (
    <form onSubmit={checkTyped}>
      {tag("Bad Seed")}
      <p className="hm-card-q" ref={head} tabIndex={-1}><label htmlFor="shop-name">{PICK_LABEL}</label></p>
      <input id="shop-name" ref={typed} className="hm-card-find" type="text" maxLength={MAX_NAME} autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="search" aria-describedby="shop-say" onChange={suggest} />
      <p className="hm-card-sub" id="shop-say" role="status">{say}</p>
      {options.length > 0 && (
        <ul aria-label="Plants to pick from">
          {options.map((o) => <li key={o.symbol}><button type="button" onClick={() => choose(o)}><b>{o.common ? cap(o.common) : o.name}</b>{o.common && <em>{o.name}</em>}</button></li>)}
        </ul>
      )}
      <div className="hm-card-btns">
        <button type="submit" className="hm-btn is-white">{PICK_BUTTON}</button>
        <button type="button" className="hm-btn is-ghost" onClick={start}>Back</button>
      </div>
    </form>
  );

  return (
    <div className={`hm-shop${stage === "idle" ? "" : " is-used"}`}>
      <p className="hm-hint"><i aria-hidden="true" />Try it. Press the button.</p>
      <p className="hm-shop-bar"><span>Demo Garden Shop</span><span>made-up store</span></p>
      <div className="hm-shop-pic">
        <img src={img} alt={`Botanical drawing of ${states[0].ask.common}`} width={450} height={600} fetchPriority="high" />
        <small>Drawing: {credit}</small>
      </div>
      <div className="hm-shop-body">
        <p className="hm-shop-name">{name}</p>
        <p className="hm-shop-price">{price} · sample price</p>
        <form className="hm-shop-row" action="/result" method="get" onSubmit={(e) => { e.preventDefault(); start(); }}>
          <input type="hidden" name="list" value={name} />
          <select ref={picker} id="shop-state" name="state" aria-label="Your state" value={code} onChange={(e) => setCode(e.target.value)}>
            {states.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
          </select>
          <button type="submit" className="hm-btn">Check this page <Seed /></button>
        </form>
      </div>
      <div className={`hm-card${body ? " is-open" : ""}${law ? " is-law" : ""}`} aria-live="polite">
        <div>{body && <div className="hm-card-in" key={stage === "pick" ? stage : `${stage} ${code} ${picked?.symbol ?? ""}`}>{body}</div>}</div>
      </div>
    </div>
  );
}
