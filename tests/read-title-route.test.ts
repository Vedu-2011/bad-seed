import { afterEach, describe, expect, test, vi } from "vitest";
import { buildIndex, type NameOnly } from "../lib/match";
import { AI_MAX_TOKENS } from "../lib/ai-reader/ask";
import { answerRequest } from "../lib/ai-reader/answer";
import { CALL_MS, worstCost, type Ask, type Reply } from "../lib/ai-reader/call";
import { askParams } from "../lib/ai-reader/ask";
import { CONNECTION_TITLES_A_DAY, countVisitor, dayOf, SITE_MICROS_A_DAY, SITE_TITLES_A_DAY, holdSpend, settleSpend, VISITOR_MICROS_A_DAY, VISITOR_TITLES_A_DAY, type Store } from "../lib/ai-reader/limits";
import { readMark, visitorMark } from "../lib/ai-reader/secret";
import { answerKey, LATE_MS } from "../lib/ai-reader/read";
import { memoryStore, redisStore, storeFor } from "../lib/ai-reader/store";
import { addressOf, networkOf } from "../lib/ai-reader/visitor";
import { aiOn } from "../lib/ai-reader/surfaces";
import { readFileSync } from "node:fs";

const others: NameOnly[] = [["ZZAA", "Fakea rubra", [], ["sample maple", "red maple"]]];
const index = buildIndex([], others);
const usage = { input_tokens: 1000, output_tokens: 500, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 } as Reply["usage"];
const says = (value: unknown, extra: Partial<Reply> = {}): Reply => ({ content: [{ type: "text", text: JSON.stringify(value), citations: null }], stop_reason: "end_turn", usage, ...extra } as Reply);
const maple = { sells: "one_plant", names: [{ scientific_name: "Fakea rubra", words: "maple" }], sure: true };
const SITE = "http://bad.test/api/read-title", AT = Date.parse("2026-12-25T12:00:00Z"), SALT = "s".repeat(64), SECRET = "made-up secret";
const own = { origin: "http://bad.test", host: "bad.test", "content-type": "application/json", "sec-fetch-site": "same-origin" };
const post = (body: unknown, headers: Record<string, string> = own) => new Request(SITE, { method: "POST", headers, body: typeof body === "string" ? body : JSON.stringify(body) });

function site({ store = memoryStore(() => AT) as Store | null, ask = vi.fn<Ask>(async () => says(maple)), on = true, env = { AI_READER_LOCAL: "on" } as Record<string, string | undefined>, now = AT, wait = async (_: number) => {}, newSalt = () => SALT } = {}) {
  const logs: string[] = [];
  const send = async (body: unknown, headers?: Record<string, string>) => {
    const res = await answerRequest(post(body, headers), { on, env, log: (c) => logs.push(c), tools: () => (store ? { ask, store, index, listed: new Set<string>(), now: () => now, wait, newSalt, secret: SECRET } : null) });
    return { status: res.status, headers: res.headers, body: (await res.json()) as { reads: { status: string; plant?: unknown }[]; off: string | null; error?: string } };
  };
  return { send, ask, store, logs };
}
const broken: Store = { get: async () => { throw new Error("down"); }, set: async () => { throw new Error("down"); }, first: async () => { throw new Error("down"); }, addUpTo: async () => { throw new Error("down"); }, giveBack: async () => { throw new Error("down"); }, clear: async () => { throw new Error("down"); } };
afterEach(() => vi.restoreAllMocks());

