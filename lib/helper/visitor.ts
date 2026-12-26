/** Who is asking, without keeping who they are: a scrambled form of the address the host saw, with a new random salt every day. */
import { createHash } from "node:crypto";

/** The address the host itself sets. A header the visitor can write (x-forwarded-for) is never read. */
export function addressOf(headers: Headers, env: Record<string, string | undefined> = process.env): string | null {
  if (env.NETLIFY || env.NETLIFY_BLOBS_CONTEXT) return headers.get("x-nf-client-connection-ip");
  if (env.VERCEL) return headers.get("x-real-ip");
  return "local";
}
/** One home on IPv6 holds a whole /64 of addresses, so only its first half counts. */
export function networkOf(address: string): string {
  if (!address.includes(":") || /^::ffff:\d+\./i.test(address)) return address;
  const [head, tail] = address.toLowerCase().split("::");
  const front = head ? head.split(":") : [];
  const back = tail ? tail.split(":") : [];
  const full = address.includes("::") ? [...front, ...Array(Math.max(0, 8 - front.length - back.length)).fill("0"), ...back] : front;
  return full.slice(0, 4).map((p) => p.replace(/^0+(?=.)/, "")).join(":");
}
export const visitorId = (address: string, salt: string): string => createHash("sha256").update(`${salt}|${networkOf(address)}`).digest("hex").slice(0, 32);
