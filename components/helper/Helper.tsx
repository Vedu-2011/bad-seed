"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import type { PanelProps } from "./Panel";
import { arrive, EMPTY, pageOf, recall, remember, type Memory } from "./memory";
import s from "./helper.module.css";

const BUTTONS = "button, .btn, .pill, .hm-btn, input, select, textarea, summary, footer a";
/** True when a button or field of the page sits under this part of the chat, so the chat steps aside until it has scrolled past. */
function covers(el: HTMLElement | null, root: HTMLElement): boolean {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return [...document.querySelectorAll<HTMLElement>(BUTTONS)].some((b) => {
    if (root.contains(b)) return false;
    const q = b.getBoundingClientRect();
    return q.width > 0 && q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top;
  });
}

/** Says which page this is, now and after every link inside the site (those don't load the chat again). */
function Where({ onPage }: { onPage: (page: string) => void }) {
  const path = usePathname(), query = useSearchParams();
  useEffect(() => onPage(pageOf(window.location)), [path, query, onPage]);
  return null;
}

/** The round button at the bottom of every page. The chat itself is only downloaded when it is pressed. */
export function Helper() {
  const [mem, setMem] = useState<Memory>(EMPTY);
  const [page, setPage] = useState("");
  const [Panel, setPanel] = useState<ComponentType<PanelProps> | null>(null);
  const [failed, setFailed] = useState(false);
  const [hello, setHello] = useState(false);
  const [aside, setAside] = useState({ button: false, hello: false });
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const pressed = useRef(false);
  const started = useRef(false);
  const [visit, setVisit] = useState(0);

  const change = useCallback((next: (m: Memory) => Memory) => setMem((m) => { const n = next(m); remember(n); return n; }), []);
  const load = useCallback(() => {
    setFailed(false);
    import("./Panel").then((m) => setPanel(() => m.Panel), () => setFailed(true));
  }, []);

  // What this tab remembers can only be read in the browser, after the page is up.
  const onPage = useCallback((at: string) => {
    const saved = started.current ? null : recall();
    started.current = true;
    change((m) => arrive(saved ?? m, at));
    setPage(at);
    if (saved?.open) load();
  }, [load, change]);
  // The Back button can bring a page back as it was left. What this tab remembers may have changed or been cleared since, so it's read again.
  useEffect(() => {
    const back = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      started.current = false;
      setHello(false);
      setVisit((n) => n + 1);
      onPage(pageOf(window.location));
    };
    window.addEventListener("pageshow", back);
    return () => window.removeEventListener("pageshow", back);
  }, [onPage]);
  const here = page !== "";
  useEffect(() => {
    if (!here) return;
    const m = recall();
    if (m.open || m.quiet) return;
    const t = setTimeout(() => setHello(true), 1000);
    return () => clearTimeout(t);
  }, [here]);

  useEffect(() => {
    if (!page || mem.open) return;
    let frame = 0;
    const look = () => {
      frame = 0;
      if (root.current) setAside({ button: covers(button.current, root.current), hello: covers(bubble.current, root.current) });
    };
    const soon = () => { frame ||= requestAnimationFrame(look); };
    soon();
    window.addEventListener("scroll", soon, { passive: true });
    window.addEventListener("resize", soon);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", soon); window.removeEventListener("resize", soon); };
  }, [page, mem.open, hello]);

  const open = () => { pressed.current = true; setHello(false); load(); change((m) => ({ ...m, open: true, quiet: true })); };
  const close = useCallback(() => {
    change((m) => ({ ...m, open: false }));
    requestAnimationFrame(() => button.current?.focus());
  }, [change]);

  const where = <Suspense fallback={null}><Where onPage={onPage} /></Suspense>;
  if (!page) return where;
  const showing = mem.open && Panel;
  return (
    <>{where}
    <div ref={root} className={`${s.root} ${page.startsWith("/demo-shop") ? s.left : ""}`}>
      {Panel && <Panel key={visit} mem={mem} change={change} close={close} page={page} focusFirst={pressed.current} />}
      {!mem.open && hello && (
        <div ref={bubble} className={`${s.hello} ${aside.hello || aside.button ? s.aside : ""}`}>
          <button type="button" className={s.helloText} onClick={open}>Planning a yard? I can check your plants.</button>
          <button type="button" className={s.helloX} aria-label="Hide this message" onClick={() => { setHello(false); change((m) => ({ ...m, quiet: true })); button.current?.focus(); }}><X /></button>
        </div>
      )}
      {failed && mem.open && <p className={s.failed} role="alert">The chat didn&apos;t load. Check your connection and press the button again.</p>}
      <button ref={button} type="button" className={`${s.launch} ${showing ? s.launchOpen : ""} ${aside.button && !mem.open ? s.aside : ""}`}
        aria-label={showing ? "Close the plant chat" : "Open the plant chat"} aria-expanded={!!showing} onClick={showing ? close : open}>
        {showing ? <X /> : <Bubble />}
      </button>
    </div></>
  );
}

export const X = () => <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg>;
const Bubble = () => (
  <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
    <path d="M16 4.5C8.8 4.5 3.5 9 3.5 15c0 3.300 1.600 6.100 4.200 8l-.9 5.100 5.600-2.900c1.100.2 2.300.3 3.600.3 7.200 0 12.500-4.500 12.500-10.500S23.200 4.500 16 4.500z" fill="currentColor" />
    <path d="M16 20.500v-6.500M16 15.800c-3.600 0-5-1.900-5-4.600 3.300 0 5 1.600 5 4.600zM16 14c0-2.700 1.700-4.300 5-4.300 0 2.700-1.500 4.300-5 4.300z" fill="#f2c230" stroke="#f2c230" strokeWidth="1.400" strokeLinejoin="round" strokeLinecap="round" />
  </svg>
);
