/** The address the host itself saw. A header a visitor can write, like x-forwarded-for, is never read. */
export function addressOf(headers: Headers, env: Record<string, string | undefined>): string | null {
  if (env.NETLIFY || env.NETLIFY_BLOBS_CONTEXT) return headers.get("x-nf-client-connection-ip");
  if (env.VERCEL) return headers.get("x-real-ip");
  return "local";
}

/** One home on IPv6 holds a whole /64 of addresses, so only its first half counts. */
export function networkOf(address: string): string {
  const plain = address.trim().toLowerCase();
  const v4 = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(plain);
  if (v4) return v4[1];
  if (!plain.includes(":")) return plain;
  const [head, tail] = plain.split("::");
  const front = head ? head.split(":") : [], back = tail ? tail.split(":") : [];
  const full = plain.includes("::") ? [...front, ...Array(Math.max(0, 8 - front.length - back.length)).fill("0"), ...back] : front;
  return full.slice(0, 4).map((p) => p.replace(/^0+(?=.)/, "")).join(":");
}
