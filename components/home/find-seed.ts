import type { ListedPlant, NamedPlant } from "@/lib/stats";

/** Small letters, and one space where a name has spaces, hyphens or marks. */
export const tidy = (t: string): string => t.normalize("NFD").replace(/[\u0300-\u036f'’]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
/** "pampas grass", "pampas-grass" and "pampasgrass" are one name. Shorter words would turn up across the gap between two words. */
const JOINED_FROM = 6;
const joined = (t: string): string => t.replace(/ /g, "");
const NONE = 3;

/** Each plant's names, made ready to compare once and not on every key. */
interface Ready { shown: string; plain: string; joined: string }
const cache = new WeakMap<NamedPlant, { main: Ready[]; also: Ready[] }>();
const ready = (shown: string): Ready => { const plain = tidy(shown); return { shown, plain, joined: joined(plain) }; };
function namesOf(p: NamedPlant) {
  const hit = cache.get(p) ?? { main: [p.common, p.name].map(ready), also: p.also.map(ready) };
  cache.set(p, hit);
  return hit;
}

/** 0 the name itself, 1 in a name the tray shows, 2 in another name for the plant, 3 not there. `also` is the other name that fits. */
function fit(p: NamedPlant, want: string): { rank: number; also?: string } {
  const { main, also } = namesOf(p), one = joined(want);
  const has = (n: Ready) => n.plain.includes(want) || (one.length >= JOINED_FROM && n.joined.includes(one));
  const is = (n: Ready) => n.joined === one;
  if (main.some(is)) return { rank: 0 };
  const same = also.find(is);
  if (same) return { rank: 0, also: same.shown };
  if (main.some(has)) return { rank: 1 };
  const other = also.find(has);
  return other ? { rank: 2, also: other.shown } : { rank: NONE };
}

export interface SeedSearch { fits: boolean[]; total: number; best: number | null; also?: string; watched?: NamedPlant }

/** Every plant whose name, or another name for it, has the typed words. A plant that is only on the watch list has no seed, so it is named on its own. */
export function findSeed(plants: ListedPlant[], watched: NamedPlant[], typed: string, inKind: (p: ListedPlant) => boolean): SeedSearch {
  const want = tidy(typed);
  if (!want) return { fits: plants.map(inKind), total: 0, best: null };
  const found = plants.map((p) => fit(p, want));
  const mine = found.map((f, i) => f.rank < NONE && inKind(plants[i]));
  // Nothing of the picked kind: show the match on the other kind of list, never "not found".
  const use = mine.includes(true) ? mine : found.map((f) => f.rank < NONE);
  let best: number | null = null;
  use.forEach((yes, i) => { if (yes && (best === null || found[i].rank < found[best].rank)) best = i; });
  const watch = watched.map((p) => ({ p, rank: fit(p, want).rank })).sort((a, z) => a.rank - z.rank)[0];
  if (watch && watch.rank < (best === null ? NONE : found[best].rank)) return { fits: use, total: use.filter(Boolean).length, best: null, watched: watch.p };
  return { fits: use, total: use.filter(Boolean).length, best, ...(best !== null && found[best].also && { also: found[best].also }) };
}
