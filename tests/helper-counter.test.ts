// The chat's spend counter lives in a database other apps use too. If it can't be read, is gone, or went back, the AI must turn off and the rules must answer.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { CAPS, reserve, settle } from "@/lib/helper/limits";
import { memoryStore, NEW_SPEND, REDIS_PREFIX, redisStore, SPEND } from "@/lib/helper/store";
import { fakeUpstash } from "./helper-fake-redis";
import { ask } from "./helper-fake";

const { create } = vi.hoisted(() => ({ create: vi.fn() }));
vi.mock("@anthropic-ai/sdk", () => ({ default: class { messages = { create }; } }));

const KEY = REDIS_PREFIX + SPEND, SITE = "http://bad-seed.example", ENV = { ...process.env };
const NOON = Date.parse("2026-12-26T20:00:00Z");
const saved = (v: object) => crypto.randomUUID() + JSON.stringify(v);
let upstash: Awaited<ReturnType<typeof fakeUpstash>>, logged: string[], host = 0, visitor = 0;
beforeAll(async () => { upstash = await fakeUpstash(); });
afterAll(async () => { await upstash.stop(); });
beforeEach(() => {
  upstash.data.clear(); logged = []; create.mockReset();
  create.mockResolvedValue({ stop_reason: "end_turn", content: [{ type: "text", text: "hi" }], usage: { input_tokens: 10, output_tokens: 10 } });
  vi.spyOn(process.stdout, "write").mockImplementation((s) => { logged.push(String(s)); return true; });
  // The app only talks to https, so a made-up https address stands for the fake here. A new one each test, because the app remembers what it saw at each.
  const plain = globalThis.fetch, url = `https://counter-${++host}.example`;
  vi.stubGlobal("fetch", ((to: string, init?: RequestInit) => plain(to === url ? upstash.url : to, init)) as typeof fetch);
  for (const k of ["HELPER_AI", "HELPER_STORE", "HELPER_MODEL", "NETLIFY", "NETLIFY_BLOBS_CONTEXT", "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"]) delete process.env[k];
  Object.assign(process.env, { ANTHROPIC_API_KEY: "test-key", VERCEL: "1", KV_REST_API_URL: url, KV_REST_API_TOKEN: "test" });
});
afterEach(() => { upstash.breakWith(null); vi.unstubAllGlobals(); vi.restoreAllMocks(); process.env = { ...ENV }; });

/** One question from a new visitor, so the 3 second gap never gets in the way. */
async function question() {
  const { POST } = await import("@/app/api/help/route");
  const headers = { host: "bad-seed.example", origin: SITE, "content-type": "application/json", "x-real-ip": `192.0.2.${++visitor}` };
  const r = await POST(new Request(`${SITE}/api/help`, { method: "POST", headers, body: JSON.stringify(ask("is english ivy listed in oregon")) }));
  expect(r.status).toBe(200);
  return JSON.stringify(await r.json());
}
const byRules = /On Oregon's noxious weed list/;

describe("the AI is off and the rules answer", () => {
  it("control: with a good counter the AI is asked", async () => {
    upstash.data.set(KEY, saved(NEW_SPEND));
    await question();
    expect(create).toHaveBeenCalled();
  });
  it("when the counter can't be read", async () => {
    upstash.data.set(KEY, saved(NEW_SPEND));
    await question();
    const asked = create.mock.calls.length;
    upstash.breakWith({ status: 500, body: "oops" });
    expect(await question()).toMatch(byRules);
    upstash.breakWith(null);
    upstash.data.set(KEY, "not a counter, but long enough to look like one");
    expect(await question()).toMatch(byRules);
    expect(create).toHaveBeenCalledTimes(asked);
    expect(logged.slice(-2)).toEqual(["help store\n", "help store\n"]);
  });
  it("when the counter is missing, and no question ever starts a new one", async () => {
    expect(await question()).toMatch(byRules);
    expect(await question()).toMatch(byRules);
    expect(create).not.toHaveBeenCalled();
    expect(upstash.data.has(KEY)).toBe(false);
    // The same once it was there and got thrown away.
    upstash.data.set(KEY, saved(NEW_SPEND));
    await question();
    const asked = create.mock.calls.length;
    expect(asked).toBeGreaterThan(0);
    upstash.data.delete(KEY);
    expect(await question()).toMatch(byRules);
    expect(create).toHaveBeenCalledTimes(asked);
    expect(upstash.data.has(KEY)).toBe(false);
  });
  it("when the counter is lower than the last one seen", async () => {
    upstash.data.set(KEY, saved({ n: 40, day: "2026-12-25", dayMicros: 0, totalMicros: 900_000 }));
    await question();
    const asked = create.mock.calls.length;
    expect(asked).toBeGreaterThan(0);
    for (const back of [NEW_SPEND, { n: 40, day: "2026-12-25", dayMicros: 0, totalMicros: 900_000 }]) {
      upstash.data.set(KEY, saved(back));
      expect(await question()).toMatch(byRules);
      expect(await question()).toMatch(byRules); // it stays off, it doesn't learn the lower number
    }
    expect(create).toHaveBeenCalledTimes(asked);
  });
});

describe("the counter itself", () => {
  const good = async () => { const s = memoryStore(); await s.write(SPEND, NEW_SPEND, null); return s; };
  it("money given back is not a counter that went back", async () => {
    const s = await good();
    for (let i = 0; i < 5; i++) { expect(await reserve(s, 1000, NOON)).toBeNull(); await settle(s, 1000, 0, NOON); }
    expect(await reserve(s, 1000, NOON)).toBeNull();
    expect((await s.read(SPEND))!.value).toMatchObject({ n: 11, totalMicros: 1000 });
  });
  it("many at once in one copy of the server never look like a reset", async () => {
    const s = await good();
    const slow = { ...s, read: async (k: string) => { const hit = await s.read(k); await new Promise((r) => setTimeout(r, Math.random() * 8)); return hit; } };
    const got = await Promise.all(Array.from({ length: 6 }, () => reserve(slow, 100, NOON)));
    expect(got).toEqual(Array(6).fill(null));
  });
  it("the same count with other money in it is refused, and giving money back can't start or change a bad one", async () => {
    const s = await good();
    await reserve(s, 1000, NOON);
    const now = (await s.read(SPEND))!;
    await s.write(SPEND, { ...(now.value as object), totalMicros: 1 }, now.tag);
    expect(await reserve(s, 1000, NOON)).toBe("store");
    await settle(s, 1000, 0, NOON);
    expect((await s.read(SPEND))!.value).toMatchObject({ n: 1, totalMicros: 1 });
    await s.remove(SPEND);
    await settle(s, 1000, 0, NOON);
    expect(await s.read(SPEND)).toBeNull();
  });
  it("start-counter.mjs starts it once in the shape the site reads, and never restarts it", async () => {
    const run = () => promisify(execFile)(process.execPath, ["scripts/helper-eval/start-counter.mjs"], { env: { ...ENV, KV_REST_API_URL: upstash.url, KV_REST_API_TOKEN: "test" } });
    expect((await run()).stdout).toMatch(/Started the spend counter at \$0/);
    const s = redisStore(upstash.url, "test");
    expect((await s.read(SPEND))!.value).toEqual(NEW_SPEND);
    expect(await reserve(s, CAPS.dayMicros, NOON)).toBeNull();
    expect((await run()).stdout).toMatch(/already a spend counter/);
    expect(await reserve(s, 1, NOON)).toBe("site_day");
    upstash.breakWith({ status: 500, body: "oops" });
    await expect(run()).rejects.toThrow(/run this again/);
  });
});
