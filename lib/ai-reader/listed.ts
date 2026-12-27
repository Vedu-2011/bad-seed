import { loadBundle } from "../data";

let cached: ReadonlySet<string> | null = null;

/** USDA symbols of every plant with a row in any state. Server only. */
export const loadListed = (): ReadonlySet<string> => (cached ??= new Set(loadBundle().entries.map((e) => e.usda_symbol)));
