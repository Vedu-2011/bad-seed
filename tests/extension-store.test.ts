import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { loadStates } from "../lib/data";
import { countStates } from "../lib/states";

/** What the store text and /privacy promise, checked against the extension that ships (public/bad-seed-extension.zip). */
const read = (f: string) => fs.readFileSync(f, "utf8");
const ZIP = "public/bad-seed-extension.zip";
const fromZip = (f: string) => execFileSync("unzip", ["-p", ZIP, f], { maxBuffer: 16 * 1024 * 1024 }).toString("utf8");
const manifest = JSON.parse(read("extension/manifest.json"));
const privacy = read("app/privacy/page.tsx");
const store = read("docs/EXTENSION-STORE.md");

describe("the zip for the store", () => {
  it("holds only the files the extension needs", () => {
    const names = execFileSync("unzip", ["-Z1", ZIP]).toString().trim().split("\n");
    expect(names).toEqual(["manifest.json", "popup.html", "popup.js", "content.js", "icons/16.png", "icons/48.png", "icons/128.png"]);
  });
  it("is built from this manifest and popup", () => {
    expect(fromZip("manifest.json")).toBe(read("extension/manifest.json"));
    expect(fromZip("popup.html")).toBe(read("extension/popup.html"));
  });
  it("has no source maps and no way to send, load code or keep anything but the state", () => {
    for (const f of ["popup.js", "content.js", "popup.html"]) {
      const code = fromZip(f);
      expect(code, f).not.toMatch(/sourceMappingURL|\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|RTCPeer|importScripts|\bimport\(|\beval\(|new Function|new Image\b|document\.cookie|localStorage|sessionStorage|indexedDB|innerHTML|storage\.sync/);
    }
    // The built code shortens names, so look for every ".set({": both files save something, and it is only the state.
    for (const f of ["popup.js", "content.js"]) {
      const sets = fromZip(f).match(/\.set\(\{[^)]*\)/g) ?? [];
      expect(sets.length, f).toBeGreaterThan(0);
      for (const set of sets) expect(set, f).toMatch(/^\.set\(\{state:[\w$.]+\}\)$/);
    }
    expect(fromZip("popup.html").match(/<(?:script|link|img|iframe)[^>]*>/g)).toEqual(['<script src="popup.js">']);
  });
});

it("the store page names the exact zip", () => {
  const zip = fs.readFileSync(ZIP);
  expect(store).toContain(`| ${manifest.version} | ${zip.length.toLocaleString("en-US")} bytes | \`${createHash("sha256").update(zip).digest("hex")}\` |`);
});

describe("the manifest", () => {
  it("asks for three permissions and no sites", () => {
    expect([...manifest.permissions].sort()).toEqual(["activeTab", "scripting", "storage"]);
    for (const k of ["host_permissions", "optional_permissions", "optional_host_permissions", "content_scripts", "background", "externally_connectable", "web_accessible_resources"]) expect(manifest).not.toHaveProperty(k);
  });
  it("has a description the store accepts, the same one as the listing", () => {
    expect(manifest.description.length).toBeLessThanOrEqual(132);
    expect(store).toContain(manifest.description);
  });
  it("comes with a listing that counts the states from the data", () => {
    expect(store).toContain(`the federal noxious weed list plus ${countStates(loadStates())}`);
  });
});

describe("/privacy and the store text", () => {
  it("give a reason for every permission", () => {
    for (const p of manifest.permissions) {
      expect(privacy).toMatch(new RegExp(`^  ${p}: "`, "m"));
      expect(store).toContain(`**${p}**`);
    }
  });
  it("are linked from the popup and the listing", () => {
    expect(read("extension/popup.html")).toContain('href="https://bad-seed.vercel.app/privacy"');
    expect(store).toContain("https://bad-seed.vercel.app/privacy");
  });
  it("name everything the card reads from the page", () => {
    const reads = read("extension/src/content.ts");
    // If the card starts reading something new, this list and the page have to change together.
    const found = [...reads.matchAll(/document\.(?:querySelector(?:All)?|cookie|referrer|title|documentElement|body)(?:\('([^']+)'\)|\("([^"]+)"\))?/g)].map((m) => m[1] ?? m[2] ?? m[0]);
    expect([...new Set(found)].sort()).toEqual(['document.body', 'document.documentElement', 'h1', 'meta[property="og:title"]', 'script[type="application/ld+json"]'].sort());
    expect(reads.match(/location\b[^;]*\.(\w+) as/)?.[1]).toBe("href");
    for (const said of ["title, main heading and product details", "botanical name", "headings and links around it", "page's full address", "what you type in that draft"]) expect(privacy).toContain(said);
    // The botanical-name search reads text, headings and link addresses. It must not start reading form boxes.
    const names = read("lib/pagename.ts");
    expect([...new Set([...names.matchAll(/getAttribute\?*\.?\("([^"]+)"\)/g)].map((m) => m[1]))]).toEqual(["href"]);
    expect(names).toMatch(/const SKIP = new Set\(\[[^\]]*"TEXTAREA"/);
    expect(names).not.toMatch(/querySelector|"INPUT"/);
  });
  it("tell the truth about the website: no cookies, and a pasted list goes to the server in the address", () => {
    const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));
    const code = ["app", "components", "lib"].flatMap(walk).filter((f) => /\.tsx?$/.test(f)).map((f) => [f, read(f)] as const);
    for (const [f, text] of code) expect(text, f).not.toMatch(/document\.cookie|cookies\(\)|next\/headers|localStorage|sendBeacon|@vercel\/analytics|gtag|console\.(?:log|info)/);
    expect(read("components/design/Hero.tsx")).toMatch(/action="\/result" method="get"/);
  });
});
