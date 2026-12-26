// The chat panel's own code: what it remembers, what it sends, and how it draws a card.
import fs from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BlockCard } from "@/components/helper/Blocks";
import { arrive, EMPTY, noticeBefore, pageOf, recall, remember, requestFor, startersFor, withReply, type Memory } from "@/components/helper/memory";
import { readRequest } from "@/lib/helper/request";
import { LIMITS, type Block } from "@/lib/helper/types";
import { linkFor } from "@/lib/typed";
import { chatByRules, everything } from "./helper-fake";

const post = (body: unknown) => readRequest(new Request("http://x.test/api/help", { method: "POST", headers: { "content-type": "application/json", origin: "http://x.test", host: "x.test" }, body: JSON.stringify(body) }));
const chat = (n: number, text: string): Memory => ({ ...EMPTY, state: "OR", items: Array.from({ length: n }, (_, i) => ({ id: i + 1, role: i % 2 ? "me" as const : "you" as const, text: `${i} ${text}`, ...(i % 2 ? { memo: "shown" } : {}) })) });
const draw = (block: Block, last = true) => renderToStaticMarkup(createElement(BlockCard, { block, last, busy: false, edit: () => {}, send: () => {}, follow: () => {} }));

describe("the message it sends", () => {
  it("is one my server reads: the last 8 turns, the question last", async () => {
    const req = requestFor(chat(14, "hello"), "is ivy listed", "/");
    expect(req.turns).toHaveLength(LIMITS.turns);
    expect(req.turns.at(-1)).toEqual({ role: "you", text: "is ivy listed" });
    expect(req.turns.at(-2)?.text).toContain("shown");
    expect((await post(req)).ok).toBe(true);
  });
  it("still fits after long lists and a long page address", async () => {
    const long = Array.from({ length: 50 }, (_, i) => `Japanese honeysuckle ×${i}`).join("\n");
    const m = { ...chat(10, long.repeat(4)), list: Array.from({ length: 50 }, (_, i) => ({ name: `Japanese honeysuckle “${i}”` })) };
    const got = await post(requestFor(m, long, linkFor("OR", long)));
    expect(got.ok && got.value.turns.at(-1)?.text).toBe(long);
  });
  it("sends no more of the page's address than the server uses", () => {
    expect(pageOf({ pathname: "/plant/HEHE", search: "?from=mail" })).toBe("/plant/HEHE");
    expect(pageOf({ pathname: "/result", search: "?state=OR&list=ivy" })).toBe("/result?state=OR&list=ivy");
  });
});

describe("what the tab remembers", () => {
  afterEach(() => vi.unstubAllGlobals());
  const tab = (start?: string) => { const box = new Map(start === undefined ? [] : [["bad-seed-chat", start]]); vi.stubGlobal("sessionStorage", { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => box.set(k, v) }); return box; };
  it("comes back on the next page", () => { tab(); remember(chat(3, "x")); expect(recall()).toEqual(chat(3, "x")); });
  it("starts fresh when what is there can't be read", () => { for (const bad of ["{", "null", "[]", '{"items":1}', '"x"']) { tab(bad); expect(recall()).toEqual(EMPTY); } });
  it("works when the browser won't save", () => { vi.stubGlobal("sessionStorage", undefined); expect(() => remember(EMPTY)).not.toThrow(); expect(recall()).toEqual(EMPTY); });
  it("on someone's own result page, uses the page's list, says so and keeps the old one for undo; on the page the chat linked, keeps it", () => {
    const href = linkFor("OR", "Deerbrush");
    const m = withReply({ ...EMPTY, state: "OR" }, 1, { text: "", blocks: [{ kind: "list", state: "OR", lines: [], out: [], href }], state: "OR", list: [{ name: "Deerbrush" }], listState: "OR", memo: "", mode: "code" });
    expect(arrive(m, href)).toEqual({ ...m, at: href });
    expect(arrive(m, "/method")).toBe(m);
    expect(arrive(m, "/result?state=TX&list=ivy")).toMatchObject({ list: [], listState: "", state: "TX", undo: { list: m.list, listState: "OR" }, items: [...m.items, { id: 2, role: "me", text: expect.stringMatching(/Texas.*“undo”/) }] });
  });
});

describe("the first questions", () => {
  const pages: [string, string][] = [["/", ""], ["/method", ""], ["/extension", ""], ["/plant/HEHE", "English ivy"], [linkFor("OR", "English ivy\nLavandula angustifolia"), ""]];
  it.each(pages)("on %s each gets a real answer with the AI off", async (page, name) => {
    const starters = startersFor(page, name);
    expect(starters).toHaveLength(3);
    for (const q of starters) {
      const [r] = await chatByRules([q.send], { page });
      expect(everything(r), q.send).not.toMatch(/Tell me your state and what you want to plant|I can only help/i);
      expect(r.blocks.length + r.text.length, q.send).toBeGreaterThan(40);
    }
  });
});

describe("the cards", () => {
  it("draws words as words, never as page code", () => {
    const html = draw({ kind: "links", links: [{ label: "<img src=x onerror=alert(1)>", href: "javascript:alert(1)" }, { label: "far", href: "//evil.test" }, { label: "back", href: "/\\evil.test" }, { label: "how", href: "/method#count" }, { label: "office", href: "https://www.oregon.gov/" }] });
    expect(html).not.toMatch(/<img|javascript:|evil/);
    expect(html).toContain('href="/method#count"');
    expect(html).toContain('href="https://www.oregon.gov/"');
  });
  it("only offers next steps and the state menu under the newest answer", () => {
    for (const b of [{ kind: "pickState" }, { kind: "next", picks: [{ label: "Go", send: "go" }] }] as Block[]) { expect(draw(b)).not.toBe(""); expect(draw(b, false)).toBe(""); }
  });
  it("the AI being off is said once, not under every answer", () => {
    const off = "The AI is off right now, so my rules are answering.", me = (id: number, notice?: string) => ({ id, role: "me" as const, text: "x", ...(notice ? { notice } : {}) });
    const items = [me(1, off), me(2), me(3, off), me(4, "The AI was too slow, so my rules took this one."), me(5, off)];
    expect(items.filter((i) => i.notice && i.notice !== noticeBefore(items, i.id)).map((i) => i.id)).toEqual([1, 4, 5]);
  });
  it("a draft can be edited and says it isn't sent", () => {
    const html = draw({ kind: "draft", label: "Note", subject: "A plant", body: "Hello", email: false });
    expect(html).toContain("I never send it; you do.");
    expect(html).toMatch(/<textarea[^>]*>Hello<\/textarea>/);
  });
});

it("the greeting comes and goes with no motion, and the panel still opens with its own", () => {
  const css = fs.readFileSync("components/helper/helper.module.css", "utf8");
  const rules = [...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)].filter(([, on]) => /\.hello(?![A-Za-z])/.test(on));
  expect(rules.length).toBeGreaterThan(0);
  for (const [, on, body] of rules) expect(body, on).not.toMatch(/transition|animation/);
  expect(css).toMatch(/\.root \.panel \{[^}]*animation: rise/);
});
