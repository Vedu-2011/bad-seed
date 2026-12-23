"use client";
import { hashId } from "./hash";
import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";
import { INTRO_DONE_EVENT, PIN_QUERY, podState, resetPodState } from "./podState";

/**
 * Everything that moves on the home page. Rules: never tween opacity on text (axe reads it as low contrast); use transform,
 * blur, clip-path, visibility and text-fill-color. The page is right without any of this.
 */
const RISE = "bs-rise", OUT = "bs-out";
const BASE_WITH_SHEET = 0.42, BASE_PLAIN = 0.05;
const PIN_SCREENS = 2.9;
/** The pinned scene's script, in timeline seconds (the scroll scrubs through it). */
const T = { card: 0.7, swap: 1.95, end: 3.1 } as const;
const FILL = {
  onPaper: { dim: "rgb(20 24 15 / .16)", lit: "rgb(20 24 15 / 1)" },
  onField: { dim: "rgb(241 235 210 / .24)", lit: "rgb(241 235 210 / 1)" },
} as const;

const one = <T extends HTMLElement = HTMLElement>(s: string, root: ParentNode = document) => root.querySelector<T>(s);
const all = <T extends HTMLElement = HTMLElement>(s: string, root: ParentNode = document) => Array.from(root.querySelectorAll<T>(s));

function endIntro(): void {
  document.documentElement.classList.remove("mw", "pl", "mr");
  window.dispatchEvent(new Event(INTRO_DONE_EVENT));
}

/** The first 2.5 s as ONE timeline: gold sheet lifts, number rises and counts, letters rise, the card slides in, the action comes in. */
function heroIntro(splits: SplitText[]): void {
  const root = document.documentElement;
  if (!root.classList.contains("mw")) return; // too late (or a phone): the page already shows its final state
  root.classList.add("mr"); // running: the safety timer stands down
  const base = root.classList.contains("pl") ? BASE_WITH_SHEET : BASE_PLAIN;
  const tl = gsap.timeline({ defaults: { ease: OUT }, onComplete: endIntro });
  const sheet = one(".hm-sheet");
  if (sheet && root.classList.contains("pl")) tl.to(sheet, { yPercent: -104, duration: 0.85, ease: "power3.inOut" }, 0.08);

  const num = one("[data-count]");
  if (num) {
    const to = Number(num.dataset.count);
    const n = { v: 0 };
    tl.set(num, { visibility: "visible" }, base)
      .from(num, { yPercent: 60, scaleY: 1.35, transformOrigin: "0% 100%", filter: "blur(14px)", duration: 0.85, clearProps: "transform,filter" }, base)
      .to(n, { v: to, duration: 1.15, ease: "power3.out", onUpdate: () => { num.textContent = Math.round(n.v).toLocaleString("en-US"); } }, base);
  }
  const lines = all(".hm-lines-wide [data-line]");
  if (lines.length) {
    const s = SplitText.create(lines, { type: "chars", aria: "none" });
    splits.push(s);
    tl.set(lines, { visibility: "visible" }, base + 0.2)
      .from(s.chars, { yPercent: 80, rotate: 6, filter: "blur(10px)", duration: 0.7, stagger: 0.011, clearProps: "transform,filter" }, base + 0.2);
  }
  const shot = one(".hm-shot");
  if (shot) {
    tl.set(shot, { visibility: "visible" }, base + 0.3)
      .from(shot, { xPercent: 40, yPercent: -14, rotate: 9, duration: 1.1, ease: "back.out(1.1)", clearProps: "transform" }, base + 0.3);
  }
  const act = one(".hm-ask");
  if (act) {
    tl.set(act, { visibility: "visible" }, base + 0.95)
      .from(act, { y: 90, rotate: 1.5, duration: 0.75, clearProps: "transform" }, base + 0.95);
  }
}

