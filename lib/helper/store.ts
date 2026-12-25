/**
 * Where the counters live. Any store works if it can do these four things, and `write` must be "only if nobody changed it since I read it".
 * Netlify Blobs is used on Netlify. Anywhere else there is no store yet, so the AI stays off and the rules answer.
 */
export interface CounterStore {
  read(key: string): Promise<{ value: unknown; tag: string } | null>;
  /** Saves only if the key is still at `tag` (null = still doesn't exist). False means someone else wrote first. */
  write(key: string, value: unknown, tag: string | null): Promise<boolean>;
  list(prefix: string): Promise<string[]>;
  remove(key: string): Promise<void>;
}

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
export function blobStore(blobs: Blobs): CounterStore {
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
  };
}

let local: CounterStore | null = null;
export async function storeFor(env: Record<string, string | undefined> = process.env): Promise<CounterStore | null> {
  if (env.NETLIFY_BLOBS_CONTEXT || env.NETLIFY) {
    const { getStore } = await import("@netlify/blobs");
    return blobStore(getStore({ name: "helper-limits", consistency: "strong", fetch: wholeFetch }));
  }
  // One process on my own computer, for tests and the demo build. Hosts run many copies, so it is never picked there.
  if (env.HELPER_STORE === "memory" && !env.VERCEL) return (local ??= memoryStore());
  return null;
}
