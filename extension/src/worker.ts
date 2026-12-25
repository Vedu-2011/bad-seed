/**
 * Only in the build that has the AI reader. When you press "Let AI read the title", the card hands the title to this worker, and the worker
 * sends it to my server. A shop's own page rules could block that request, so the card can't send it itself.
 */
import { askServer } from "../../lib/ai-reader/client";
import { MAX_TITLE_CHARS } from "../../lib/ai-reader/ask";
import { ASK_FOR_READ } from "./ai-message";

declare const __BS_AI_URL__: string;
const chromeApi = (globalThis as any).chrome;

chromeApi.runtime.onMessage.addListener((message: { type?: unknown; title?: unknown } | null, sender: { id?: string }, reply: (answer: unknown) => void) => {
  if (sender.id !== chromeApi.runtime.id || message?.type !== ASK_FOR_READ || typeof message.title !== "string") return false;
  askServer(__BS_AI_URL__, [message.title.slice(0, MAX_TITLE_CHARS)]).then(reply);
  return true; // the answer comes later
});
