"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { HelpReply } from "@/lib/helper/types";
import { LIMITS } from "@/lib/helper/types";
import { stateName } from "@/lib/states";
import { BlockCard, Picks, StateOptions, type Draft } from "./Blocks";
import { X } from "./Helper";
import { EMPTY, noticeBefore, requestFor, startersFor, withReply, type Memory } from "./memory";
import s from "./helper.module.css";

export interface PanelProps { mem: Memory; change: (next: (m: Memory) => Memory) => void; close: () => void; page: string; focusFirst: boolean }

const OFFLINE = "I couldn't reach my server. Check your connection, then try again.";
const WAIT = 35_000; // the server gives up at 25 seconds
const nextId = (m: Memory) => (m.items.at(-1)?.id ?? 0) + 1;

export function Panel({ mem, change, close, page, focusFirst }: PanelProps) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [text, setText] = useState("");
  const [asked, setAsked] = useState(mem.state);
  const [title, setTitle] = useState("");
  const log = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const mine = useRef<HTMLDivElement>(null);
  const running = useRef<AbortController | null>(null);

  // An answer that comes in after this chat was put away belongs to nobody.
  useEffect(() => () => { running.current?.abort(); running.current = null; }, []);

  const last = mem.items.at(-1);
  const stuck = !busy && last?.role === "you";
  const recheck = !busy && last?.role === "me" && mem.state && mem.state !== asked;

  useEffect(() => {
    setTitle(document.querySelector("main h1")?.textContent?.trim() ?? "");
    // On a phone, going straight to the box would pop the keyboard up over the first questions.
    if (mem.open && focusFirst) (window.matchMedia("(pointer: coarse)").matches ? log : box).current?.focus();
  }, [mem.open, focusFirst]);
  // The newest question goes to the top, so a long answer reads from its start.
  const lastMine = mem.items.findLast((i) => i.role === "you")?.id;
  useLayoutEffect(() => {
    if (log.current && mine.current) log.current.scrollTop = mine.current.offsetTop - 12;
  }, [lastMine, mem.items.length, mem.open]);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }, [text]);
  useEffect(() => {
    if (!mem.open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape" && !e.defaultPrevented) close(); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [close, mem.open]);

  async function ask(before: Memory, words: string) {
    const stop = new AbortController();
    running.current = stop;
    setBusy(true);
    setProblem("");
    const slow = setTimeout(() => stop.abort(), WAIT);
    let failure = OFFLINE;
    const { undo } = requestFor(before, words, page);
    try {
      const res = await fetch("/api/help", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(requestFor(before, words, page)), signal: stop.signal });
      const got = await res.json() as HelpReply & { error?: string };
      if (typeof got.error === "string") failure = got.error;
      if (!res.ok || typeof got.text !== "string" || !Array.isArray(got.blocks)) throw new Error("no answer");
      if (running.current !== stop) return;
      change((m) => withReply(m, nextId(m), got, before, !!before.undo && !undo));
      setAsked(got.state);
    } catch {
      if (running.current === stop) setProblem(failure);
    } finally {
      clearTimeout(slow);
      if (running.current === stop) { running.current = null; setBusy(false); }
    }
  }
  function send(words: string, typed = false) {
    const q = words.trim();
    if (!q || busy) return;
    const before = mem;
    change((m) => ({ ...m, items: [...m.items, { id: nextId(m), role: "you", text: q }] }));
    if (typed) setText(""); else log.current?.focus();
    void ask(before, q);
  }
  const again = () => { if (last?.role === "you") { log.current?.focus(); void ask({ ...mem, items: mem.items.slice(0, -1) }, last.text); } };
  function clear() {
    running.current?.abort();
    running.current = null;
    setBusy(false); setProblem(""); setText(""); setAsked("");
    change(() => ({ ...EMPTY, open: true, quiet: true }));
    box.current?.focus();
  }
  /** On a phone the chat covers the page, so opening one of my pages closes it. It's all still here when it's opened again. */
  const follow = () => { if (window.matchMedia("(max-width: 560px)").matches) change((m) => ({ ...m, open: false })); };
  const edit = (id: number, at: number) => (next: Draft) => change((m) => ({ ...m, items: m.items.map((i) => (i.id === id ? { ...i, blocks: i.blocks?.map((b, n) => (n === at ? next : b)) } : i)) }));

  return (
    <section className={s.panel} hidden={!mem.open} role="dialog" aria-label="Plant chat">
      <div className={s.head}>
        <svg className={s.badge} viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="22" fill="#f2c230" /><circle cx="22" cy="22" r="10" fill="#14180f" stroke="#f6efdc" strokeWidth="4" /></svg>
        <h2>Ask Bad Seed</h2>
        {mem.items.length > 0 && <button type="button" className={s.clear} onClick={clear}>Clear</button>}
        <button type="button" className={s.x} aria-label="Close the chat" onClick={close}><X /></button>
      </div>
      <div className={s.state}>
        <label htmlFor="helper-state">Checking for</label>
        <select id="helper-state" value={mem.state} disabled={busy} onChange={(e) => { const state = e.target.value; change((m) => ({ ...m, state })); }}>
          <option value="">Pick a state</option><StateOptions />
        </select>
      </div>
      <div ref={log} className={s.log} role="log" aria-label="Chat" tabIndex={0}>
        <div className={s.me}>
          <p>Hi. I can check plants against your state&apos;s lists, fix a plant list, and write a note to a shop or a report to your state.</p>
          <p className={s.small}>I&apos;m AI + rules and I can be wrong, so open the links I show. Please leave out names and addresses. <a href="/privacy" onClick={follow}>Privacy</a></p>
        </div>
        {!mem.items.length && <Picks picks={startersFor(page, title)} send={send} busy={busy} />}
        {mem.items.map((i) => i.role === "you"
          ? <div key={i.id} ref={i.id === lastMine ? mine : undefined} className={s.you}><span className="sr-only">You: </span>{i.text}</div>
          : (
            <div key={i.id} className={s.me}>
              {i.text.split(/\n+/).filter(Boolean).map((p, n) => <p key={n}>{p}</p>)}
              {i.notice && i.notice !== noticeBefore(mem.items, i.id) && <p className={s.small}>{i.notice}</p>}
              {i.blocks?.map((b, n) => <BlockCard key={n} block={b} last={i === last} edit={edit(i.id, n)} send={send} busy={busy} follow={follow} />)}
            </div>
          ))}
        {busy && <p className={s.busy}>Checking the lists…</p>}
        {stuck && <div className={s.me}><p>{problem || "I didn't get to answer that one."}</p><div className={s.picks}><button type="button" className={s.pick} onClick={again}>Try again</button></div></div>}
        {recheck && <div className={s.picks}><button type="button" className={s.pick} onClick={() => send(`What about ${stateName(mem.state)}?`)}>Check again for {stateName(mem.state)}</button></div>}
      </div>
      <form className={s.ask} onSubmit={(e) => { e.preventDefault(); send(text, true); }}>
        <textarea ref={box} rows={1} value={text} maxLength={LIMITS.listText} aria-label="Type a plant, a list or a question" placeholder="Type a plant or paste a list"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(text, true); } }} />
        <button type="submit" aria-label="Send" disabled={busy || !text.trim()}>
          <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M10 17V3.500M4 9.500l6-6 6 6" fill="none" stroke="currentColor" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      </form>
    </section>
  );
}
