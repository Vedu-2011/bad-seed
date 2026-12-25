import type { Metadata } from "next";
import { loadBundle } from "./data";
import { currentRows, todayISO } from "./dates";
import { DEMO_PLANTS } from "./demo-shop";

/** The live address. Always written out in full, so a preview or a local copy never names itself as the real page. */
export const SITE_URL = "https://bad-seed.vercel.app";

/** The card shown when a link is shared. The 457 on it is California's count; tests/site-meta.test.ts fails if the count moves. */
export const SHARE_IMAGE = {
  url: `${SITE_URL}/design/share.jpg`,
  width: 1500,
  height: 1000,
  alt: "457 plants on a noxious or invasive list for California. Is one in your cart?",
};

interface PageMeta {
  /** The page's own address, starting with a slash. Never with a query: a pasted list must not end up in a canonical link. */
  path: string;
  title: string;
  description: string;
}

/** The title, description, canonical link and share tags for one page. */
export function pageMeta({ path, title, description }: PageMeta): Metadata {
  const url = new URL(path, SITE_URL).href;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", siteName: "Bad Seed", locale: "en_US", url, title, description, images: [SHARE_IMAGE] },
    twitter: { card: "summary_large_image", title, description, images: [SHARE_IMAGE] },
  };
}

const FIXED_PAGES = ["/", "/audit", "/method", "/data", "/extension", "/demo-shop", "/privacy"];

/** Every page a search engine may list. Answer pages stay out: the pasted list is in their address. */
export function publicPaths(today: string = todayISO()): string[] {
  const listed = new Set(currentRows(loadBundle().entries, today).map((e) => e.usda_symbol));
  return [
    ...FIXED_PAGES,
    ...DEMO_PLANTS.map((p) => `/demo-shop/${p.slug}`),
    ...[...listed].sort().map((symbol) => `/plant/${symbol}`),
  ];
}
