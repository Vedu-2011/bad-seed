/** What the chat remembers in this browser tab, and the message it sends. sessionStorage only: closing the tab wipes it. */
import { STATE_NAMES, stateName } from "@/lib/states";
import { asksUndo } from "@/lib/undo-words";
import { LIMITS, type Block, type HelpReply, type HelpRequest, type ListItem, type Pick, type Turn, type Undo } from "@/lib/helper/types";

export interface Item { id: number; role: "you" | "me"; text: string; blocks?: Block[]; memo?: string; notice?: string }
export interface Memory { open: boolean; quiet: boolean; state: string; list: ListItem[]; listState: string; undo?: Undo; items: Item[]; at?: string;
  /** The list in use came with a page's address, not from them. */
  link?: boolean;
  /** `link` is still on so "undo" can go further back, but the list in use is one they made themselves. */
  theirs?: boolean;
  /** Same question, for the list "undo" goes back to. */
  undoLink?: boolean;
  /** The last list they made themselves, kept here while a page's list is in use. Only going back to it, or making a new one, ends that. */
  own?: Undo;
  /** Lists they made before that one, the newest last. Each "undo" goes one further back. */
  older?: Undo[] }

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

const LISTS_KEPT = 5;
/** Their own list is the one in use again. The list before it, if there is one, is what "undo" goes to next. */
const backOn = (m: Memory): Back => { const own = m.older?.at(-1); return { link: !!own, theirs: !!own, own, older: own && m.older!.length > 1 ? m.older!.slice(0, -1) : undefined, undo: own && { list: own.list, listState: own.listState, mine: true }, undoLink: own ? false : undefined }; };
type Back = { link?: boolean; theirs?: boolean; own?: Undo; older?: Undo[]; undo?: Undo; undoLink?: boolean };
/** On a result page that didn't come from this chat, "my list" means the page's list, so the chat uses that one, says so, and keeps its older one for "undo". Anyone's link can open here. */
export function arrive(m: Memory, page: string): Memory {
  if (!page.startsWith("/result?")) return m;
  if (m.at === page) return m; // the same page again (a reload): what was changed here since then stays
  const given = m.items.some((i) => i.blocks?.some((b) => b.kind === "list" && b.href === page));
  const state = (new URLSearchParams(page.slice(8)).get("state") ?? "").toUpperCase();
  // A page's list they changed is theirs too, and it's the newest one. The one before it stays behind it.
  const changed = m.link && (m.theirs || (m.undo && !m.undo.mine)) && m.list.length ? { list: m.list, listState: m.listState } : undefined;
  // Their own list has one before it too: the one from before a page's list, or from before their last change.
  const differs = (u?: Undo): u is Undo => !!u && u.list.length > 0 && names(u.list) !== names(m.list);
  const behind = changed ? [m.own, m.theirs ? m.undo : undefined] : m.link || !m.list.length ? [] : [m.own, m.undoLink ? undefined : m.undo];
  const add = behind.filter(differs).filter((u, i, all) => i === all.findIndex((o) => names(o.list) === names(u.list)) && !(m.older ?? []).some((o) => names(o.list) === names(u.list)));
  const older = add.length ? [...(m.older ?? []), ...add].slice(-LISTS_KEPT) : m.older;
  const own = m.link ? changed ?? m.own : m.list.length ? { list: m.list, listState: m.listState } : m.own ?? m.undo;
  if (given) {
    // Their own list, seen on its page for another state (the Back button). The page and the chat would answer for two states, so they hear which one I use.
    if (!m.link || m.theirs) return { ...m, at: page, ...(state !== m.state && Object.hasOwn(STATE_NAMES, state) && m.state ? { items: note(m.items, `This page is for ${stateName(state)}, but I'm still answering for ${stateName(m.state)}. Tell me “I'm in ${stateName(state)}” to switch.`) } : {}) };
    const lines = (new URLSearchParams(page.slice(8)).get("list") ?? "").split("\n").map((l) => l.trim().toLowerCase());
    const shows = (list: ListItem[]) => list.some((i) => !i.out) && list.filter((i) => !i.out).every((i) => lines.includes(i.name.trim().toLowerCase()));
    // The page I linked after changing the link's list.
    if (shows(m.list) && m.state === state) return { ...m, at: page };
    // Back on the page of their own list, after someone's link: that list is the one in use again.
    if (own && shows(own.list)) return { ...m, at: page, list: own.list, listState: own.listState, state: own.listState || m.state, ...backOn({ ...m, older: changed ? older : m.older }),
      items: note(m.items, "You're back on your own list, so that's the one I'm using now.") };
  }
  const now = Object.hasOwn(STATE_NAMES, state) ? state : m.state;
  const undo = own && { list: own.list, listState: own.listState, mine: true };
  const place = now ? ` for ${stateName(now)}` : "", back = "To get your earlier list back, say “undo” before you change anything.";
  const text = undo ? (new URLSearchParams(page.slice(8)).get("list") ?? "").trim() ? `This page's list${place} is the one I'm using now. ${back}` : `This page${place} has no list, so I put yours aside. ${back}`
    : now !== m.state ? `This page is for ${stateName(now)}, so I'm using ${stateName(now)} now.` : "";
  return { ...m, at: page, list: [], listState: "", link: true, theirs: undefined, own, older, undo, undoLink: false, state: now, items: text ? note(m.items, text) : m.items };
}
/** A line of my own in the chat, if there is a chat. */
const note = (items: Item[], text: string): Item[] => (items.length ? [...items, { id: Math.max(...items.map((i) => i.id)) + 1, role: "me", text }] : items);

const bytes = (v: unknown): number => new TextEncoder().encode(JSON.stringify(v)).length;

