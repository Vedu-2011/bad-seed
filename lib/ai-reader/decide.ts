/** Code checks everything the AI said. A name counts only if the USDA list has it, it means one plant, and the words the AI read it from are in the title and hold a name of that plant. */
import { z } from "zod";
import type { NameIndex } from "../match";
import type { Taxon } from "../schema";
import { MAX_NAMES, tidyTitle, tooLong, unmarked } from "./ask";
import { holdsNameOf, namesListedOther, usdaPlant, type Listed } from "./name-words";
import { againstAnswer, titleAgainst, type Against } from "./title-says";

const Reply = z.strictObject({
  sells: z.enum(["one_plant", "several_plants", "not_a_plant", "unclear"]),
  names: z.array(z.strictObject({ scientific_name: z.string().max(120), words: z.string().max(300) })).max(MAX_NAMES),
  sure: z.boolean(),
});

export type Why = "read" | "bad_reply" | "title_too_long" | "not_one_plant" | "not_sure" | "words_not_in_title" | "not_in_usda_list" | "more_than_one_plant" | "words_not_its_name" | "names_a_listed_plant" | Against;
/** `guess`: the AI's plant when only words nobody can explain speak against it. The shopper sees it as a guess, and it is never an answer. */
export interface Decision { taxon: Taxon | null; why: Why; guess?: Taxon }

const letters = (s: string): string => ` ${s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;

/** The quoted words as they stand in the title, with the title's own commas and dashes between them, so the AI can't join two parts of it into one name. */
function asInTitle(words: string, title: string): string[] {
  const plain = title.normalize("NFKD").replace(/[\u0300-\u036f]/g, ""), at = [...plain.matchAll(/[\p{L}\p{N}]+/gu)], want = letters(words).trim().split(" ");
  return at.flatMap((first, i) => {
    const last = at[i + want.length - 1];
    return last && want.every((w, j) => at[i + j][0].toLowerCase() === w) ? [plain.slice(first.index, last.index + last[0].length)] : [];
  });
}

export function decide(raw: unknown, title: string, index: NameIndex, listed: Listed): Decision {
  const no = (why: Why): Decision => ({ taxon: null, why });
  const parsed = Reply.safeParse(raw);
  if (!parsed.success) return no("bad_reply");
  if (tooLong(title)) return no("title_too_long"); // the site and the extension don't ask about these
  const { sells, names, sure } = parsed.data;
  if (sells !== "one_plant") return no("not_one_plant");
  if (!sure || !names.length) return no("not_sure");
  const shown = letters(tidyTitle(title)), line = unmarked(title);
  if (names.some((n) => !letters(n.words).trim() || !shown.includes(letters(n.words)))) return no("words_not_in_title");
  const plants = names.map((n) => usdaPlant(n.scientific_name, index));
  if (plants.some((p) => !p)) return no("not_in_usda_list");
  if (new Set(plants.map((p) => p!.usda_symbol)).size > 1) return no("more_than_one_plant");
  if (!names.some((n) => asInTitle(n.words, tidyTitle(title)).some((w) => holdsNameOf(unmarked(w), plants[0]!, index)))) return no("words_not_its_name");
  if (namesListedOther(line, plants[0]!, index, listed)) return no("names_a_listed_plant");
  const against = againstAnswer(line, plants[0]!, index, listed);
  // Only a plant some list names is worth a guess. A guess that some plant is on no list could only talk a shopper out of a warning.
  if (against) return !listed.has(plants[0]!.usda_symbol) || titleAgainst(line, plants[0]!, index, listed, true) ? no(against) : { ...no(against), guess: plants[0]! };
  return { taxon: plants[0], why: "read" };
}
