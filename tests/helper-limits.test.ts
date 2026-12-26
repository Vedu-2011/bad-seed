import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { getStore } from "@netlify/blobs";
import { BlobsServer } from "@netlify/blobs/server";
import { CAPS, countVisit, reserve, settle } from "../lib/helper/limits";
import { blobStore, memoryStore, NEW_SPEND, redisStore, REDIS_PREFIX, SPEND, storeFor, wholeFetch, type CounterStore } from "../lib/helper/store";
import { fakeUpstash } from "./helper-fake-redis";
import { addressOf, networkOf, visitorId } from "../lib/helper/visitor";

const NOON = Date.parse("2026-12-26T20:00:00Z");
const DAY = 86_400_000;
let upstash: Awaited<ReturnType<typeof fakeUpstash>>;
let server: BlobsServer, folder: string, port: number, n = 0;
beforeAll(async () => {
  upstash = await fakeUpstash();
  folder = fs.mkdtempSync(path.join(os.tmpdir(), "helper-blobs-"));
  server = new BlobsServer({ directory: folder, token: "test", logger: () => {} });
  port = (await server.start()).port;
});
afterAll(async () => { await server.stop(); await upstash.stop(); });
// Netlify's test server looks at the tag and saves in two steps, so two saves at once can both get in. The real service does it in one.
// Here saves wait for each other, as they do there. scripts/helper-eval/race runs the same race on the real service.
let line: Promise<unknown> = Promise.resolve();
const oneSaveAtATime: typeof fetch = (url, init) => {
  if (init?.method?.toUpperCase() !== "PUT") return fetch(url, init);
  const mine = line.then(() => fetch(url, init));
  line = mine.catch(() => {});
  return mine;
};
const netlify = (): CounterStore => blobStore(getStore({ name: `t${n++}`, edgeURL: `http://127.0.0.1:${port}`, uncachedEdgeURL: `http://127.0.0.1:${port}`, token: "test", siteID: "site", consistency: "strong", fetch: oneSaveAtATime }));
const redis = (): CounterStore => { upstash.data.clear(); return redisStore(upstash.url, "test"); };

/** The spend counter is started once by hand (scripts/helper-eval/start-counter.mjs). Without that the AI stays off: see helper-counter.test.ts. */
const started = async (s: CounterStore) => { expect(await s.write(SPEND, NEW_SPEND, null)).toBe(true); return s; };

describe.each([["memory", memoryStore], ["Netlify Blobs", netlify], ["Upstash Redis", redis]])("limits on %s", (_, make) => {
  it("30 questions a visitor a day, 3 seconds apart, and a new day starts over", async () => {
    const s = make();
    expect(await countVisit(s, "1.2.3.4", NOON)).toBeNull();
    expect(await countVisit(s, "1.2.3.4", NOON + 2_999)).toBe("too_fast");
    for (let i = 1; i < CAPS.perDay; i++) expect(await countVisit(s, "1.2.3.4", NOON + i * CAPS.gapMs)).toBeNull();
    expect(await countVisit(s, "1.2.3.4", NOON + 40 * CAPS.gapMs)).toBe("visitor_day");
    expect(await countVisit(s, "5.6.7.8", NOON + 40 * CAPS.gapMs)).toBeNull();
    expect(await countVisit(s, "1.2.3.4", NOON + DAY)).toBeNull();
  });
  it("yesterday's scrambled addresses and salt are deleted, and no address is ever saved", async () => {
    const s = make();
    await countVisit(s, "1.2.3.4", NOON);
    const first = [...(await s.list("salt/")), ...(await s.list("visit/"))];
    expect(first).toHaveLength(2);
    expect(JSON.stringify(first)).not.toMatch(/1\.2\.3\.4/);
    await countVisit(s, "9.9.9.9", NOON + DAY);
    const now = [...(await s.list("salt/")), ...(await s.list("visit/"))];
    expect(now).toHaveLength(2);
    expect(now.some((k) => first.includes(k))).toBe(false);
  });
  it("a race: 12 questions at the same moment, one gets through for a visitor", async () => {
    const s = make();
    const got = await Promise.all(Array.from({ length: 12 }, () => countVisit(s, "1.2.3.4", NOON)));
    expect(got.filter((g) => g === null)).toHaveLength(1);
  });
  it("a race: 12 calls want 100 when 500 is left, never more than 5 get it", async () => {
    const s = await started(make());
    expect(await reserve(s, CAPS.dayMicros - 500, NOON)).toBeNull();
    const got = await Promise.all(Array.from({ length: 12 }, () => reserve(s, 100, NOON)));
    const yes = got.filter((g) => g === null).length;
    expect(yes).toBeLessThanOrEqual(5);
    expect(yes).toBeGreaterThan(0);
    expect(((await s.read("spend"))!.value as { dayMicros: number }).dayMicros).toBe(CAPS.dayMicros - 500 + yes * 100);
  });
  it("$1 a day, $5 in all, and unused money goes back", async () => {
    const s = await started(make());
    for (let d = 0; d < 5; d++) {
      expect(await reserve(s, CAPS.dayMicros, NOON + d * DAY)).toBeNull();
      expect(await reserve(s, 1, NOON + d * DAY)).toBe(d === 4 ? "site_total" : "site_day");
    }
    expect(await reserve(s, 1, NOON + 9 * DAY)).toBe("site_total");
    await settle(s, 1000, 400, NOON + 9 * DAY);
    expect(await reserve(s, 600, NOON + 9 * DAY)).toBeNull();
    expect(await reserve(s, 1, NOON + 9 * DAY)).toBe("site_total");
  });
});