/** The last turns that fit in one message to the server. The oldest go first; the question itself always stays. */
/**
 * The address the question carries. A list's blank and repeated lines are dropped, so padding in a link can't push a plant past the end.
 * When it still doesn't fit, whole lines come off and `cut=1` tells the helper to say so.
 */
export function addressOf(page: string, most: number = LIMITS.listText): string {
  const [path, query = ""] = page.split(/\?(.*)/s);
  if (page.length <= most || !query) return page.slice(0, most);
  const q = new URLSearchParams(query), seen = new Set<string>();
  const lines = (q.get("list") ?? "").split(/[\r\n]+/).map((l) => l.replace(/[\s\p{Cf}]+/gu, " ").trim()).filter((l) => l && !seen.has(l.toLowerCase()) && !!seen.add(l.toLowerCase()));
  const start = `${path}?${new URLSearchParams({ state: (q.get("state") ?? "").slice(0, 2) })}`;
  if (!lines.length) return start.slice(0, most);
  const all = lines.map((l) => encodeURIComponent(l)), keep: string[] = [];
  const room = most - start.length - "&cut=1&list=".length;
  let used = 0;
  for (const l of all) { if (used + l.length + 3 > room) break; keep.push(l); used += l.length + 3; }
  return `${start}${keep.length < all.length ? "&cut=1" : ""}&list=${keep.join("%0A")}`;
}
export function requestFor(m: Memory, message: string, page: string): HelpRequest {
  const past: Turn[] = m.items.map((i) => ({ role: i.role, text: [i.text, i.memo].filter(Boolean).join("\n").slice(0, LIMITS.listText) }));
  const req: HelpRequest = {
    turns: [...past.slice(1 - LIMITS.turns), { role: "you", text: message.slice(0, LIMITS.listText) }],
    state: m.state, page: addressOf(page), list: m.list, ...(m.listState ? { listState: m.listState } : {}), ...(m.undo ? { undo: m.undo } : {}),
  };
  const room = LIMITS.bodyBytes - 200;
  // Anyone can write a page's address, so what it adds goes first. The words of the chat matter more than being able to undo, but not more than a list they made themselves.
  if (bytes(req) > room && req.page.includes("?")) {
    const q = new URLSearchParams(req.page.split("?")[1]);
    req.page = `${req.page.split("?")[0]}?${new URLSearchParams({ state: (q.get("state") ?? "").slice(0, 2), ...(q.get("cut") === "1" ? { cut: "1" } : {}), list: q.get("list") ?? "" })}`.slice(0, LIMITS.listText);
  }
  // To go back to a list, the one in use now isn't needed.
  if (req.undo && asksUndo(message) && bytes(req) > room) { req.list = []; delete req.listState; req.page = req.page.split("?")[0]; }
  else if (!req.undo?.mine && bytes(req) > room) delete req.undo;
  while (req.turns.length > 1 && bytes(req) > room) req.turns.shift();
  if (bytes(req) > room) req.page = req.page.split("?")[0];
  if (bytes(req) > room) delete req.undo;
  return req;
}

const names = (list: ListItem[]): string => JSON.stringify(list.map((i) => [i.name, !!i.out]));
type Sides = { list?: ListItem[]; listState?: string } & Back;
/** Which list "undo" goes back to after this answer, and whose list each one is. */
function lists(m: Memory, r: HelpReply, cut: boolean): Sides {
  const now = names(r.list);
  // I left the list in use out to make room and nothing was undone: it's still there.
  if (!r.list.length && m.list.length && (!r.undo || (m.undo && names(r.undo.list) === names(m.undo.list)))) return { list: m.list, listState: m.listState, link: m.link, own: m.own, undo: m.undo, undoLink: m.undoLink };
  // "Undo" didn't fit in the message, so the answer knows nothing of it. The list is the same, so it still goes to the same place.
  if (cut && m.undo && !r.undo && now === names(m.list)) return { link: m.link, own: m.own, undo: m.undo, undoLink: m.undoLink };
  // Back on the list they made themselves. Taking a plant off can end on the same list, but that's a change of its own.
  if (m.link && m.own && (!m.theirs || /\bI undid the last change\b/.test(r.text)) && now === names(m.own.list) && now !== names(m.list)) return backOn(m);
  const own = m.own && { list: m.own.list, listState: m.own.listState, mine: true };
  if (m.undo && !m.undo.mine && now === names(m.undo.list) && now !== names(m.list)) {
    // An undo. From a page's list, the next one goes back to their own.
    return m.undoLink && own ? { link: true, own: m.own, undo: own, undoLink: false } : { link: m.undoLink, own: m.own, undo: { list: m.list, listState: m.listState }, undoLink: m.link };
  }
  if (!r.undo || r.undo.mine || (m.undo && names(r.undo.list) === names(m.undo.list))) return { link: m.link, own: m.own, undo: r.undo ?? (m.link ? own : undefined), undoLink: m.undoLink };
  // A change. A list with nothing in common with the page's one is a new one of their own.
  const had = new Set(r.undo.list.flatMap((i) => [i.name, i.was ?? i.name].map((n) => n.toLowerCase())));
  return { link: m.link && r.list.some((i) => had.has(i.name.toLowerCase()) || had.has((i.was ?? i.name).toLowerCase())), own: m.own, undo: r.undo, undoLink: m.link };
}
/** Adds an answer. `cut` says the list to go back to was left out of the message. `asked` is the chat as it was when the question went out: if another page's list took over since then, the late answer is only words. */
export const withReply = (m: Memory, id: number, r: HelpReply, asked: Memory = m, cut = false): Memory => ({
  ...m, ...(m.at !== asked.at && (m.list !== asked.list || m.state !== asked.state) ? {} : { state: r.state, list: r.list, listState: r.listState, undo: undefined, theirs: m.theirs, ...lists(m, r, cut) }),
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
