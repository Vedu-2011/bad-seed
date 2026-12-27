/**
 * What a shopper sees, for tests: the words only an answer uses, the text of a rendered page, and a shop page just big enough to run the extension's card in.
 * Used by tests/confirm-first.test.ts and by the sealed title test (scripts/benchmark/confirm-first/render.check.ts).
 * A test file that calls shop() has to mock "../extension/bundle.json" itself.
 */
import { expect, vi } from "vitest";

/** Words only an answer uses: every chip but "Can't tell", the list rows, the swaps, the cart and the report. */
export const ANSWER = /\b(?:on|named on) (?:any|the federal|[A-Z][\w. ]*?['’]s)\b[^.\n]*\blists?\b|not on any list|not listed|banned|illegal|noxious|invasive|allowed|exempt|Source:|Plant one of these|Fix my cart|Report this|Every list that names/i;
export const text = (html: string) => html.replace(/<(?:p|h\d|li|article|button|summary|section)\b/g, "\n$&").replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
export const cards = (html: string): string[] => html.match(/<article\b.*?<\/article>/gs) ?? [];

export class Node {
  id = ""; textContent = ""; value = ""; hidden = false; kids: Node[] = []; up: Node | null = null; attrs: Record<string, string> = {}; style: Record<string, string> = {};
  on: Record<string, ((e: unknown) => void)[]> = {};
  constructor(readonly tagName: string) {}
  setAttribute(k: string, v: string) { this.attrs[k] = v; if (k === "id") this.id = v; }
  getAttribute(k: string) { return this.attrs[k] ?? null; }
  addEventListener(k: string, f: (e: unknown) => void) { (this.on[k] ??= []).push(f); }
  append(...n: Node[]) { for (const k of n) { k.up = this; this.kids.push(k); } }
  after(n: Node) { n.up = this.up; this.up!.kids.splice(this.up!.kids.indexOf(this) + 1, 0, n); }
  replaceChildren(...n: Node[]) { this.kids = []; this.append(...n); }
  remove() { if (this.up) this.up.kids = this.up.kids.filter((k) => k !== this); }
  get firstChild() { return this.kids[0] ?? null; }
  get firstElementChild() { return this.kids[0] ?? null; }
  every(): Node[] { return [this, ...this.kids.flatMap((k) => k.every())]; }
  querySelector(q: string) { return this.every().find((n) => n.id === q.slice(1)) ?? null; }
  focus() { focused = this; }
  click() { for (const f of this.on.click ?? []) f({}); }
  /** What a shopper sees: hidden parts are left out. */
  all(): string { return this.hidden ? "" : [this.textContent, ...this.kids.map((k) => k.all())].filter(Boolean).join("\n"); }
  button(label: string) { const b = this.every().find((n) => n.tagName === "button" && n.all().replace("\n", "").startsWith(label)); if (!b) throw new Error(`no button “${label}” in\n${this.all()}`); return b; }
}
let focused: Node | null = null;
/** Where the keyboard is. */
export const focus = () => focused;

/** Opens the card on a made-up shop page and gives back the page's body. */
export async function shop(title: string, state = "CA", phone = false): Promise<Node> {
  const body = new Node("body");
  focused = null;
  vi.stubGlobal("chrome", undefined);
  vi.stubGlobal("matchMedia", () => ({ matches: phone }));
  const h1 = { textContent: title };
  vi.stubGlobal("document", {
    body: Object.assign(body, { childNodes: [] }), documentElement: { dataset: { badSeedState: state } }, getElementById: () => null,
    querySelector: (q: string) => (q === "h1" ? h1 : null), querySelectorAll: () => [], createElement: (t: string) => new Node(t),
  });
  await import("../extension/src/content");
  await vi.waitFor(() => expect(body.kids).toHaveLength(1), { timeout: 20_000 }); // the first card is slow on a busy computer
  return body;
}
