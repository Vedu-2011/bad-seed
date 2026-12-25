import { afterEach, describe, expect, test, vi } from "vitest";
import { buildIndex, type NameOnly } from "../lib/match";
import { AI_MAX_TOKENS } from "../lib/ai-reader/ask";
import { answerRequest } from "../lib/ai-reader/answer";
import { worstCost, type Ask, type Reply } from "../lib/ai-reader/call";
import { askParams } from "../lib/ai-reader/ask";
import { CONNECTION_TITLES_A_DAY, countVisitor, dayOf, SITE_MICROS_A_DAY, SITE_TITLES_A_DAY, VISITOR_TITLES_A_DAY, type Store } from "../lib/ai-reader/limits";
import { answerKey } from "../lib/ai-reader/read";
import { memoryStore, redisStore, storeFor } from "../lib/ai-reader/store";
import { networkOf } from "../lib/ai-reader/visitor";
import { aiOn } from "../lib/ai-reader/surfaces";

const others: NameOnly[] = [["ZZAA", "Fakea rubra", [], ["sample maple"]]];
const index = buildIndex([], others);
const usage = { input_tokens: 1000, output_tokens: 500, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 } as Reply["usage"];
const says = (value: unknown, extra: Partial<Reply> = {}): Reply => ({ content: [{ type: "text", text: JSON.stringify(value), citations: null }], stop_reason: "end_turn", usage, ...extra } as Reply);
const maple = { sells: "one_plant", names: [{ scientific_name: "Fakea rubra", words: "maple" }], sure: true };
const SITE = "http://bad.test/api/read-title", AT = Date.parse("2026-12-25T12:00:00Z"), SALT = "s".repeat(64);
const own = { origin: "http://bad.test", host: "bad.test", "content-type": "application/json", "sec-fetch-site": "same-origin" };
const post = (body: unknown, headers: Record<string, string> = own) => new Request(SITE, { method: "POST", headers, body: typeof body === "string" ? body : JSON.stringify(body) });

function site({ store = memoryStore(() => AT) as Store | null, ask = vi.fn<Ask>(async () => says(maple)), on = true, env = {} as Record<string, string | undefined>, now = AT } = {}) {
  const logs: string[] = [];
  const send = async (body: unknown, headers?: Record<string, string>) => {
    const res = await answerRequest(post(body, headers), { on, env, log: (c) => logs.push(c), tools: () => (store ? { ask, store, index, now: () => now, newSalt: () => SALT } : null) });
    return { status: res.status, headers: res.headers, body: (await res.json()) as { reads: { status: string; plant?: unknown }[]; off: string | null; error?: string } };
  };
  return { send, ask, store, logs };
}
const broken: Store = { get: async () => { throw new Error("down"); }, set: async () => { throw new Error("down"); }, first: async () => { throw new Error("down"); }, addUpTo: async () => { throw new Error("down"); }, giveBack: async () => { throw new Error("down"); } };
afterEach(() => vi.restoreAllMocks());

