/** What the chat remembers in this browser tab, and the message it sends. sessionStorage only: closing the tab wipes it. */
import { STATE_NAMES, stateName } from "@/lib/states";
import { LIMITS, type Block, type HelpReply, type HelpRequest, type ListItem, type Pick, type Turn, type Undo } from "@/lib/helper/types";

export interface Item { id: number; role: "you" | "me"; text: string; blocks?: Block[]; memo?: string; notice?: string }
export interface Memory { open: boolean; quiet: boolean; state: string; list: ListItem[]; listState: string; undo?: Undo; items: Item[]; at?: string }

const KEY = "bad-seed-chat";
const KEEP = 40; // messages kept on screen
export const EMPTY: Memory = { open: false, quiet: false, state: "", list: [], listState: "", items: [] };

export function recall(): Memory {
  try {
    const m = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Memory | null;
    if (!m || !Array.isArray(m.items) || !Array.isArray(m.list) || typeof m.state !== "string") return EMPTY;
    return { ...EMPTY, ...m };
  } catch { return EMPTY; }
}
export function remember(m: Memory): void {
  try { sessionStorage.setItem(KEY, JSON.stringify({ ...m, items: m.items.slice(-KEEP) })); } catch { /* private mode or full: the chat still works, it just won't follow to the next page */ }
}

/** The page's address, as the chat needs it. Only the result page's address says something (its state and list). */
export const pageOf = (at: { pathname: string; search: string }): string => (at.pathname === "/result" ? at.pathname + at.search : at.pathname);

/** On a result page that didn't come from this chat, "my list" means the page's list, so the chat uses that one, says so, and keeps its older one for "undo". Anyone's link can open here. */
export function arrive(m: Memory, page: string): Memory {
  if (!page.startsWith("/result?")) return m;
  if (m.at === page) return m; // the same page again (a reload): what was changed here since then stays
  const given = m.items.some((i) => i.blocks?.some((b) => b.kind === "list" && b.href === page));
  const state = (new URLSearchParams(page.slice(8)).get("state") ?? "").toUpperCase();
  if (given) return { ...m, at: page };
  const now = Object.hasOwn(STATE_NAMES, state) ? state : m.state;
  // A second link never takes the place of the list they made themselves.
  const own = m.undo?.mine || !m.list.length ? m.undo : { list: m.list, listState: m.listState }, undo = own && { ...own, mine: true };
  const place = now ? ` for ${stateName(now)}` : "", back = "To get your earlier list back, say “undo” before you change anything.";
  const text = undo ? (new URLSearchParams(page.slice(8)).get("list") ?? "").trim() ? `This page's list${place} is the one I'm using now. ${back}` : `This page${place} has no list, so I put yours aside. ${back}`
    : now !== m.state ? `This page is for ${stateName(now)}, so I'm using ${stateName(now)} now.` : "";
  const items: Item[] = m.items.length && text ? [...m.items, { id: Math.max(...m.items.map((i) => i.id)) + 1, role: "me", text }] : m.items;
  return { ...m, at: page, list: [], listState: "", undo, state: now, items };
}

const bytes = (v: unknown): number => new TextEncoder().encode(JSON.stringify(v)).length;

/** The last turns that fit in one message to the server. The oldest go first; the question itself always stays. */
export function requestFor(m: Memory, message: string, page: string): HelpRequest {
  const past: Turn[] = m.items.map((i) => ({ role: i.role, text: [i.text, i.memo].filter(Boolean).join("\n").slice(0, LIMITS.listText) }));
  const req: HelpRequest = {
    turns: [...past.slice(1 - LIMITS.turns), { role: "you", text: message.slice(0, LIMITS.listText) }],
    state: m.state, page: page.slice(0, LIMITS.listText), list: m.list, ...(m.listState ? { listState: m.listState } : {}), ...(m.undo ? { undo: m.undo } : {}),
  };
  const room = LIMITS.bodyBytes - 200;
  // Anyone can write a page's address, so what it adds goes first. The words of the chat matter more than being able to undo, but not more than a list they made themselves.
  if (bytes(req) > room && req.page.includes("?")) {
    const q = new URLSearchParams(req.page.split("?")[1]);
    req.page = `${req.page.split("?")[0]}?${new URLSearchParams({ state: (q.get("state") ?? "").slice(0, 2), list: q.get("list") ?? "" })}`.slice(0, LIMITS.listText);
  }
  if (!req.undo?.mine && bytes(req) > room) delete req.undo;
  while (req.turns.length > 1 && bytes(req) > room) req.turns.shift();
  if (bytes(req) > room) req.page = req.page.split("?")[0];
  if (bytes(req) > room) delete req.undo;
  return req;
}

const names = (list: ListItem[]): string => JSON.stringify(list.map((i) => [i.name, !!i.out]));
export const withReply = (m: Memory, id: number, r: HelpReply): Memory => ({
  // A list put aside that was too big to send is still here, until it's the one in use again.
  ...m, state: r.state, list: r.list, listState: r.listState, undo: r.undo ?? (m.undo?.mine && names(m.undo.list) !== names(r.list) ? m.undo : undefined),
  items: [...m.items, { id, role: "me", text: r.text, blocks: r.blocks, memo: r.memo, ...(r.notice ? { notice: r.notice } : {}) }],
});

/** The last notice shown above this answer. The same one isn't said again under every reply. */
export const noticeBefore = (items: Item[], id: number): string | undefined => items.findLast((i) => i.id < id && i.notice)?.notice;

/** Three first questions that fit the page. `name` is the plant in the page's own title. */
export function startersFor(page: string, name: string): Pick[] {
  const ask = (label: string, send = label): Pick => ({ label, send });
  const path = page.split("?")[0];
  if (/^\/plant\//.test(path) && name) return [ask(`Is ${name} listed in my state?`), ask(`Which states list ${name}?`), ask(`What can I plant instead of ${name}?`)];
  if (page.startsWith("/result?")) return [ask("Swap the listed ones for me"), ask("Why are these listed?"), ask("Write a note to the shop")];
  if (path === "/extension") return [ask("How do I install the extension?"), ask("Does the extension track me?"), ask("Does it work on my phone?")];
  if (path === "/method") return [ask("Where do your lists come from?"), ask("How often are you wrong?"), ask("What does noxious mean?")];
  return [
    ask("Check butterfly bush, English ivy and lavender for Oregon", "I'm redoing my front yard in Oregon. I'm thinking butterfly bush, English ivy and lavender."),
    ask("Which states ban burning bush?"),
    ask("A shop near me sells Scotch broom. Write them a note."),
  ];
}
