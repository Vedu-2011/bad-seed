// /privacy has to stay true. These tests fail when the code starts to store, send or read something the page doesn't mention.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Home from "@/app/page";
import Privacy from "@/app/privacy/page";
import { SiteFrame } from "@/components/design/SiteFrame";

vi.mock("next/navigation", () => ({ usePathname: () => "/method" }));

const words = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const page = renderToStaticMarkup(createElement(Privacy));
const said = words(page);
const footerOf = (html: string) => html.slice(html.lastIndexOf("<footer"));

const filesIn = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
  const path = join(dir, f);
  return statSync(path).isDirectory() ? filesIn(path) : /\.(tsx?|js)$/.test(f) ? [path] : [];
});
const code = ["app", "components", "lib", "extension/src", "public/design"].flatMap(filesIn).filter((f) => f !== "app/privacy/page.tsx");
/** Every "file: what it calls" in the shipped code that matches. */
const uses = (re: RegExp) => [...new Set(code.flatMap((f) => (readFileSync(f, "utf8").match(re) ?? []).map((m) => `${f}: ${m}`)))].sort();

describe("the privacy page is one tap from every page", () => {
  it("home footer", () => expect(footerOf(renderToStaticMarkup(createElement(Home)))).toContain('<a href="/privacy">Privacy</a>'));
  it("the footer every other page shares", () => {
    const frame = renderToStaticMarkup(createElement(SiteFrame, { checked: "today", isSample: false, children: null }));
    expect(footerOf(frame)).toContain('<a href="/privacy">Privacy</a>');
  });
});

