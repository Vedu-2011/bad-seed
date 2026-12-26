/** A stand-in for Upstash: the same web requests, and one command at a time like real Redis. */
import http from "node:http";
import type { AddressInfo } from "node:net";
import { REDIS_SAVE } from "@/lib/helper/store";

export async function fakeUpstash(token = "test") {
  const data = new Map<string, string>(), asked: string[][] = [];
  let broken: null | { status: number; body: string } = null;
  const run = ([name, ...a]: string[]): unknown => {
    if (name === "GET") return data.get(a[0]) ?? null;
    if (name === "SET" && a[2] === "NX") return data.has(a[0]) ? null : (data.set(a[0], a[1]), "OK");
    if (name === "DEL") return data.delete(a[0]) ? 1 : 0;
    // Two pages, so a list that stops after the first one is caught.
    if (name === "SCAN") {
      const like = new RegExp(`^${a[2].replace(/\\([*?[\]\\])|\*|[.+^${}()|]/g, (m, c) => (c ? `\\${c}` : m === "*" ? ".*" : `\\${m}`))}$`);
      const all = [...data.keys()].sort(), half = Math.ceil(all.length / 2), first = a[0] === "0";
      return [first && all.length > 1 ? "7" : "0", (first ? all.slice(0, all.length > 1 ? half : 1) : all.slice(half)).filter((k) => like.test(k))];
    }
    if (name === "EVAL" && a[0] === REDIS_SAVE) {
      const [, , key, tag, value] = a, now = data.get(key);
      if (tag === "" ? now !== undefined : now?.slice(0, 36) !== tag) return 0;
      data.set(key, value);
      return 1;
    }
    throw new Error("unknown command");
  };
  const server = http.createServer((req, res) => {
    let body = "";
    req.on("data", (d) => (body += d)).on("end", () => {
      const send = (status: number, out: unknown) => { res.writeHead(status, { "content-type": "application/json" }); res.end(typeof out === "string" ? out : JSON.stringify(out)); };
      if (broken) return send(broken.status, broken.body);
      if (req.headers.authorization !== `Bearer ${token}`) return send(401, { error: "WRONGPASS" });
      const command = (JSON.parse(body) as unknown[]).map(String);
      asked.push(command);
      try { send(200, { result: run(command) }); } catch (e) { send(400, { error: (e as Error).message }); }
    });
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  return { url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, data, asked, breakWith: (b: typeof broken) => { broken = b; }, stop: () => new Promise<void>((ok) => { server.closeAllConnections(); server.close(() => ok()); }) };
}