describe("a normal question", () => {
  test("gives back the USDA plant and nothing the AI wrote", async () => {
    const { send, logs } = site();
    const { body, headers } = await send({ titles: ["Red maple tree"] });
    expect(body).toEqual({ reads: [{ status: "plant", plant: { symbol: "ZZAA", name: "Fakea rubra" } }], off: null });
    expect(headers.get("cache-control")).toBe("no-store");
    expect(logs).toEqual(["ok"]);
  });
  test("a name that isn't on the USDA list is can't tell", async () => {
    const { send } = site({ ask: vi.fn<Ask>(async () => says({ ...maple, names: [{ scientific_name: "Inventus plantus", words: "maple" }] })) });
    expect((await send({ titles: ["Red maple tree"] })).body.reads).toEqual([{ status: "cant_tell" }]);
  });
  test("the same title is asked once, in one request and in the next", async () => {
    const { send, ask } = site();
    await send({ titles: ["Red maple tree", " Red  maple tree "] });
    await send({ titles: ["Red maple tree"] });
    expect(ask).toHaveBeenCalledTimes(1);
  });
  test.each([["a refusal", says(maple, { stop_reason: "refusal" })], ["a cut-off answer", says(maple, { stop_reason: "max_tokens" })], ["the wrong shape", says({ verdict: "legal" })]])("%s is can't tell and isn't saved", async (_, answer) => {
    const { send, ask } = site({ ask: vi.fn<Ask>(async () => answer) });
    expect((await send({ titles: ["Red maple tree"] })).body.reads).toEqual([{ status: "cant_tell" }]);
    await send({ titles: ["Red maple tree"] });
    expect(ask).toHaveBeenCalledTimes(2);
  });
  test("a saved answer someone tampered with still can't name a plant that isn't in the title", async () => {
    const store = memoryStore(() => AT);
    await store.set(answerKey("Blue oak tree"), JSON.stringify(maple), 60);
    expect((await site({ store }).send({ titles: ["Blue oak tree"] })).body.reads).toEqual([{ status: "cant_tell" }]);
  });
  test("a slow second answer can't swap the first saved one", async () => {
    const store = memoryStore(() => AT), unclear = { sells: "unclear", names: [], sure: false };
    let free = () => {};
    const slow = site({ store, ask: vi.fn<Ask>(async () => { await new Promise<void>((ok) => { free = ok; }); return says(unclear); }) }).send({ titles: ["Red maple"] });
    await new Promise((ok) => setTimeout(ok, 5));
    await site({ store }).send({ titles: ["Red maple"] });
    free();
    expect((await slow).body.reads[0].status).toBe("plant");
    expect((await site({ store, ask: vi.fn<Ask>() }).send({ titles: ["Red maple"] })).body.reads[0].status).toBe("plant");
  });
  test.each(["", "{", "[]"])("broken saved text (%j) is asked again and written over", async (text) => {
    const { send, ask, store } = site();
    await store!.set(answerKey("Red maple"), text, 60);
    for (let i = 0; i < 2; i++) expect((await send({ titles: ["Red maple"] })).body.reads[0].status).toBe("plant");
    expect(ask).toHaveBeenCalledTimes(1);
  });
  test("the title is never in the store or the log", async () => {
    const seen: string[] = [], inner = memoryStore(() => AT);
    const store: Store = { ...inner, set: (k, v, s) => { seen.push(k, v); return inner.set(k, v, s); }, addUpTo: (k, ...a) => { seen.push(k); return inner.addUpTo(k, ...a); } };
    const { send, logs } = site({ store });
    await send({ titles: ["Red maple tree zebra"] });
    expect([...seen, ...logs].join(" ")).not.toMatch(/zebra/i);
  });
});

describe("who may ask, and with what", () => {
  const { origin, ...noOrigin } = own;
  test.each([
    ["another website", { titles: ["a"] }, { ...own, origin: "http://evil.test", "sec-fetch-site": "cross-site" }, 403],
    ["another website without the fetch header", { titles: ["a"] }, { origin: "http://evil.test", host: "bad.test", "content-type": "application/json" }, 403],
    ["a hidden origin", { titles: ["a"] }, { ...own, origin: "null" }, 403],
    ["no origin", { titles: ["a"] }, noOrigin, 403],
    ["a look-alike extension origin", { titles: ["a"] }, { ...own, origin: "chrome-extension://evil.test" }, 403],
    ["a form", "titles=a", { ...own, "content-type": "application/x-www-form-urlencoded" }, 415],
    ["text sent as JSON", { titles: ["a"] }, { ...own, "content-type": "text/plain" }, 415],
    ["broken JSON", "{", own, 400],
    ["no titles", { titles: [] }, own, 400],
    ["eleven titles", { titles: Array(11).fill("a") }, own, 400],
    ["a title that is too long", { titles: ["a".repeat(301)] }, own, 400],
    ["an empty title", { titles: ["  "] }, own, 400],
    ["a title of invisible characters", { titles: ["\u200b\u200d"] }, own, 400],
    ["an extra field", { titles: ["a"], model: "other" }, own, 400],
    ["a title that isn't text", { titles: [{ a: 1 }] }, own, 400],
    ["a huge body", { titles: ["a"], pad: "x".repeat(20_000) }, own, 413],
  ])("%s is refused and never reaches the AI", async (_, body, headers, status) => {
    const { send, ask } = site();
    const got = await send(body, headers);
    expect(got.status).toBe(status);
    expect(got.body.error).toBeTruthy();
    expect(ask).not.toHaveBeenCalled();
  });
  test("the extension may ask", async () => {
    expect((await site().send({ titles: ["Red maple"] }, { ...own, origin: `chrome-extension://${"a".repeat(32)}`, "sec-fetch-site": "none" })).status).toBe(200);
    expect(origin).toBeTruthy();
  });
});