describe("Next's fetch on the real host", () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
  const real = (fetcher?: typeof fetch) => blobStore(getStore({ name: `n${n++}`, edgeURL: `http://127.0.0.1:${port}`, uncachedEdgeURL: `http://127.0.0.1:${port}`, token: "test", siteID: "site", consistency: "strong", fetch: fetcher }));
  it("a counter that doesn't exist yet doesn't hang, even when Next keeps a copy of the answer", async () => {
    const plain = globalThis.fetch, copies: Response[] = [];
    vi.stubGlobal("fetch", async (...a: Parameters<typeof fetch>) => { const r = await plain(...a); copies.push(r.clone()); return r; });
    expect(await real(wholeFetch).read("not-there")).toBeNull();
    expect(copies.length).toBeGreaterThan(0);
  });
  it("a store that never answers stops the AI after 3 seconds", async () => {
    const s = real((() => new Promise(() => {})) as typeof fetch);
    vi.useFakeTimers();
    const got = reserve(s, 100, NOON);
    await vi.advanceTimersByTimeAsync(3_100);
    expect(await got).toBe("store");
  });
});

describe("a call that runs over midnight", () => {
  const spend = async (s: CounterStore) => (await s.read("spend"))!.value as { day: string; dayMicros: number; totalMicros: number };
  it("gives its unused money back to the day it was held, not the new one", async () => {
    const s = await started(memoryStore());
    await reserve(s, 1000, NOON);
    await reserve(s, 500, NOON + DAY);
    await settle(s, 1000, 100, NOON);
    expect(await spend(s)).toMatchObject({ dayMicros: 500, totalMicros: 600 });
  });
  it("an old clock can't start a used-up day again, or delete today's counts", async () => {
    const s = await started(memoryStore());
    expect(await reserve(s, CAPS.dayMicros, NOON + DAY)).toBeNull();
    expect(await reserve(s, 1, NOON)).toBe("site_day");
    expect(await reserve(s, 1, NOON + DAY)).toBe("site_day");
    await countVisit(s, "1.2.3.4", NOON + DAY);
    const today = await s.list("visit/");
    await countVisit(s, "5.6.7.8", NOON);
    expect(await s.list("visit/")).toEqual(expect.arrayContaining(today));
  });
});

