import fs from "node:fs";
import path from "node:path";
import { DataBundle } from "./schema";
import { isSeedOnly } from "./copy";
import { buildIndex, type NameIndex, type NameOnly } from "./match";
import { offeredStates, STATE_NAMES } from "./states";

export type SwapsByState = Record<string, Record<string, string[]>>;

const isSample = () => process.env.CK_DATA === "sample";
const dir = (want: "live" | "sample") => path.join(process.cwd(), "public-data", want);
const readJson = (file: string) => JSON.parse(fs.readFileSync(file, "utf8"));

let cached: { bundle: DataBundle; index: NameIndex; swaps: SwapsByState; states: string[]; listed: ReadonlySet<string> } | null = null;

/** Live (real lists) by default; CK_DATA=sample forces the SAMPLE bundle. Server only. */
function load() {
  if (cached) return cached;
  const liveFile = path.join(dir("live"), "bundle.json");
  const useLive = !isSample() && fs.existsSync(liveFile);
  const bundle = DataBundle.parse(readJson(useLive ? liveFile : path.join(dir("sample"), "bundle.json")));
  const otherFile = path.join(dir("live"), "names_other.json");
  const extra: NameOnly[] = useLive && fs.existsSync(otherFile) ? readJson(otherFile) : [];
  const swapsFile = path.join(dir("live"), "swaps_by_state.json");
  const swaps: SwapsByState = useLive && fs.existsSync(swapsFile) ? readJson(swapsFile) : {};
  cached = { bundle, index: buildIndex(bundle.taxa, extra), swaps, states: offeredStates(bundle.entries, (e) => !isSeedOnly(e)), listed: new Set(bundle.entries.map((e) => e.usda_symbol)) };
  return cached;
}

export const loadBundle = (): DataBundle => load().bundle;
export const loadIndex = (): NameIndex => load().index;
/** USDA symbols of every plant with a row in any state. */
export const loadListed = (): ReadonlySet<string> => load().listed;
export const loadSwaps = (): SwapsByState => load().swaps;
/** States whose own rows can change a verdict (seed-law-only states are federal-only). */
export const loadStates = (): string[] => load().states;

/** Code → name for the states the picker offers (states with loaded rows). */
export const STATES: Record<string, string> = Object.fromEntries(loadStates().map((s) => [s, STATE_NAMES[s]]));