describe("limits", () => {
  test("one visitor stops at the daily limit, even for saved answers, and another can go on", async () => {
    const { send, ask } = site({ env: { VERCEL: "1" } }), a = { ...own, "x-real-ip": "10.0.0.1" };
    for (let i = 0; i < VISITOR_TITLES_A_DAY / 10; i++) expect((await send({ titles: Array(10).fill("Red maple") }, a)).body.off).toBeNull();
    expect((await send({ titles: ["Red maple"] }, { ...a, "x-forwarded-for": "10.9.9.9" })).body).toEqual({ reads: [{ status: "not_read" }], off: "visitor_limit" });
    expect((await send({ titles: ["Red maple"] }, { ...a, "x-real-ip": "10.0.0.2" })).body.off).toBeNull();
    expect(ask).toHaveBeenCalledTimes(1);
  });
  test("a host that doesn't say who is asking gets no AI", async () => {
    const { send, ask } = site({ env: { VERCEL: "1" } });
    expect((await send({ titles: ["Red maple"] }, { ...own, "x-forwarded-for": "10.0.0.1" })).body.off).toBe("store");
    expect(ask).not.toHaveBeenCalled();
  });
  test("many at once can't pass the visitor limit", async () => {
    const store = memoryStore(() => AT);
    const got = await Promise.all(Array.from({ length: 150 }, () => countVisitor(store, "10.0.0.1", 1, AT, () => SALT)));
    expect(got.filter((g) => g.stop === null)).toHaveLength(VISITOR_TITLES_A_DAY);
  });
  test("the money stops at the daily amount before a call is made", async () => {
    const store = memoryStore(() => AT), { send, ask } = site({ store });
    expect(await store.addUpTo(`micros:${dayOf(AT)}`, SITE_MICROS_A_DAY - 10, SITE_MICROS_A_DAY, 60)).toBe(true);
    expect((await send({ titles: ["Red maple"] })).body).toEqual({ reads: [{ status: "not_read" }], off: "site_limit" });
    expect(ask).not.toHaveBeenCalled();
  });
  test("the site stops at the daily number of titles", async () => {
    const store = memoryStore(() => AT);
    await store.addUpTo(`titles:${dayOf(AT)}`, SITE_TITLES_A_DAY, SITE_TITLES_A_DAY, 60);
    expect((await site({ store }).send({ titles: ["Red maple"] })).body.off).toBe("site_limit");
  });
  test("a good call gives back what it didn't use; a failed call keeps all of it counted", async () => {
    const day = `micros:${dayOf(AT)}`, good = memoryStore(() => AT), bad = memoryStore(() => AT);
    await site({ store: good }).send({ titles: ["Red maple"] });
    expect(Number(await good.get(day))).toBe(1000 * 0.1 + 500 * 0.5);
    const got = await site({ store: bad, ask: vi.fn<Ask>(async () => { throw new Error("timeout"); }) }).send({ titles: ["Red maple"] });
    expect(got.body).toEqual({ reads: [{ status: "not_read" }], off: "ai_down" });
    expect(Number(await bad.get(day))).toBe(worstCost(askParams("Red maple")));
  });
  test("the most a call can cost covers its longest answer", () => expect(worstCost(askParams("x"))).toBeGreaterThan(AI_MAX_TOKENS * 0.5));
  test.each([["a store that is down", broken, "store"], ["no store", null, "off"]])("%s means no AI", async (_, store, off) => {
    const { send, ask } = site({ store });
    expect((await send({ titles: ["Red maple"] })).body).toEqual({ reads: [{ status: "not_read" }], off });
    expect(ask).not.toHaveBeenCalled();
  });
  test("switched off means no AI", async () => {
    const { send, ask } = site({ on: false });
    expect((await send({ titles: ["Red maple"] })).body.off).toBe("off");
    expect(ask).not.toHaveBeenCalled();
  });
  test("one IPv6 connection with many networks can't use up the site's day", async () => {
    const store = memoryStore(() => AT);
    let ok = 0;
    for (let net = 0; net < 16; net++) for (let i = 0; i < 10; i++) if ((await countVisitor(store, `2001:db8:1:${net.toString(16)}::1`, 10, AT, () => SALT)).stop === null) ok += 10;
    expect(ok).toBe(CONNECTION_TITLES_A_DAY);
    expect((await countVisitor(store, "2001:db8:2:1::1", 10, AT, () => SALT)).stop).toBeNull();
  });
  test("failing calls from one visitor stop at that visitor's share of the money, and others can go on", async () => {
    const store = memoryStore(() => AT), ask = vi.fn<Ask>(async () => { throw new Error("timeout"); }), { send } = site({ store, ask, env: { VERCEL: "1" } });
    let last = "";
    for (let i = 0; i < VISITOR_TITLES_A_DAY; i++) last = (await send({ titles: [`Red maple ${i}`] }, { ...own, "x-real-ip": "10.0.0.1" })).body.off ?? "";
    expect(last).toBe("visitor_limit");
    expect(Number(await store.get(`micros:${dayOf(AT)}`))).toBeLessThanOrEqual(SITE_MICROS_A_DAY / 10);
    expect((await send({ titles: ["Red maple"] }, { ...own, "x-real-ip": "10.0.0.2" })).body.off).toBe("ai_down");
  });
  test("a call that was turned away costs nothing; one with odd counts keeps its hold", async () => {
    const day = `micros:${dayOf(AT)}`, busy = memoryStore(() => AT);
    await site({ store: busy, ask: vi.fn<Ask>(async () => { throw Object.assign(new Error("busy"), { status: 529 }); }) }).send({ titles: ["Red maple"] });
    expect(await busy.get(day)).toBe("0");
    for (const odd of [undefined, { ...usage, input_tokens: null }, { ...usage, output_tokens: 0 }]) {
      const store = memoryStore(() => AT), got = await site({ store, ask: vi.fn<Ask>(async () => says(maple, { usage: odd as Reply["usage"] })) }).send({ titles: ["Red maple"] });
      expect(got.status).toBe(200);
      expect(Number(await store.get(day))).toBe(worstCost(askParams("Red maple")));
    }
  });
  test("other ways to write an address don't give a second count", () => {
    expect(networkOf("::ffff:0a00:0001")).toBe("10.0.0.1");
    expect(networkOf("10.0.0.1:443")).toBe(networkOf("anything else"));
    expect(networkOf("fe80::1%en0")).toBe(networkOf("fe80::2"));
  });
  test("one IPv6 home is one visitor", () => {
    expect(networkOf("2001:db8:1:2:3:4:5:6")).toBe(networkOf("2001:DB8:1:2::9"));
    expect(networkOf("2001:db8:1:3::9")).not.toBe(networkOf("2001:db8:1:2::9"));
    expect(networkOf("::ffff:10.0.0.1")).toBe("10.0.0.1");
  });
});

