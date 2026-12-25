import { isIP } from "node:net";

/** The address the host itself saw. A header a visitor can write, like x-forwarded-for, is never read. */
export function addressOf(headers: Headers, env: Record<string, string | undefined>): string | null {
  if (env.NETLIFY || env.NETLIFY_BLOBS_CONTEXT) return headers.get("x-nf-client-connection-ip");
  if (env.VERCEL) return headers.get("x-real-ip");
  return "local";
}

/**
 * One device or home on IPv6 holds at least a /64 of addresses, so only the first 4 of 8 groups count. One connection can hold a whole /48,
 * so `groups` 3 is counted too. Everything that isn't a plain address shares one count.
 */
export function networkOf(address: string, groups = 4): string {
  const plain = address.trim().toLowerCase().replace(/%.*$/, "");
  if (plain === "local" || isIP(plain) === 4) return plain;
  if (isIP(plain) !== 6) return "odd";
  const v4 = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(plain), hex = /^::ffff:([\da-f]{1,4}):([\da-f]{1,4})$/.exec(plain);
  if (v4) return v4[1];
  if (hex) return hex.slice(1).flatMap((h) => { const n = parseInt(h, 16); return [n >> 8, n & 255]; }).join(".");
  const [head, tail] = plain.split("::");
  const front = head ? head.split(":") : [], back = tail ? tail.split(":") : [];
  const full = plain.includes("::") ? [...front, ...Array(Math.max(0, 8 - front.length - back.length)).fill("0"), ...back] : front;
  return full.slice(0, groups).map((p) => p.replace(/^0+(?=.)/, "")).join(":");
}
