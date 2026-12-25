/** Everything /api/read-title does after Next.js hands it a request. Kept apart from the route so tests can use a pretend AI and store. */
import { allOff, readTitles, type Answer, type Off, type Tools } from "./read";
import { readRequest } from "./request";
import { addressOf } from "./visitor";

export interface Setup {
  on: boolean;
  env: Record<string, string | undefined>;
  tools: () => Omit<Tools, "address"> | null;
  /** Reason codes only. No title, answer or address goes in a log. */
  log: (code: string) => void;
}
const json = (body: Answer | { error: string }, status = 200): Response =>
  Response.json(body, { status, headers: { "cache-control": "no-store", "x-content-type-options": "nosniff" } });

export async function answerRequest(req: Request, setup: Setup): Promise<Response> {
  const read = await readRequest(req);
  if (!read.ok) return json({ error: read.error }, read.status);
  const off = (why: Off): Response => { setup.log(why); return json(allOff(read.titles.length, why)); };
  if (!setup.on) return off("off");
  try {
    const tools = setup.tools(), address = addressOf(req.headers, setup.env);
    if (!tools) return off("off");
    if (!address) return off("store");
    const answer = await readTitles(read.titles, { ...tools, address });
    setup.log(answer.off ?? "ok");
    return json(answer);
  } catch {
    setup.log("broke");
    return json({ error: "Something went wrong on my side." }, 500);
  }
}
