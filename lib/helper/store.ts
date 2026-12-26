/**
 * Where the counters live. Any store works if it can do these four things, and `write` must be "only if nobody changed it since I read it".
 * Netlify Blobs on Netlify, Upstash Redis anywhere its two env vars are set. With neither, the AI stays off and the rules answer.
 */
export interface CounterStore {
  read(key: string): Promise<{ value: unknown; tag: string } | null>;
  /** Saves only if the key is still at `tag` (null = still doesn't exist). False means someone else wrote first. */
  write(key: string, value: unknown, tag: string | null): Promise<boolean>;
  list(prefix: string): Promise<string[]>;
  remove(key: string): Promise<void>;
  /** The newest spend count this running copy of the server has seen in this store. A lower one later means the store lost some of it. */
  seen: Seen;
}
export type Seen = { spend?: { n: number; day: string; dayMicros: number; totalMicros: number } };

export const SPEND = "spend";
/** `n` goes up by one at every save, so it never goes down even when unused money is given back. */
export const NEW_SPEND = { n: 0, day: "", dayMicros: 0, totalMicros: 0 };

export function memoryStore(): CounterStore {
  const data = new Map<string, { value: string; tag: number }>();
  let at = 0;
  return {
    async read(key) { const hit = data.get(key); return hit ? { value: JSON.parse(hit.value), tag: String(hit.tag) } : null; },
    async write(key, value, tag) {
      const hit = data.get(key);
      if ((hit ? String(hit.tag) : null) !== tag) return false;
      data.set(key, { value: JSON.stringify(value), tag: ++at });
      return true;
    },
    async list(prefix) { return [...data.keys()].filter((k) => k.startsWith(prefix)); },
    async remove(key) { data.delete(key); },
    seen: {},
  };
}

/**
 * Next keeps a second copy of every response, and then the Blobs library waits forever to throw one away: it does that each time a
 * counter doesn't exist yet. Reading the whole answer first and handing on a fresh one avoids that.
 */
export const wholeFetch: typeof fetch = async (url, init) => {
  const res = await fetch(url, { ...init, cache: "no-store" });
  const body = await res.arrayBuffer();
  return new Response(body.byteLength ? body : null, { status: res.status, statusText: res.statusText, headers: res.headers });
};
const STORE_MS = 3_000;
/** A store that doesn't answer in 3 seconds counts as down, and that keeps the AI off. */
async function soon<T>(work: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try { return await Promise.race([work, new Promise<never>((_, no) => { timer = setTimeout(() => no(new Error("the store is slow")), STORE_MS); })]); }
  finally { clearTimeout(timer); }
}
type Blobs = import("@netlify/blobs").Store;
export function blobStore(blobs: Blobs, seen: Seen = {}): CounterStore {
  return {
    async read(key) {
      const hit = await soon(blobs.getWithMetadata(key, { type: "json", consistency: "strong" }));
      if (!hit) return null;
      if (!hit.etag) throw new Error("no etag"); // without it a write can't be conditional
      return { value: hit.data, tag: hit.etag };
    },
    async write(key, value, tag) { return (await soon(blobs.setJSON(key, value, tag === null ? { onlyIfNew: true } : { onlyIfMatch: tag }))).modified; },
    async list(prefix) { return (await soon(blobs.list({ prefix }))).blobs.map((b) => b.key); },
    async remove(key) { await soon(blobs.delete(key)); },
    seen,
  };
}

/** Upstash shares one database between apps, so every key of mine starts with this. */
export const REDIS_PREFIX = "badseed:helper:";
/** Looks and saves in one step inside Redis. ARGV[1] is the tag I read, or "" when there was nothing. */
export const REDIS_SAVE = `local c = redis.call('GET', KEYS[1])
if ARGV[1] == '' then
  if c then return 0 end
elseif not c or string.sub(c, 1, 36) ~= ARGV[1] then
  return 0
end
redis.call('SET', KEYS[1], ARGV[2])
return 1`;
/** Upstash Redis over plain web requests. A value is saved as a new 36-letter tag, then the value itself. */
export function redisStore(url: string, token: string, seen: Seen = {}): CounterStore {
  const run = async (...command: (string | number)[]): Promise<unknown> => {
    // A redirect is refused, so the token never goes to another address.
    const res = await soon(fetch(url, { method: "POST", cache: "no-store", redirect: "error", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify(command), signal: AbortSignal.timeout(STORE_MS) }));
    const body = res.ok ? ((await soon(res.json())) as { result?: unknown; error?: unknown }) : null;
    if (!body || body.error !== undefined || body.result === undefined) throw new Error(`the store said no (${res.status})`);
    return body.result;
  };
  return {
    async read(key) {
      const hit = await run("GET", REDIS_PREFIX + key);
      if (hit === null) return null;
      if (typeof hit !== "string" || hit.length < 37) throw new Error("the store has something I didn't save");
      return { value: JSON.parse(hit.slice(36)), tag: hit.slice(0, 36) };
    },
    async write(key, value, tag) { return (await run("EVAL", REDIS_SAVE, 1, REDIS_PREFIX + key, tag ?? "", crypto.randomUUID() + JSON.stringify(value))) === 1; },
    async list(prefix) {
      const found = new Set<string>();
      let at = "0";
      do {
        const [next, keys] = (await run("SCAN", at, "MATCH", `${REDIS_PREFIX}${prefix.replace(/[\\*?[\]]/g, "\\$&")}*`, "COUNT", 500)) as [string | number, string[]];
        for (const k of keys) found.add(k.slice(REDIS_PREFIX.length));
        at = String(next);
      } while (at !== "0");
      return [...found];
    },
    async remove(key) { await run("DEL", REDIS_PREFIX + key); },
    seen,
  };
}

let local: CounterStore | null = null;
/** One memory for each real store, kept between questions. A new store object is made for every question. */
const SEEN = new Map<string, Seen>();
const seenAt = (where: string): Seen => { const s = SEEN.get(where) ?? {}; SEEN.set(where, s); return s; };
export async function storeFor(env: Record<string, string | undefined> = process.env): Promise<CounterStore | null> {
  if (env.NETLIFY_BLOBS_CONTEXT || env.NETLIFY) {
    const { getStore } = await import("@netlify/blobs");
    return blobStore(getStore({ name: "helper-limits", consistency: "strong", fetch: wholeFetch }), seenAt("netlify"));
  }
  // Vercel's Upstash add-on sets the KV_ names. Upstash's own page gives the UPSTASH_ ones.
  const url = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL, token = env.KV_REST_API_URL ? env.KV_REST_API_TOKEN : env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token && url.startsWith("https://")) return redisStore(url, token, seenAt(url));
  // One process on my own computer, for tests and the demo build. Hosts run many copies, so it is never picked there.
  if (env.HELPER_STORE === "memory" && !env.VERCEL) {
    if (!local) { local = memoryStore(); await local.write(SPEND, NEW_SPEND, null); }
    return local;
  }
  return null;
}
