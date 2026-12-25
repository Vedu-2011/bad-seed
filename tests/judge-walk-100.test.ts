import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { hashId } from "../lib/motion/hash";

// Breaks found in the ck2 100 judge walk (Dec 23, 2026). The walk itself is in e2e/.
const read = (f: string) => fs.readFileSync(f, "utf8");

describe("one look for an answer, on the site and in the extension card", () => {
  const card = read("extension/src/content.ts"), site = read("components/verdict/verdict.module.css"), globals = read("app/globals.css");
  const token = (name: string) => globals.match(new RegExp(`--${name}:(#[0-9A-Fa-f]{6})`))![1];
  const lum = (hex: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  it("uses the site's own colors for each kind of answer", () => {
    for (const [tone, name, ink] of [["bad", "flag", "panel"], ["info", "advice", "advice-ink"], ["ok", "clear", "clear-ink"], ["na", "paper-2", "ink"]]) {
      expect(card).toContain(`${tone}: "background:${token(name)};color:${token(ink)}"`);
      expect(site).toContain(`.${tone} { background: var(--${name}, ${token(name)}); color: var(--${ink}, ${token(ink)}); }`);
      expect(contrast(token(name), token(ink))).toBeGreaterThanOrEqual(4.5);
    }
  });
  it("a list with conditions is a light tint of the law color, never the advice color", () => {
    expect(card).toContain(`warn: "background:#FFB49F;color:${token("ink")}"`);
    expect(site).toContain(`.warn { background: #FFB49F; color: var(--ink, ${token("ink")}); }`);
    expect(contrast("#FFB49F", token("ink"))).toBeGreaterThanOrEqual(4.5);
  });
  it("the links on a card can be read", () => {
    for (const on of ["paper", "paper-2"]) expect(contrast(token("field-2"), token(on))).toBeGreaterThanOrEqual(4.5);
  });
  it("a button does not turn the color of its card when the mouse is on it", () => {
    expect(site).toMatch(/button\.btnAlt:hover, a\.btnAlt:hover \{ background: rgb/);
    expect(site).toMatch(/button\.btn:hover, a\.btn:hover \{ background: var\(--field-3/);
    expect(card).toContain('"Open in my email app", `${BTN_ALT};background:#F1EBD2`');
  });
  it("gives every link in the card a line tall enough to tap", () => {
    expect(card).toMatch(/const LINK = "padding:3px 0;/);
    expect(card).not.toMatch(/link\([^)]*, "color/);
  });
});

describe("install steps a judge can follow", () => {
  const page = read("app/extension/page.tsx");
  it("says where Chrome hides a new extension", () => expect(page).toContain("Click the puzzle piece"));
  it("tells a phone what to do instead", () => expect(page).toContain("No install, or on a phone?"));
});

describe("small things a judge can hit", () => {
  it("a broken #part in the address does not stop the page", () => {
    expect(hashId("#%")).toBe("%");
    expect(hashId("#caf%C3%A9")).toBe("café");
    expect(read("lib/motion/home.ts")).toContain("getElementById(hashId(location.hash))");
  });
  it("the closing heading is read as one sentence, not letter by letter", () => expect(read("lib/motion/home.ts")).toContain('SplitText.create(close, { type: "chars,words", aria: "auto" })'));
  it("the menu has its own size under 360 px (e2e/walk.mjs measures that it fits)", () => expect(read("app/globals.css")).toMatch(/@media \(max-width:359px\) \{ \.top \{/));
});

describe("the first answer is quick", () => {
  it("the home page wakes the check page when it opens, and sends nothing with it", () => {
    expect(read("components/design/Hero.tsx")).toMatch(/useEffect\(\(\) => \{ fetch\("\/result", \{ priority: "low" \}\)\.catch\(/);
    expect(read("app/page.tsx")).toContain("<CheckForm ");
  });
});