describe("what the page says is what the code does", () => {
  it("no cookies, no long-term storage, no trackers", () => {
    expect(uses(/document\.cookie|\bcookies\(|localStorage|indexedDB|sendBeacon|XMLHttpRequest|WebSocket|EventSource|google-analytics|gtag\(|@vercel\/(?:analytics|speed-insights)/g)).toEqual([]);
  });
  it("only the chat is saved in the browser, for this tab: the other code that would is the old opening animation, which no page loads", () => {
    const old = ["components/motion/HomeMotion.tsx", "lib/motion/home.ts"];
    expect(uses(/sessionStorage\.setItem/g).map((u) => u.split(": ")[0])).toEqual(["components/helper/memory.ts", ...old]);
    expect(uses(/(?:from |import\()"[^"]*motion\/(?:HomeMotion|home)"/g).filter((u) => !old.includes(u.split(": ")[0]))).toEqual([]);
    expect(said).toContain("The site doesn't use cookies. It saves a few things in your browser, and only until you close the tab: the chat and its plant list, the state you picked in it, the address of your last answer page, and whether you opened the chat or closed its hello message.");
  });
  it("three requests from the page's own code: an empty one that wakes my server, the chat's question, and the names file, which gets nothing typed", () => {
    // The question counter's two stores, on my server only: Netlify's, and the Redis one for Vercel.
    const counter = ['lib/helper/store.ts: fetch(url, { ...init, cache: "no-store" }', 'lib/helper/store.ts: fetch(url, { method: "POST", cache: "no-store", redirect: "error", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify(command'];
    expect(uses(/\bfetch\([^)]*/g).filter((u) => !counter.includes(u))).toEqual(['components/design/Hero.tsx: fetch("/result", { priority: "low" }', 'components/helper/Panel.tsx: fetch("/api/help", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(requestFor(before, words, page', 'components/verdict/pick-data.ts: fetch(NAMES_FILE']);
    expect(uses(/NAMES_FILE = [^;]*/g)).toEqual(['components/verdict/pick-data.ts: NAMES_FILE = "/plant-names"']);
    expect(said).toContain("What you type in that box isn't sent to my server and isn't saved.");
  });
  it("the chat: who gets the words, what stays, and only one file talks to the AI", () => {
    for (const line of ["What you type in the chat goes to my server, and to Anthropic when the chat's AI is on", "When it's off, my own rules read your message and nothing goes to Anthropic", "When it's on, my server passes your message and those other things, but not the older list, to Anthropic", "it doesn't save your messages or your list on the server or in a log", "the Clear button in the chat wipes it right away", "my server counts questions while the AI is on", "Once the chat's AI is on, scrambled visitor counts are stored at Upstash", "a scrambled form of your IP address in a small database run by Upstash", "that day's key is stored there too", "and the old key with it", "My code deletes it the next time someone asks the AI on a later day", "Leave names, addresses and anything private out of the chat", "whose Claude AI picks what to look up", "my code checks the plants and writes every word of the reply"]) expect(said).toContain(line);
    expect(page).toContain("https://privacy.claude.com/");
    expect(uses(/from "@anthropic-ai\/sdk[^"]*"/g).filter((u) => !/^(?:app\/api\/help|lib\/helper)\//.test(u))).toEqual([]);
    expect(uses(/["'/]lib\/helper\/(?!types")[\w-]+"/g).filter((u) => !u.startsWith("app/api/help/"))).toEqual([]);
  });
  it("a test copy on Netlify: who gets the visit, and where the counter is", () => {
    for (const line of ["I sometimes put a test copy of this site on Netlify, at an address that ends in netlify.app", "There, Netlify gets those things instead, and the question counter is kept in Netlify's storage, not Upstash"]) expect(said).toContain(line);
    expect(page).toContain("https://www.netlify.com/privacy/");
  });
  it("the paste box and the extension still use no AI", () => {
    expect(said).toContain("no AI service or other company is asked about it, unless you open the chat");
    expect(uses(/api\/help|anthropic/gi).filter((u) => u.startsWith("extension/") || u.startsWith("app/result"))).toEqual([]);
  });
  it("the clipboard is only written, and nothing takes a file, a photo or a place", () => {
    expect(uses(/clipboard\.\w+/g).every((u) => u.endsWith("clipboard.writeText"))).toBe(true);
    expect(uses(/type="file"|getUserMedia|geolocation|\.readText\(|FileReader/g)).toEqual([]);
  });
  it("no log lines, so a list can't end up in one", () => expect(uses(/console\.\w+\(/g)).toEqual([]));
  it("the extension asks for three permissions, saves only the state, and has no way to reach a site", () => {
    const manifest = JSON.parse(readFileSync("extension/manifest.json", "utf8"));
    expect(manifest.permissions).toEqual(["storage", "activeTab", "scripting"]);
    for (const key of ["host_permissions", "content_scripts", "background", "optional_permissions", "externally_connectable"]) expect(manifest).not.toHaveProperty(key);
    expect(uses(/storage\.local\.set\([^)]*|store\.set\([^)]*/g).map((u) => u.replace(/^.*?: /, ""))).toEqual(expect.arrayContaining(["storage.local.set({ state: select.value }"]));
    expect(uses(/(?:storage\.local|store)\.set\((?!\{ state\b)[^)]*/g)).toEqual([]);
    expect(said).toContain("It saves one thing in Chrome on your computer: the state you picked.");
  });
  it("the card is on the shop's page, so the page never says the shop can't read it", () => {
    expect(said).toContain("a shop that tried hard could work out what it says, including your state");
    expect(said).not.toMatch(/shop[^.]*(?:can't|cannot|can not) (?:read|see|know)/i);
  });
});

describe("the page itself", () => {
  it("says the list travels in the address, who hosts the site, and how to ask", () => {
    for (const line of ["put in the address of the answer page", "stays in your browser history", "Vercel gets your IP address", "Last updated"]) expect(said).toContain(line);
    expect(page).toContain('href="https://github.com/Vedu-2011/bad-seed/issues"');
  });
  it("makes no promise nobody can keep, and gives no private contact", () => {
    expect(said).not.toMatch(/unhackable|100%|bank-grade|military|GDPR|CCPA|COPPA|HIPAA|complian|lawyer|\bwe\b|\bour\b/i);
    expect(page).not.toMatch(/mailto:|[\w.]+@[\w.]+\.\w+/);
  });
  it("names the list sent for undo and what sits next to the scrambled address", () => {
    const text = page.replace(/\s+/g, " ");
    expect(text).toContain("that list as it was before the last change (so “undo” works)");
    expect(text).toContain("the number of questions that day and the time of the last one");
  });
});
