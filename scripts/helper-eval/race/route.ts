/**
 * The race test on the real Netlify store. run.sh puts this route in a throwaway draft deploy; it is never part of the app.
 * It has its own test store, spends nothing, needs the one-time word run.sh makes, and turns itself off after an hour.
 */
import { getStore } from "@netlify/blobs";
import { CAPS, countVisit, reserve, settle } from "@/lib/helper/limits";
import { blobStore, NEW_SPEND, SPEND, storeFor, wholeFetch } from "@/lib/helper/store";
import { addressOf } from "@/lib/helper/visitor";

export const dynamic = "force-dynamic";
const WORD = "__WORD__", ENDS = Number("__ENDS__");

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  if (q.get("word") !== WORD || Date.now() > ENDS) return new Response("Not found", { status: 404 });
  const name = `helper-race-${(q.get("store") ?? "a").replace(/[^a-z0-9]/g, "")}`;
  const store = blobStore(getStore({ name, consistency: "strong", fetch: wholeFetch }));
  const who = "192.0.2.1";
  switch (q.get("do")) {
    case "env": return Response.json({
      // Yes or no only, never the values.
      netlify: !!process.env.NETLIFY, blobs: !!process.env.NETLIFY_BLOBS_CONTEXT, appStore: (await storeFor()) !== null, key: !!process.env.ANTHROPIC_API_KEY,
      address: addressOf(req.headers) !== "local", sameHost: new URL(req.url).host === req.headers.get("host"), host: req.headers.get("host"),
    });
    // How long each step takes on the real store, and what it says when it fails.
    case "steps": {
      const raw = getStore({ name, consistency: "strong", fetch: wholeFetch }), out: string[] = [];
      const step = async (label: string, run: () => Promise<unknown>) => {
        const t = Date.now();
        const got = await Promise.race([run().then((v) => JSON.stringify(v) ?? "nothing", (e: Error) => `${e.name}: ${e.message}`), new Promise((r) => setTimeout(r, 4000, "no answer in 4 s"))]);
        out.push(`${label} ${Date.now() - t} ms ${String(got).slice(0, 200)}`);
      };
      await step("read, strong", () => raw.getWithMetadata("k", { type: "json", consistency: "strong" }));
      await step("read, eventual", () => raw.getWithMetadata("k", { type: "json", consistency: "eventual" }));
      await step("save if new", () => raw.setJSON("k", { n: 1 }, { onlyIfNew: true }));
      await step("read again", () => raw.getWithMetadata("k", { type: "json", consistency: "strong" }));
      return Response.json(out);
    }
    case "start": await store.write(SPEND, NEW_SPEND, null); return Response.json({ stop: await reserve(store, CAPS.dayMicros - 500) });
    case "reserve": return Response.json({ stop: await reserve(store, 100) });
    case "settle": await settle(store, 100, 40); return Response.json({ ok: true });
    case "visit": return Response.json({ stop: await countVisit(store, who) });
    case "inside": return Response.json({ stops: await Promise.all(Array.from({ length: 12 }, () => reserve(store, 100))) });
    case "spend": return Response.json((await store.read("spend"))?.value ?? null);
    default: return new Response("Not found", { status: 404 });
  }
}
