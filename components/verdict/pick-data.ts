"use client";
import { expandBundle } from "@/lib/ext-bundle";
import { indexFor, type NameIndex } from "@/lib/match";
import type { DataBundle } from "@/lib/schema";
import { answerPick, answerTyped, countWords, suggestPlants, type PickAnswer, type PickOption, type PickReply } from "@/lib/pick";
import { PickedAnswer } from "./PickedAnswer";

export const NAMES_FILE = "/plant-names";

export interface PickTools {
  suggest: (typed: string) => { options: PickOption[]; say: string };
  typed: (typed: string, state: string) => PickReply;
  pick: (option: PickOption, state: string) => PickAnswer;
  bundle: DataBundle;
  Answer: typeof PickedAnswer;
}

function toolsFor(bundle: DataBundle, index: NameIndex): PickTools {
  return {
    suggest: (typed) => { const found = suggestPlants(typed, index); return { options: found.options, say: countWords(found) }; },
    typed: (typed, state) => answerTyped(typed, state, bundle, index),
    pick: (option, state) => answerPick(option, state, bundle, index),
    bundle,
    Answer: PickedAnswer,
  };
}

/** The names file never gets the typed text: it is one fixed address, the same for everyone. */
export async function fetchTools(): Promise<PickTools> {
  const res = await fetch(NAMES_FILE);
  if (!res.ok) throw new Error(`Bad Seed: the names file answered ${res.status}.`);
  const { bundle } = expandBundle(await res.json());
  return toolsFor(bundle, indexFor(bundle));
}