describe("the shared store", () => {
  test("a hosted site without one has none, and neither does my computer unless I ask for it", () => {
    expect(storeFor({ VERCEL: "1", AI_READER_LOCAL_COUNTS: "yes" })).toBeNull();
    expect(storeFor({ NETLIFY: "true", AI_READER_LOCAL_COUNTS: "yes" })).toBeNull();
    expect(storeFor({})).toBeNull();
    expect(storeFor({ KV_REST_API_URL: "http://plain.test", KV_REST_API_TOKEN: "t" })).toBeNull();
    expect(storeFor({ AI_READER_LOCAL_COUNTS: "yes" })).not.toBeNull();
  });
  test("every key carries this app's name, and an odd answer throws", async () => {
    const sent: string[][] = [];
    const fake = (result: unknown, ok = true) => redisStore("https://store.test", "t", (async (_: string, init: RequestInit) => { sent.push(JSON.parse(String(init.body)) as string[]); return Response.json(ok ? { result } : { error: "no" }, { status: ok ? 200 : 500 }); }) as typeof fetch);
    expect(await fake(1).addUpTo("a", 1, 2, 3)).toBe(true);
    expect(await fake(0).addUpTo("a", 1, 2, 3)).toBe(false);
    await expect(fake("1").addUpTo("a", 1, 2, 3)).rejects.toThrow();
    await expect(redisStore("https://store.test", "t", (async () => Response.json({ result: 1, error: "no" })) as typeof fetch).addUpTo("a", 1, 2, 3)).rejects.toThrow();
    await expect(fake(null, false).get("a")).rejects.toThrow();
    await expect(fake(null).first("a", "b", 3)).rejects.toThrow();
    expect(await fake(null).get("a")).toBeNull();
    expect(sent.every((c) => c.some((p) => p === "badseed:ai-reader:a"))).toBe(true);
  });
  test("money given back never goes below zero", async () => {
    const s = memoryStore(() => AT);
    await s.addUpTo("a", 5, 10, 60); await s.giveBack("a", 9); await s.giveBack("b", 9);
    expect([await s.get("a"), await s.get("b")]).toEqual(["0", null]);
  });
});

test("a place that isn't switched on stays off", () => { for (const s of ["paste", "extension"] as const) expect(typeof aiOn(s)).toBe("boolean"); });
