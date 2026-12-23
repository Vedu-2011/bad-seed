/** The id a link's #part points to. A broken one like "#%" is used as it is, because decoding it would throw and stop the page's motion. */
export function hashId(hash: string): string {
  const raw = hash.replace(/^#/, "");
  try { return decodeURIComponent(raw); } catch { return raw; }
}