/** Leaving the first screen, the lines slide apart. Leaving the next one, the pod opens wide and the bad seed rolls away to the record. */
function heroOut(wide: boolean): void {
  const hero = one(".hm-hero");
  if (!hero) return;
  const scrub = () => ({ trigger: hero, start: "top top", end: "bottom top", scrub: 0.4 });
  all(".hm-lines-wide [data-line], .hm-lines-phone [data-line]").forEach((el, i) => {
    gsap.to(el, { xPercent: i % 2 ? 2.4 : -2.4, ease: "none", scrollTrigger: scrub() });
  });
  // from 0 on purpose: the intro may still be holding the number lower when this is made
  gsap.fromTo(".hm-num", { yPercent: 0 }, { yPercent: -14, ease: "none", immediateRender: false, scrollTrigger: scrub() });
  const own = one(".hm-own");
  if (!wide || !own) return;
  gsap.to(podState.hero, { open: 1, turn: -0.35, ease: "none", scrollTrigger: { ...scrub(), trigger: own } });
  const land = one("[data-seed-slot]");
  if (land) {
    gsap.fromTo(podState, { fall: 0 }, { fall: 1, ease: "sine.inOut",
      scrollTrigger: { trigger: own, start: "top -4%", endTrigger: land, end: "center 62%", scrub: 0.5 } });
  }
}

/** Words fill from pale to full as the line crosses the screen; a marker wipes in behind the key words. */
function fillWords(el: HTMLElement, splits: SplitText[], tone: keyof typeof FILL, end = "bottom 58%"): void {
  const s = SplitText.create(el, { type: "words", aria: "none" });
  splits.push(s);
  gsap.set(s.words, { webkitTextFillColor: FILL[tone].dim });
  const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 86%", end, scrub: 0.5 } });
  tl.to(s.words, { webkitTextFillColor: FILL[tone].lit, stagger: 0.08, ease: "none", duration: 0.3 }, 0);
  const marks = all(".hm-mark", el);
  if (marks.length) tl.fromTo(marks, { "--mark": 0 }, { "--mark": 1, stagger: 0.4, ease: "none", duration: 0.4 }, "-=1");
}

/* The panels are centered with `translate: 0 -50%` in the CSS. GSAP takes that over as yPercent -50, so -50 is home here. */
/** Wide screens: the scene pins. A shop page, then the real card slides up on it while the pod throws the bad seed out, then
 *  real native plants come in while a good seed takes the empty seat. */
function pinScene(sec: HTMLElement): () => void {
  sec.classList.add("is-pinned");
  const steps = all("[data-step]", sec);
  const [shop, card, swap] = all("[data-panel]", sec);
  let active = -1;
  const setActive = (i: number) => {
    if (i === active) return;
    active = i;
    steps.forEach((s, k) => s.classList.toggle("is-on", k === i));
    const text = one(".hm-step-text", steps[i]);
    if (text) gsap.fromTo(text.children, { y: 44, filter: "blur(8px)" }, { y: 0, filter: "blur(0px)", duration: 0.45, ease: OUT, stagger: 0.06, overwrite: true, clearProps: "filter,transform" });
  };
  setActive(0);
  // cut away, not visibility:hidden, so the Tab key and screen readers still find what is inside
  gsap.set([card, swap], { clipPath: "inset(100%)" });
  gsap.from(shop, { yPercent: 40, rotate: 7, ease: "none", scrollTrigger: { trigger: sec, start: "top 90%", end: "top top", scrub: 0.5 } });
  const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: {
    trigger: sec, start: "top top", end: `+=${PIN_SCREENS * 100}%`, pin: true, scrub: 0.6,
    onUpdate: () => { const t = tl.time(); setActive(t < T.card + 0.25 ? 0 : t < T.swap + 0.25 ? 1 : 2); },
  } });
  tl.fromTo(podState.pin, { open: 0.45, turn: 0 }, { open: 1, turn: -0.18, duration: 0.7, ease: "power1.inOut" }, 0.1)
    .set(card, { clipPath: "none" }, T.card)
    .fromTo(card, { yPercent: 110, rotate: 9 }, { yPercent: -50, rotate: -2, duration: 0.6, ease: "power3.out" }, T.card)
    .to(shop, { scale: 0.94, filter: "blur(3px)", duration: 0.5 }, T.card)
    .fromTo(podState.pin, { eject: 0 }, { eject: 1, duration: 0.95, ease: "power1.in" }, T.card + 0.1)
    .to(card, { xPercent: 240, rotate: 14, duration: 0.6, ease: "power2.in" }, T.swap)
    .set(swap, { clipPath: "none" }, T.swap + 0.15)
    .fromTo(swap, { yPercent: 110, rotate: -7 }, { yPercent: -50, rotate: 1.5, duration: 0.65, ease: "power3.out" }, T.swap + 0.15)
    .to(shop, { yPercent: -56, scale: 0.86, duration: 0.65 }, T.swap + 0.15)
    .fromTo(podState.pin, { swap: 0 }, { swap: 1, duration: 0.7, ease: "bounce.out" }, T.swap + 0.2)
    .to(podState.pin, { turn: 0.1, open: 0.8, duration: 0.6 }, T.swap + 0.3)
    .to({}, { duration: 0.01 }, T.end);
  // Tab key: scroll to the moment the focused panel is on screen
  const arrive = [0, T.card + 0.62, T.end];
  const focus = (e: FocusEvent) => {
    const el = e.target as HTMLElement;
    const i = steps.findIndex((s) => s.contains(el));
    const st = tl.scrollTrigger;
    if (i < 0 || !st || !el.matches(":focus-visible")) return;
    window.scrollTo({ top: st.start + (arrive[i] / tl.duration()) * (st.end - st.start) - 2 });
  };
  sec.addEventListener("focusin", focus);
  return () => { sec.classList.remove("is-pinned"); sec.removeEventListener("focusin", focus); steps.forEach((s) => s.classList.remove("is-on")); };
}