describe("when the counter can't be trusted the AI stays off", () => {
  const broken = (bad: Partial<CounterStore>): CounterStore => ({ ...memoryStore(), ...bad });
  it("store down, store lying, someone always first", async () => {
    const down = broken({ read: async () => { throw new Error("down"); } });
    expect(await countVisit(down, "a", NOON)).toBe("store");
    expect(await reserve(down, 1, NOON)).toBe("store");
    expect(await reserve(broken({ read: async () => ({ value: { n: 1, day: "x", dayMicros: -5, totalMicros: "0" }, tag: "1" }) }), 1, NOON)).toBe("store");
    const busy = await started(memoryStore());
    expect(await reserve({ ...busy, write: async () => false }, 1, NOON)).toBe("store");
    await expect(settle(down, 10, 1, NOON)).resolves.toBeUndefined();
  });
  it("Upstash: only my own keys, saved whole, and a second save with an old tag loses", async () => {
    const s = redis();
    upstash.data.set("other-app:visit/x", "theirs");
    expect(await s.write("visit/a", { n: 1 }, null)).toBe(true);
    expect(await s.write("visit/a", { n: 2 }, null)).toBe(false);
    const { value, tag } = (await s.read("visit/a"))!;
    expect(value).toEqual({ n: 1 });
    // The same value again still gets a new tag.
    expect(await s.write("visit/a", { n: 1 }, tag)).toBe(true);
    expect(await s.write("visit/a", { n: 3 }, tag)).toBe(false);
    expect(await s.write("visit/gone", { n: 3 }, tag)).toBe(false);
    for (let i = 0; i < 9; i++) await s.write(`visit/${i}`, i, null);
    expect(await s.list("visit/")).toHaveLength(10);
    await s.remove("visit/a");
    expect(await s.read("visit/a")).toBeNull();
    expect(upstash.data.get("other-app:visit/x")).toBe("theirs");
    expect([...upstash.data.keys()].filter((k) => k !== "other-app:visit/x").every((k) => k.startsWith(REDIS_PREFIX))).toBe(true);
  });
  it.each([["down", { status: 500, body: "oops" }], ["wrong page", { status: 200, body: "<html>" }], ["an error with a 200", { status: 200, body: '{"error":"ERR max requests limit exceeded"}' }], ["no answer in it", { status: 200, body: "{}" }]])("Upstash %s keeps the AI off", async (_, bad) => {
    const s = redis();
    upstash.breakWith(bad);
    try {
      expect(await countVisit(s, "a", NOON)).toBe("store");
      expect(await reserve(s, 1, NOON)).toBe("store");
    } finally { upstash.breakWith(null); }
  });
  it("Upstash with the wrong token keeps the AI off", async () => expect(await countVisit(redisStore(upstash.url, "nope"), "a", NOON)).toBe("store"));
  it("Upstash is picked by its env vars, on Vercel too, and never half set or without https", async () => {
    const url = "https://example.invalid";
    expect(await storeFor({ VERCEL: "1", KV_REST_API_URL: url, KV_REST_API_TOKEN: "t" })).not.toBeNull();
    expect(await storeFor({ VERCEL: "1", UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: "t" })).not.toBeNull();
    for (const env of [{ KV_REST_API_URL: url }, { KV_REST_API_TOKEN: "t" }, { KV_REST_API_URL: "http://example.invalid", KV_REST_API_TOKEN: "t" }, { KV_REST_API_URL: "", KV_REST_API_TOKEN: "" }, { KV_REST_API_URL: url, UPSTASH_REDIS_REST_TOKEN: "t" }]) expect(await storeFor({ VERCEL: "1", ...env })).toBeNull();
  });
  it("only Netlify, or my own computer when I ask for it, has a store", async () => {
    expect(await storeFor({})).toBeNull();
    expect(await storeFor({ VERCEL: "1", HELPER_STORE: "memory" })).toBeNull();
    expect(await storeFor({ HELPER_STORE: "memory" })).not.toBeNull();
  });
});

describe("who is asking", () => {
  const h = new Headers({ "x-forwarded-for": "6.6.6.6", "x-real-ip": "7.7.7.7", "x-nf-client-connection-ip": "8.8.8.8" });
  it("uses only the header the host sets", () => {
    expect(addressOf(h, { NETLIFY: "true" })).toBe("8.8.8.8");
    expect(addressOf(h, { VERCEL: "1" })).toBe("7.7.7.7");
    expect(addressOf(new Headers({ "x-forwarded-for": "6.6.6.6" }), { NETLIFY: "true" })).toBeNull();
  });
  it("one home on IPv6 is one visitor, two homes are two", () => {
    expect(networkOf("2001:db8:1:2::1")).toBe(networkOf("2001:0db8:0001:0002:aaaa:bbbb:cccc:dddd"));
    expect(networkOf("2001:db8:1:2::1")).not.toBe(networkOf("2001:db8:1:3::1"));
    expect(visitorId("1.2.3.4", "a".repeat(48))).not.toBe(visitorId("1.2.3.4", "b".repeat(48)));
  });
});
