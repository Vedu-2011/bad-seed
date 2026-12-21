/**
 * The shop-audit headline. Copied word for word from ck3's handoff 2026-12-20-1230 (ck3-020-headline) and
 * ~/Hackathons/_data/cracklehacks/audit/FACTS.md row F34 (file out/headline-v2.json). Never "32 of 74" as a problem count.
 */
export const AUDIT = {
  sentence:
    "6 of 74 listings whose pages name a regulated plant leave open a state where the state's sale ban is in force today (Italian arum, butterfly bush, Scotch broom; CA, OR, WA), at 3 of 6 shops. I placed no order, so this shows what the pages allow, not what was delivered.",
  source: "my read of the public product pages of 6 online plant sellers, each checked against that state's own rule about selling the plant",
  readDate: "2026-12-20",
  limits: [
    "No order was placed. 'Open' means the seller's page does not exclude the state; checkout may still block it (some pages say a compliance system does).",
    "Only 6 online sellers, read 2026-12-20; this is a sample, not all of the market.",
    "Oregon and Washington exempt butterfly-bush cultivars that are proven sterile. Cultivars sold as sterile (Buzz) are counted as 'cannot tell'.",
  ],
} as const;