/** Phones and tablets: the steps stay stacked and each panel rises as it comes in. */
function stackedPanels(): void {
  all("[data-panel]").forEach((el, i) => {
    gsap.fromTo(el, { y: 80, rotate: i % 2 ? -4 : 4 }, { y: 0, rotate: 0, ease: "none", scrollTrigger: { trigger: el, start: "top 98%", end: "top 62%", scrub: 0.5 } });
  });
}

/** Wide screens: the row of packets pins and slides sideways. Phones swipe it. */
function packetRow(sec: HTMLElement): () => void {
  const view = one("[data-row-view]", sec), track = one("[data-row-track]", sec);
  if (!view || !track) return () => {};
  sec.classList.add("is-pinned");
  const distance = () => Math.max(0, track.scrollWidth - view.clientWidth);
  const cards = all(".hm-packet", track);
  const slide = gsap.to(track, { x: () => -distance(), ease: "none",
    scrollTrigger: { trigger: sec, start: "top top", end: () => `+=${distance()}`, pin: true, scrub: 0.6, invalidateOnRefresh: true } });
  gsap.from(cards, { y: 190, rotate: (i: number) => (i % 2 ? 12 : -12), duration: 0.95, ease: OUT, stagger: 0.07, clearProps: "transform",
    scrollTrigger: { trigger: sec, start: "top 88%", once: true } });
  // Tab key: bring the focused packet on screen by scrolling the page to its place in the slide
  const focus = (e: FocusEvent) => {
    const li = (e.target as HTMLElement).closest("li");
    const st = slide.scrollTrigger;
    if (!li || !st) return;
    view.scrollLeft = 0;
    if ((e.target as HTMLElement).matches(":focus-visible")) window.scrollTo({ top: st.start + Math.min(distance(), Math.max(0, li.offsetLeft - 80)) });
  };
  track.addEventListener("focusin", focus);
  return () => { sec.classList.remove("is-pinned"); track.removeEventListener("focusin", focus); };
}

/** Buttons marked [data-magnetic] pull a little toward the mouse; [data-tilt] panels lean. Mouse only. */
function pointerFeel(): () => void {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return () => {};
  const offs = all("[data-magnetic], [data-tilt]").map((el) => {
    const pull = el.hasAttribute("data-magnetic");
    if (!pull) gsap.set(el, { transformPerspective: 1000 });
    const a = gsap.quickTo(el, pull ? "x" : "rotationY", { duration: 0.5, ease: "power3.out" });
    const b = gsap.quickTo(el, pull ? "y" : "rotationX", { duration: 0.5, ease: "power3.out" });
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - r.left) / r.width - 0.5, dy = (e.clientY - r.top) / r.height - 0.5;
      if (pull) { a(dx * 16); b(dy * 12); } else { a(dx * 12); b(dy * -10); }
    };
    const leave = () => { a(0); b(0); };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); };
  });
  return () => offs.forEach((f) => f());
}

const PLACE_KEY = "bs-home-y";
/**
 * The browser jumps to #check (or back to where you were) before the pinned scenes add their scroll length, so it lands in the
 * wrong scene. Once the page has its real length, go to the right place. Returns a cleanup.
 */
