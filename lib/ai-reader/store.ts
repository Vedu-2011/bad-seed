/** Where the counts and saved answers live: Upstash Redis, over its web address. Without one the AI stays off. */
import type { Store } from "./limits";
import { serverSecret } from "./secret";
import { localTest } from "./surfaces";

const PREFIX = "badseed:ai-reader:";
const WAIT_MS = 1_500;
const ADD_UP_TO = `local n = tonumber(redis.call("GET", KEYS[1]) or "0")
if not n or n + tonumber(ARGV[1]) > tonumber(ARGV[2]) then return 0 end
redis.call("INCRBY", KEYS[1], ARGV[1])
if redis.call("TTL", KEYS[1]) < 0 then redis.call("EXPIRE", KEYS[1], ARGV[3]) end
return 1`;
const FIRST = `redis.call("SET", KEYS[1], ARGV[1], "NX", "EX", ARGV[2])
return redis.call("GET", KEYS[1])`;
/** A count that has already run out is left alone, so giving money back can't make a new one below zero. */
const GIVE_BACK = `local n = tonumber(redis.call("GET", KEYS[1]) or "0")
local by = math.min(n, tonumber(ARGV[1]))
if by > 0 then redis.call("DECRBY", KEYS[1], by) end
return 1`;
const CLEAR = `if redis.call("GET", KEYS[1]) == ARGV[1] then redis.call("DEL", KEYS[1]) end
return 1`;

export function redisStore(url: string, token: string, ask: typeof fetch = fetch): Store {
  const run = async (...command: string[]): Promise<unknown> => {
    const res = await ask(url, {
      method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify(command), signal: AbortSignal.timeout(WAIT_MS), cache: "no-store", redirect: "error",
    });
    const body: unknown = await res.json();
    if (!res.ok || typeof body !== "object" || !body || !("result" in body) || "error" in body) throw new Error("store");
    return body.result;
  };
  const text = (v: unknown): string => { if (typeof v !== "string") throw new Error("store"); return v; };
  return {
    get: async (key) => { const v = await run("GET", PREFIX + key); return v === null ? null : text(v); },
    set: async (key, value, seconds) => { await run("SET", PREFIX + key, value, "EX", String(seconds)); },
    first: async (key, value, seconds) => text(await run("EVAL", FIRST, "1", PREFIX + key, value, String(seconds))),
    addUpTo: async (key, by, limit, seconds) => {
      const v = await run("EVAL", ADD_UP_TO, "1", PREFIX + key, String(by), String(limit), String(seconds));
      if (v !== 0 && v !== 1) throw new Error("store");
      return v === 1;
    },
    clear: async (key, value) => { await run("EVAL", CLEAR, "1", PREFIX + key, value); },
    giveBack: async (key, by) => { await run("EVAL", GIVE_BACK, "1", PREFIX + key, String(by)); },
  };
}

/** For my own computer only: the counts vanish when the server stops. */
export function memoryStore(now: () => number = Date.now): Store {
  const kept = new Map<string, { value: string; until: number }>();
  const read = (key: string): string | null => { const k = kept.get(key); return k && k.until > now() ? k.value : null; };
  const write = (key: string, value: string, seconds: number) => { kept.set(key, { value, until: now() + seconds * 1000 }); };
  return {
    get: async (key) => read(key),
    set: async (key, value, seconds) => write(key, value, seconds),
    first: async (key, value, seconds) => { const old = read(key); if (old !== null) return old; write(key, value, seconds); return value; },
    addUpTo: async (key, by, limit, seconds) => {
      const old = read(key), total = Number(old ?? 0) + by;
      if (!(total <= limit)) return false;
      if (old === null) write(key, String(total), seconds);
      else kept.set(key, { ...kept.get(key)!, value: String(total) });
      return true;
    },
    clear: async (key, value) => { if (read(key) === value) kept.delete(key); },
    giveBack: async (key, by) => { const k = kept.get(key), n = Number(read(key) ?? 0); if (k && n > 0) kept.set(key, { ...k, value: String(Math.max(0, n - by)) }); },
  };
}

let local: Store | null = null;
export function storeFor(env: Record<string, string | undefined>): Store | null {
  const url = env.KV_REST_API_URL, token = env.KV_REST_API_TOKEN;
  if (url && token) return /^https:\/\//.test(url) ? redisStore(url, token) : null;
  if (!localTest(env) || env.AI_READER_LOCAL_COUNTS !== "yes") return null;
  return (local ??= memoryStore());
}

/** The owner's switch: AI_READER=off turns the AI off without a new release. Any value that isn't a plain "on" counts as off, so a typo can't leave it on. */
export const switchedOff = (env: Record<string, string | undefined>): boolean => !/^\s*["']?(?:on|yes|true|1)?["']?\s*$/i.test(env.AI_READER ?? "");
/** True when the server has what it needs to ask the AI: its key, a place for the counts, and the switch not off. It doesn't say which one is missing. */
export const readerReady = (env: Record<string, string | undefined>): boolean => !switchedOff(env) && serverSecret(env) !== "" && storeFor(env) !== null;
