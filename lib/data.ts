import fs from "node:fs";
import path from "node:path";
import stateLists from "../data/state-lists.json";
import { DataBundle } from "./schema";
import { isSeedOnly } from "./copy";
import { buildIndex, type NameIndex, type NameOnly } from "./match";
import { offeredStates, STATE_NAMES } from "./states";

export type SwapsByState = Record<string, Record<string, string[]>>;

const isSample = () => process.env.CK_DATA === "sample";
const dir = (want: "live" | "sample") => path.join(process.cwd(), "public-data", want);
const readJson = (file: string) => JSON.parse(fs.readFileSync(file, "utf8"));

let cached: { bundle: DataBundle; index: NameIndex; swaps: SwapsByState } | null = null;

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
  cached = { bundle, index: buildIndex(bundle.taxa, extra), swaps };
  return cached;
}

/** The newest day I read a list: the first data build, or a list added after it. For "Lists checked" (never typed by hand). */
export function newestRead(asOf: string, lists: { read_on: string }[] = stateLists.lists): string {
  return [asOf, ...lists.map((l) => l.read_on)].sort().at(-1)!;
}

export const loadBundle = (): DataBundle => load().bundle;
export const loadIndex = (): NameIndex => load().index;
export const loadSwaps = (): SwapsByState => load().swaps;
/** States whose own rows can change a verdict (seed-law-only states are federal-only). */
export const loadStates = (): string[] => offeredStates(load().bundle.entries, (e) => !isSeedOnly(e));

/** Code → name for the states the picker offers (states with loaded rows). */
export const STATES: Record<string, string> = Object.fromEntries(loadStates().map((s) => [s, STATE_NAMES[s]]));