function keepPlace(lenis: Lenis): () => void {
  const save = () => { try { sessionStorage.setItem(PLACE_KEY, String(Math.round(window.scrollY))); } catch { /* private mode */ } };
  window.addEventListener("pagehide", save);
  if (window.matchMedia(PIN_QUERY).matches) {
    const how = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type;
    let y = -1; // -1: nothing saved. 0 is a real place: the top
    if (how === "reload" || how === "back_forward") { try { const s = sessionStorage.getItem(PLACE_KEY); if (s !== null) y = Number(s); } catch { /* private mode */ } }
    const target = location.hash.length > 1 ? document.getElementById(hashId(location.hash)) : null;
    if (y >= 0) lenis.scrollTo(y, { immediate: true, force: true });
    else if (target) lenis.scrollTo(target, { immediate: true, force: true });
  }
  return () => window.removeEventListener("pagehide", save);
}

export function startHome(): () => void {
  gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase);
  CustomEase.create(RISE, "0.65,0,0.35,1");
  CustomEase.create(OUT, "0.23,1,0.32,1");
  resetPodState();
  const splits: SplitText[] = [];

  const lenis = new Lenis({ autoRaf: false, lerp: 0.11, anchors: true });
  lenis.on("scroll", ScrollTrigger.update);
  // the menu steps aside while you read down the page, and comes back on the first scroll up
  const bar = one("header.top");
  lenis.on("scroll", (l: Lenis) => { if (l.direction) bar?.classList.toggle("is-away", l.direction > 0 && l.scroll > window.innerHeight * 0.4); });
  const raf = (t: number) => lenis.raf(t * 1000);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);

  const intro = gsap.context(() => heroIntro(splits));
  const mm = gsap.matchMedia();
  // in page order, so everything below a pinned scene measures the extra scroll length
  mm.add({ pin: PIN_QUERY, flow: `not all and ${PIN_QUERY}` }, (c) => {
    const pin = !!c.conditions?.pin;
    const mine: SplitText[] = [];
    heroOut(window.matchMedia("(min-width: 768px)").matches);
    all("[data-fill='paper']").forEach((el) => fillWords(el, mine, "onPaper"));
    const rec = one(".hm-record");
    if (rec) gsap.from(rec, { y: 140, rotate: 5, ease: "none", scrollTrigger: { trigger: rec, start: "top bottom", end: "top 60%", scrub: 0.5 } });
    const offs: (() => void)[] = [];
    const scene = one("[data-pin]"), row = one("[data-row]");
    if (pin && scene) offs.push(pinScene(scene)); else stackedPanels();
    if (row) {
      const h = one("[data-fill='field']", row);
      if (h) fillWords(h, mine, "onField", "top 30%");
      if (pin) offs.push(packetRow(row));
    }
    const word = one("[data-bgword]");
    if (word) gsap.fromTo(word, { xPercent: 12 }, { xPercent: -22, ease: "none", scrollTrigger: { trigger: word.parentElement, start: "top bottom", end: "bottom top", scrub: 0.6 } });
    const close = one("[data-close]");
    if (close) {
      const s = SplitText.create(close, { type: "chars,words", aria: "auto" });
      mine.push(s);
      gsap.from(s.chars, { yPercent: 90, rotate: 7, filter: "blur(10px)", duration: 0.8, ease: OUT, stagger: 0.018, clearProps: "transform,filter", scrollTrigger: { trigger: close, start: "top 84%", once: true } });
    }
    const form = one(".hm-close .packet");
    if (form) gsap.from(form, { y: 160, rotate: 3, ease: "none", scrollTrigger: { trigger: form, start: "top bottom", end: "top 66%", scrub: 0.5 } });
    return () => { offs.forEach((f) => f()); mine.forEach((s) => s.revert()); };
  });
  const offFeel = pointerFeel();
  ScrollTrigger.refresh();
  lenis.resize();
  const offPlace = keepPlace(lenis);
  const settle = () => ScrollTrigger.refresh();
  document.fonts?.ready.then(settle).catch(() => {});

  return () => {
    offFeel();
    offPlace();
    mm.revert();
    intro.revert();
    splits.forEach((s) => s.revert());
    gsap.ticker.remove(raf);
    lenis.destroy();
    bar?.classList.remove("is-away");
    resetPodState();
  };
}
