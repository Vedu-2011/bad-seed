/** The verdict for a title whose plant the AI read. The law lists decide it, exactly as they would if you had typed the plant's name. */
import { indexFor, type NameIndex } from "../match";
import type { DataBundle, Verdict } from "../schema";
import { verdictFor } from "../verdict";
import { oneLine } from "./ask";
import { withVariety } from "./lines";

export interface AiPlant { symbol: string; name: string }

export function verdictForAi(title: string, plant: AiPlant, state: string, bundle: DataBundle, index: NameIndex): Verdict {
  const named = verdictFor(withVariety(plant.name, oneLine(title), index.bySymbol.get(plant.symbol), index), state, bundle, index);
  return { ...(named.usda_symbol === plant.symbol ? named : verdictFor(plant.name, state, bundle, index)), input_text: title };
}

/** The extension carries fewer plants than the site. A plant it doesn't have is on no list, so its name is all it needs. */
export function dataWith(plant: AiPlant, bundle: DataBundle): { bundle: DataBundle; index: NameIndex } {
  if (indexFor(bundle).bySymbol.has(plant.symbol)) return { bundle, index: indexFor(bundle) };
  const more: DataBundle = { ...bundle, name_only: [...(bundle.name_only ?? []), [plant.symbol, plant.name, [], []]] };
  return { bundle: more, index: indexFor(more) };
}
