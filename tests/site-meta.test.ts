// What search engines and link previews read: one full address, a title, a description and share tags on every page, plus robots.txt and the sitemap.
// e2e/site-links.mjs checks the same things on the built site, and follows every link.
import fs from "node:fs";
import type { Metadata } from "next";
import { describe, expect, it } from "vitest";
import robots from "../app/robots";
import sitemap from "../app/sitemap";
import { homeData } from "../app/home-data";
import { loadBundle } from "../lib/data";
import { SHARE_IMAGE, SITE_URL, publicPaths } from "../lib/site";

const LIVE = "https://bad-seed.vercel.app";
/** One real address for each page with a changing part. */
const EXAMPLE: Record<string, Record<string, string>> = {
  "app/demo-shop/[slug]/page.tsx": { slug: "scotch-broom" },
  "app/plant/[symbol]/page.tsx": { symbol: "CYSC4" },
};
// Found on disk, so a new page without its tags fails here too.
const PAGE_FILES = (fs.readdirSync("app", { recursive: true }) as string[]).filter((f) => /(^|\/)page\.tsx$/.test(f)).map((f) => `app/${f}`).sort();

async function metaOf(file: string): Promise<{ meta: Metadata; path: string }> {
  const page = await import(/* @vite-ignore */ `../${file}`);
  const params = EXAMPLE[file] ?? {};
  const meta = page.generateMetadata ? await page.generateMetadata({ params: Promise.resolve(params) }) : page.metadata;
  const path = file.replace(/^app/, "").replace(/\/page\.tsx$/, "").replace(/\[(\w+)\]/g, (_, key) => params[key]) || "/";
  return { meta, path };
}

describe("every page's tags", () => {
  it("finds the pages", () => expect(PAGE_FILES.length).toBeGreaterThanOrEqual(10));

  it.each(PAGE_FILES)("%s names its own live address, with no query", async (file) => {
    const { meta, path } = await metaOf(file);
    expect(meta.alternates?.canonical).toBe(`${LIVE}${path}`);
  });

  it.each(PAGE_FILES)("%s has a title and a description of its own", async (file) => {
    const { meta } = await metaOf(file);
    expect(meta.title).toMatch(/\S{3,}/);
    expect(String(meta.description).length).toBeGreaterThan(40);
    expect(String(meta.description).length).toBeLessThanOrEqual(170);
  });

  it.each(PAGE_FILES)("%s has share tags that match the page", async (file) => {
    const { meta, path } = await metaOf(file);
    expect(meta.openGraph).toMatchObject({ type: "website", url: `${LIVE}${path}`, title: meta.title, description: meta.description, images: [SHARE_IMAGE] });
    expect(meta.twitter).toMatchObject({ card: "summary_large_image", title: meta.title, description: meta.description, images: [SHARE_IMAGE] });
  });

  it("no two plants in the sitemap share a title", async () => {
    const { generateMetadata } = await import("../app/plant/[symbol]/page");
    const plants = publicPaths().filter((p) => p.startsWith("/plant/")).map((p) => p.slice("/plant/".length));
    const titles = await Promise.all(plants.map(async (symbol) => (await generateMetadata({ params: Promise.resolve({ symbol }) })).title));
    expect(titles.filter((t, i) => titles.indexOf(t) !== i)).toEqual([]);
  });

  it("a wrong plant or shop address claims no live address", async () => {
    const plant = await import("../app/plant/[symbol]/page");
    const shop = await import("../app/demo-shop/[slug]/page");
    expect(await plant.generateMetadata({ params: Promise.resolve({ symbol: "NOT-A-PLANT" }) })).toEqual({});
    expect(await shop.generateMetadata({ params: Promise.resolve({ slug: "nope" }) })).toEqual({});
  });

  it("the layout sets no canonical link, or every wrong address would inherit it", () => {
    expect(fs.readFileSync("app/layout.tsx", "utf8")).not.toMatch(/canonical|alternates/);
  });
});

// The number is drawn in the picture, so if this fails make a new picture as well as new words.
describe("the share picture", () => {
  it("is in the site, and still says California's real count", () => {
    expect(fs.existsSync(`public${SHARE_IMAGE.url.slice(SITE_URL.length)}`)).toBe(true);
    expect(SHARE_IMAGE.alt).toContain(`${homeData().total} plants`);
  });
});

describe("robots.txt and the sitemap", () => {
  const urls = sitemap().map((row) => row.url);

  it("robots.txt names the sitemap and lists no private address", () => {
    expect(robots()).toEqual({ rules: { userAgent: "*", allow: "/" }, sitemap: `${LIVE}/sitemap.xml` });
  });

  it("the sitemap has every fixed page, /privacy too, and never an answer page", async () => {
    for (const file of PAGE_FILES) {
      const { path } = await metaOf(file);
      if (path === "/result") expect(urls.some((u) => u.includes("/result"))).toBe(false);
      else expect(urls).toContain(new URL(path, LIVE).href);
    }
    expect(urls).toContain(`${LIVE}/privacy`);
  });

  it("every address is a clean live one, listed once", () => {
    expect(new Set(urls).size).toBe(urls.length);
    for (const u of urls) expect(u).toMatch(/^https:\/\/bad-seed\.vercel\.app\/[\w./-]*$/);
  });

  it("every plant in it is a real plant on a list", () => {
    const known = new Set(loadBundle().taxa.map((t) => t.usda_symbol));
    const plants = publicPaths().filter((p) => p.startsWith("/plant/")).map((p) => p.slice("/plant/".length));
    expect(plants.length).toBeGreaterThan(1000);
    for (const symbol of plants) expect(known.has(symbol)).toBe(true);
  });
});