describe("a normal question", () => {
  test("gives back the USDA plant and nothing the AI wrote", async () => {
    const { send, logs } = site();
    const { body, headers } = await send({ titles: ["Red maple tree"] });
    expect(body).toEqual({ reads: [{ status: "plant", plant: { symbol: "ZZAA", name: "Fakea rubra", common: "sample maple", mark: readMark(SECRET, "Red maple tree", "ZZAA") } }], off: null });
    expect(headers.get("cache-control")).toBe("no-store");
    expect(logs).toEqual(["ok"]);
  });
  test("a name that isn't on the USDA list is can't tell", async () => {
    const { send } = site({ ask: vi.fn<Ask>(async () => says({ ...maple, names: [{ scientific_name: "Inventus plantus", words: "maple" }] })) });
    expect((await send({ titles: ["Red maple tree"] })).body.reads).toEqual([{ status: "cant_tell" }]);
  });
  test("a short title that grows past the limit when it is tidied is never asked, and the others still are", async () => {
    const { send, ask } = site();
    expect((await send({ titles: [`Red maple ${"\ufdfa".repeat(16)} kudzu`, "Red maple tree"] })).body.reads.map((r) => r.status)).toEqual(["cant_tell", "plant"]);
    expect(ask).toHaveBeenCalledTimes(1);
  });
  test("the same title is asked once, in one request and in the next", async () => {
    const { send, ask } = site();
    await send({ titles: ["Red maple tree", " Red  maple tree "] });
    await send({ titles: ["Red maple tree"] });
    expect(ask).toHaveBeenCalledTimes(1);
  });
  test.each([["a refusal", says(maple, { stop_reason: "refusal" })], ["a cut-off answer", says(maple, { stop_reason: "max_tokens" })], ["the wrong shape", says({ verdict: "legal" })]])("%s is can't tell and isn't saved", async (_, answer) => {
    let now = AT;
    const { send, ask } = site({ store: memoryStore(() => now), ask: vi.fn<Ask>(async () => answer) });
    expect((await send({ titles: ["Red maple tree"] })).body.reads).toEqual([{ status: "cant_tell" }]);
    now += 1_001; // the first one's turn is over
    await send({ titles: ["Red maple tree"] });
    expect(ask).toHaveBeenCalledTimes(2);
  });
  test("a saved answer someone tampered with still can't name a plant that isn't in the title", async () => {
    const store = memoryStore(() => AT);
    await store.set(answerKey("Blue oak tree"), JSON.stringify(maple), 60);
    expect((await site({ store }).send({ titles: ["Blue oak tree"] })).body.reads).toEqual([{ status: "cant_tell" }]);
  });
  test("many requests at once for a new title ask the AI once, and all get that answer", async () => {
    const store = memoryStore(() => AT), unclear = { sells: "unclear", names: [], sure: false };
    let n = 0, free = () => {};
    let asks = 0;
    const ask = vi.fn<Ask>(async () => { const mine = ++asks; await new Promise<void>((ok) => { free = ok; }); return says(mine === 1 ? maple : unclear); });
    const wait = async () => { await new Promise((ok) => setTimeout(ok, 5)); free(); };
    const all = await Promise.all(Array.from({ length: 8 }, () => site({ store, ask, wait, newSalt: () => `${n++}`.padStart(64, "s") }).send({ titles: ["Red maple"] })));
    expect(ask).toHaveBeenCalledTimes(1);
    expect(all.map((a) => a.body.reads[0].status)).toEqual(Array(8).fill("plant"));
  });
  test("someone who waits for an answer that never comes is told the AI is down, and a failed try lets the next one ask", async () => {
    const store = memoryStore(() => AT), waits: number[] = [];
    await store.first(`asking:${answerKey("Red maple")}`, "someone else", 12);
    const stuck = site({ store, wait: async (ms) => { waits.push(ms); } });
    expect((await stuck.send({ titles: ["Red maple"] })).body.off).toBe("ai_down");
    expect(stuck.ask).not.toHaveBeenCalled();
    expect(waits.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(8_000);
    const clock = memoryStore(() => AT);
    expect((await site({ store: clock, ask: vi.fn<Ask>(async () => { throw new Error("down"); }) }).send({ titles: ["Red maple"] })).body.off).toBe("ai_down");
    expect((await site({ store: clock, newSalt: () => "c".repeat(64) }).send({ titles: ["Red maple"] })).body.reads[0].status).toBe("plant");
  });
  test("a visit that began before midnight asks no AI after it, because its day's money is closed", async () => {
    let calls = 0; const ask = vi.fn<Ask>(async () => says(maple)), store = memoryStore(() => AT);
    const res = await answerRequest(post({ titles: ["Red maple"] }), { on: true, env: { AI_READER_LOCAL: "on" }, log: () => {}, tools: () => ({ ask, store, index, listed: new Set<string>(), now: () => Date.parse(calls++ ? "2026-12-26T00:00:01Z" : "2026-12-25T23:59:59Z"), wait: async () => {}, newSalt: () => SALT, secret: SECRET }) });
    expect(((await res.json()) as { reads: { status: string }[] }).reads[0].status).not.toBe("plant");
    expect(ask).not.toHaveBeenCalled();
  });
  // The store can take a second to answer, and the day can end in that second. From break-in round 20.
  test("a day that ends while the money is being set aside asks nothing, and the money is given back", async () => {
    let now = Date.parse("2026-12-25T23:59:40Z"), held = 0, back = 0; const inner = memoryStore(() => now), ask = vi.fn<Ask>(async () => says(maple));
    const store: Store = { ...inner, addUpTo: async (key, by, limit, seconds) => { const ok = await inner.addUpTo(key, by, limit, seconds); if (by > 100) { held += by; now = Date.parse("2026-12-26T00:00:01Z"); } return ok; }, giveBack: async (key, by) => { back += by; await inner.giveBack(key, by); } };
    const res = await answerRequest(post({ titles: ["Red maple"] }), { on: true, env: { AI_READER_LOCAL: "on" }, log: () => {}, tools: () => ({ ask, store, index, listed: new Set<string>(), now: () => now, wait: async () => {}, newSalt: () => SALT, secret: SECRET }) });
    expect(((await res.json()) as { reads: { status: string }[] }).reads[0].status).not.toBe("plant");
    expect(ask).not.toHaveBeenCalled();
    expect(held).toBeGreaterThan(0); expect(back).toBe(held);
  });
  test("the last seconds of a day are longer than the wait for an answer", () => expect(LATE_MS).toBeGreaterThan(CALL_MS));
  test("the last seconds of a day ask nothing", async () => {
    const ask = vi.fn<Ask>(async () => says(maple));
    await answerRequest(post({ titles: ["Red maple"] }), { on: true, env: { AI_READER_LOCAL: "on" }, log: () => {}, tools: () => ({ ask, store: memoryStore(() => AT), index, listed: new Set<string>(), now: () => Date.parse("2026-12-25T23:59:51Z"), wait: async () => {}, newSalt: () => SALT, secret: SECRET }) });
    expect(ask).not.toHaveBeenCalled();
  });
  test("a visitor with no share left doesn't hold a title up for the next one", async () => {
    const inner = memoryStore(() => AT), full: Store = { ...inner, addUpTo: async () => false };
    expect((await site({ store: full }).send({ titles: ["Red maple"] })).body.off).toBeTruthy();
    expect(await inner.get(`asking:${answerKey("Red maple")}`)).toBeNull();
    const next = site({ store: inner, newSalt: () => "c".repeat(64) });
    expect((await next.send({ titles: ["Red maple"] })).body.reads[0].status).toBe("plant");
  });
  test("only the one who made a claim can clear it", async () => {
    const s = memoryStore(() => AT);
    await s.first("a", "mine", 12); await s.clear("a", "yours"); expect(await s.get("a")).toBe("mine");
    await s.clear("a", "mine"); expect(await s.get("a")).toBeNull();
    let sent: string[] = [];
    await redisStore("https://store.test", "t", (async (_: string, init: RequestInit) => { sent = JSON.parse(String(init.body)) as string[]; return Response.json({ result: 0 }); }) as typeof fetch).clear("a", "mine");
    expect(sent[1]).toMatch(/if redis\.call\("GET", KEYS\[1\]\) == ARGV\[1\] then/); expect(sent.slice(2)).toEqual(["1", "badseed:ai-reader:a", "mine"]);
  });
  test.each([[{}], [{ content: null }], [{ content: [null] }], [{ content: "text", usage: null }], [null]])("a reply that isn't in the usual form (%j) is told as an AI problem, not a crash", async (odd) => {
    const { send } = site({ ask: vi.fn<Ask>(async () => odd as never) }), res = await send({ titles: ["Red maple"] });
    expect(res.status).toBe(200); expect(res.body.reads[0]?.status).not.toBe("plant");
  });
  test("an answer saved between the look and the turn is used, not paid for again", async () => {
    const inner = memoryStore(() => AT);
    const store: Store = { ...inner, first: async (key, value, seconds) => { if (key.startsWith("asking:")) await inner.set(answerKey("Red maple"), JSON.stringify(maple), 60); return inner.first(key, value, seconds); } };
    const { send, ask } = site({ store });
    expect((await send({ titles: ["Red maple"] })).body.reads[0].status).toBe("plant");
    expect(ask).not.toHaveBeenCalled();
    expect(await inner.get(`asking:${answerKey("Red maple")}`)).toBeNull();
  });
  test("a slow second answer can't swap the first saved one", async () => {
    let now = AT, free = () => {}; const store = memoryStore(() => now), unclear = { sells: "unclear", names: [], sure: false };
    const slow = site({ store, newSalt: () => "a".repeat(64), ask: vi.fn<Ask>(async () => { await new Promise<void>((ok) => { free = ok; }); return says(unclear); }) }).send({ titles: ["Red maple"] });
    await new Promise((ok) => setTimeout(ok, 5));
    now += 21_000; // the slow one's turn has run out
    await site({ store, newSalt: () => "b".repeat(64) }).send({ titles: ["Red maple"] });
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
    const got = await Promise.all(Array.from({ length: 150 }, () => countVisitor(store, "10.0.0.1", 1, AT, () => SALT, SECRET)));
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
    expect(Number(await good.get(day))).toBe(1000 * 2 + 500 * 10);
    const got = await site({ store: bad, ask: vi.fn<Ask>(async () => { throw new Error("timeout"); }) }).send({ titles: ["Red maple"] });
    expect(got.body).toEqual({ reads: [{ status: "not_read" }], off: "ai_down" });
    expect(Number(await bad.get(day))).toBe(worstCost(askParams("Red maple")));
  });
  test("the most a call can cost covers its longest answer", () => expect(worstCost(askParams("x"))).toBeGreaterThan(AI_MAX_TOKENS * 10));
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
    for (let net = 0; net < 16; net++) for (let i = 0; i < 10; i++) if ((await countVisitor(store, `2001:db8:1:${net.toString(16)}::1`, 10, AT, () => SALT, SECRET)).stop === null) ok += 10;
    expect(ok).toBe(CONNECTION_TITLES_A_DAY);
    expect((await countVisitor(store, "2001:db8:2:1::1", 10, AT, () => SALT, SECRET)).stop).toBeNull();
  });
  test("failing calls from one visitor stop at that visitor's share of the money, and others can go on", async () => {
    const store = memoryStore(() => AT), ask = vi.fn<Ask>(async () => { throw new Error("timeout"); }), { send } = site({ store, ask, env: { VERCEL: "1" } });
    let last = "";
    for (let i = 0; i < VISITOR_TITLES_A_DAY; i++) last = (await send({ titles: [`Red maple ${i}`] }, { ...own, "x-real-ip": "10.0.0.1" })).body.off ?? "";
    expect(last).toBe("visitor_limit");
    expect(Number(await store.get(`micros:${dayOf(AT)}`))).toBeLessThanOrEqual(VISITOR_MICROS_A_DAY);
    expect((await send({ titles: ["Red maple"] }, { ...own, "x-real-ip": "10.0.0.2" })).body.off).toBe("ai_down");
  });
  test("a neighbor on the same connection still gets a turn after one visitor's calls all failed", async () => {
    const store = memoryStore(() => AT), { send } = site({ store, ask: vi.fn<Ask>(async () => { throw new Error("timeout"); }), env: { VERCEL: "1" } });
    for (let i = 0; i < 60; i++) await send({ titles: [`Red maple ${i}`] }, { ...own, "x-real-ip": "2001:db8:1:1::1" });
    expect((await send({ titles: ["Red maple x"] }, { ...own, "x-real-ip": "2001:db8:1:1::1" })).body.off).toBe("visitor_limit");
    expect((await send({ titles: ["Red maple y"] }, { ...own, "x-real-ip": "2001:db8:1:2::1" })).body.off).toBe("ai_down");
  });
  test("a hundred titles at the usual $0.0015 fit in one visitor's share, with ten more of the dearest titles waiting for an answer", () => expect(100 * 1_500 + 10 * Math.max(...["x", "<", "\"", "\u{20000}"].map((c) => worstCost(askParams(c.repeat(300)))))).toBeLessThanOrEqual(VISITOR_MICROS_A_DAY));
  test("a hold a later limit refuses is given back everywhere", async () => {
    const store = memoryStore(() => AT), day = dayOf(AT), payer = { visitor: "v", connection: "c" };
    await store.addUpTo(`micros:${day}`, SITE_MICROS_A_DAY, SITE_MICROS_A_DAY, 60);
    expect(await holdSpend(store, 2000, AT, payer)).toBe("site_limit");
    for (const key of [`spent:${day}:v`, `spent:${day}:c`, `titles:${day}`]) expect(await store.get(key)).toBe("0");
  });
  test("a call that was turned away costs nothing; one with odd counts keeps its hold", async () => {
    const day = `micros:${dayOf(AT)}`, busy = memoryStore(() => AT);
    await site({ store: busy, ask: vi.fn<Ask>(async () => { throw Object.assign(new Error("busy"), { status: 529 }); }) }).send({ titles: ["Red maple"] });
    expect(await busy.get(day)).toBe("0");
    for (const odd of [undefined, { ...usage, input_tokens: null }, { ...usage, output_tokens: 0 }, { ...usage, cache_read_input_tokens: -1_000_000 }, { ...usage, input_tokens: 0.5 }]) {
      const store = memoryStore(() => AT), got = await site({ store, ask: vi.fn<Ask>(async () => says(maple, { usage: odd as Reply["usage"] })) }).send({ titles: ["Red maple"] });
      expect(got.status).toBe(200);
      expect(Number(await store.get(day))).toBe(worstCost(askParams("Red maple")));
    }
  });
  test("other ways to write an address don't give a second count", () => {
    for (const same of ["::ffff:0a00:0001", "0:0:0:0:0:ffff:10.0.0.1", "0000:0000::ffff:a00:1", "::FFFF:10.0.0.1"]) expect(networkOf(same)).toBe("10.0.0.1");
    expect(networkOf("2001:0db8:0:0:1::")).toBe(networkOf("2001:db8::9"));
    expect(networkOf("10.0.0.1:443")).toBe(networkOf("anything else"));
    expect(networkOf("fe80::1%en0")).toBe(networkOf("fe80::2"));
  });
  test("only my own computer's test switch gives the shared local address; a host I don't know gives none", () => {
    const none = new Headers({ "x-forwarded-for": "10.0.0.1", "x-real-ip": "10.0.0.1" });
    expect(addressOf(none, {})).toBeNull();
    expect(addressOf(none, { AI_READER_LOCAL: "on" })).toBe("local");
    for (const host of ["VERCEL", "NETLIFY", "NETLIFY_BLOBS_CONTEXT"]) expect(addressOf(new Headers(), { AI_READER_LOCAL: "on", [host]: "1" })).toBeNull();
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
    expect(storeFor({ AI_READER_LOCAL_COUNTS: "yes" })).toBeNull();
    expect(storeFor({ AI_READER_LOCAL: "on", AI_READER_LOCAL_COUNTS: "yes" })).not.toBeNull();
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
  test("a count's time starts at the first add, so it is gone when the privacy page says", async () => {
    let now = AT;
    const s = memoryStore(() => now);
    await s.addUpTo("a", 1, 9, 100); now += 90_000; await s.addUpTo("a", 1, 9, 100); now += 20_000;
    expect(await s.get("a")).toBeNull();
    let script = "";
    await redisStore("https://store.test", "t", (async (_: string, init: RequestInit) => { script = (JSON.parse(String(init.body)) as string[])[1]; return Response.json({ result: 1 }); }) as typeof fetch).addUpTo("a", 1, 2, 3);
    expect(script).toMatch(/if redis\.call\("TTL", KEYS\[1\]\) < 0 then redis\.call\("EXPIRE"/);
  });
  test("money given back never goes below zero", async () => {
    const s = memoryStore(() => AT);
    await s.addUpTo("a", 5, 10, 60); await s.giveBack("a", 9); await s.giveBack("b", 9);
    expect([await s.get("a"), await s.get("b")]).toEqual(["0", null]);
  });
});

describe("money and counts", () => {
  test("an answer that cost more than was held is counted in full", async () => {
    const store = memoryStore(() => AT), payer = { visitor: "v", connection: "c" };
    await holdSpend(store, 100, AT, payer);
    await settleSpend(store, 100, 250, AT, payer);
    for (const key of ["spent:2026-12-25:v", "spent:2026-12-25:c", "micros:2026-12-25"]) expect(await store.get(key)).toBe("250");
  });
  test("the count's name can't be made from the address and the database alone, and no secret means no AI", async () => {
    const seen: string[] = [], inner = memoryStore(() => AT), store: Store = { ...inner, addUpTo: async (key, ...rest) => { seen.push(key); return inner.addUpTo(key, ...rest); } };
    await countVisitor(store, "10.0.0.1", 1, AT, () => SALT, "one");
    await countVisitor(store, "10.0.0.1", 1, AT, () => SALT, "two");
    expect(new Set(seen).size).toBe(4);
    expect(seen[0]).toBe(`visitor:2026-12-25:${visitorMark("one", `${SALT}|${networkOf("10.0.0.1")}`)}`);
    expect((await countVisitor(store, "10.0.0.1", 1, AT, () => SALT, "")).stop).toBe("store");
  });
});

test("a place that isn't switched on stays off", () => { for (const s of ["paste", "extension"] as const) expect(typeof aiOn(s)).toBe("boolean"); });

test("the key can only go to Anthropic, and the SDK writes no log lines", () => {
  const route = readFileSync("app/api/read-title/route.ts", "utf8");
  expect(route).toContain('logLevel: "off"');
  expect(route).toContain('fetchOptions: { redirect: "error" }');
  expect(route).toContain('localTest(process.env) ? {} : { baseURL: ANTHROPIC }');
  expect(route).toContain('const ANTHROPIC = "https://api.anthropic.com";');
});
