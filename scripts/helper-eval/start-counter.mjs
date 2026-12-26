// Starts the chat's spend counter in Upstash, once, before the AI is switched on. The site never does this itself: a counter that is gone keeps the AI off.
// Run it for the first start only. If a counter that was there has gone, look up the real spend in the Anthropic Console first: starting again gives a fresh $5.
// KV_REST_API_URL=... KV_REST_API_TOKEN=... node scripts/helper-eval/start-counter.mjs     (free: one small save, and it never changes a counter that is already there)
import { randomUUID } from "node:crypto";
const { KV_REST_API_URL: url, KV_REST_API_TOKEN: token } = process.env;
const stop = (why) => { console.error(why); process.exit(1); };
if (!url || !token) stop("Set KV_REST_API_URL and KV_REST_API_TOKEN first. Nothing was changed.");
// The same shape as NEW_SPEND in lib/helper/store.ts, behind the 36-letter tag the site saves with. tests/helper-counter.test.ts checks they agree.
const zero = randomUUID() + JSON.stringify({ n: 0, day: "", dayMicros: 0, totalMicros: 0 });
const res = await fetch(url, { method: "POST", redirect: "error", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify(["SET", "badseed:helper:spend", zero, "NX"]), signal: AbortSignal.timeout(10_000) }).catch(() => null);
const body = res?.ok ? await res.json().catch(() => null) : null;
if (!body || body.error !== undefined || body.result === undefined) stop("Upstash didn't answer. I can't tell if the counter was started, so run this again.");
console.log(body.result === "OK" ? "Started the spend counter at $0." : "There is already a spend counter, so I left it alone.");
