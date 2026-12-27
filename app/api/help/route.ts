import Anthropic from "@anthropic-ai/sdk";
import { answer } from "@/lib/helper/answer";
import { modelFrom, type Client, type Code } from "@/lib/helper/ai";
import { countVisit, reserve, settle } from "@/lib/helper/limits";
import { readRequest } from "@/lib/helper/request";
import { storeFor, type CounterStore } from "@/lib/helper/store";
import { addressOf } from "@/lib/helper/visitor";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });
/** Reason codes only. Nobody's words, address or list ever go in a log. */
const log = (codes: string[]) => { process.stdout.write(`help ${codes.join(",")}\n`); };

/** Chat words go to Anthropic itself, as /privacy says. A host can set ANTHROPIC_BASE_URL to send them through its own servers, so only a test copy on this computer may change the address. */
const baseURL = () => { const set = process.env.ANTHROPIC_BASE_URL ?? ""; return /^http:\/\/(?:127\.0\.0\.1|localhost):\d+$/.test(set) ? set : "https://api.anthropic.com"; };
/** The off switch, however it's written. Only nothing at all, on, true, yes or 1 leaves the AI on, so a slip like "of" turns it off. */
const switchedOff = () => !/^(?:|on|true|yes|1)$/i.test((process.env.HELPER_AI ?? "").trim());
function clientFor(key: string): Client {
  const sdk = new Anthropic({ apiKey: key, baseURL: baseURL(), maxRetries: 0 });
  return { create: (params, options) => sdk.messages.create(params, options) };
}
/** Why the AI can't be used for this question, or null when it can. A question is only counted when the AI would really be asked. */
async function whyOff(key: string, store: CounterStore | null, headers: Headers): Promise<Code | null> {
  if (!key || switchedOff()) return "no_key";
  const address = addressOf(headers);
  if (!store || !address) return "store";
  return countVisit(store, address);
}

export async function POST(req: Request): Promise<Response> {
  const read = await readRequest(req);
  if (!read.ok) return json({ error: read.error }, read.status);
  try {
    const key = (process.env.ANTHROPIC_API_KEY ?? "").trim();
    const store = await storeFor().catch(() => null);
    return json(await answer(read.value, {
      client: key ? clientFor(key) : null, model: modelFrom(process.env.HELPER_MODEL), off: () => whyOff(key, store, req.headers), log,
      gate: { reserve: (m, at, held) => (store ? reserve(store, m, at, held) : Promise.resolve("store" as const)), settle: async (h, u, at) => { if (store) await settle(store, h, u, at); } },
    }));
  } catch {
    log(["broke"]);
    return json({ error: "Something went wrong on my side. Try again, or use the box on the home page." }, 500);
  }
}
