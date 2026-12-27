import { randomBytes } from "node:crypto";
import Anthropic from "@anthropic-ai/sdk";
import { answerPreflight, answerRequest } from "@/lib/ai-reader/answer";
import { serverSecret } from "@/lib/ai-reader/secret";
import type { Ask } from "@/lib/ai-reader/call";
import { storeFor, switchedOff } from "@/lib/ai-reader/store";
import { aiOn, localTest } from "@/lib/ai-reader/surfaces";
import { loadIndex } from "@/lib/data";
import { loadListed } from "@/lib/ai-reader/listed";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const ANTHROPIC = "https://api.anthropic.com";
function askWith(apiKey: string): Ask {
  // Only a local test may point at a pretend AI. The SDK's own log lines could hold a title, so they are off. A redirect would carry the title somewhere else.
  const sdk = new Anthropic({ apiKey, maxRetries: 0, logLevel: "off", fetchOptions: { redirect: "error" }, ...(localTest(process.env) ? {} : { baseURL: ANTHROPIC }) });
  return (params, options) => sdk.messages.create(params, options);
}

export const OPTIONS = (req: Request): Response => answerPreflight(req);

export function POST(req: Request): Promise<Response> {
  return answerRequest(req, {
    on: (aiOn("paste") || aiOn("extension")) && !switchedOff(process.env),
    env: process.env,
    log: (code) => { process.stdout.write(`read-title ${code}\n`); },
    tools: () => {
      const key = serverSecret(process.env), store = storeFor(process.env);
      return key && store ? { ask: askWith(key), store, index: loadIndex(), listed: loadListed(), now: Date.now, wait: (ms) => new Promise((done) => setTimeout(done, ms)), newSalt: () => randomBytes(32).toString("hex"), secret: key } : null;
    },
  });
}
