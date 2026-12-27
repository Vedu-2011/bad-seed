/** Code checks everything the AI said. A name counts only if the USDA list has it, it means one plant, the words the AI read it from are in the title, and nothing printed there speaks against it. */
import { z } from "zod";
import type { NameIndex } from "../match";
import type { Taxon } from "../schema";
import { MAX_NAMES, tidyTitle, tooLong, unmarked } from "./ask";
import { namesListedOther, usdaPlant, type Listed } from "./name-words";
import { titleAgainst, type Against } from "./title-says";

const Reply = z.strictObject({
  sells: z.enum(["one_plant", "several_plants", "not_a_plant", "unclear"]),
  names: z.array(z.strictObject({ scientific_name: z.string().max(120), words: z.string().max(300) })).max(MAX_NAMES),
  sure: z.boolean(),
});

export type Why = "read" | "bad_reply" | "title_too_long" | "not_one_plant" | "not_sure" | "words_not_in_title" | "not_in_usda_list" | "more_than_one_plant" | "names_a_listed_plant" | Against;
export interface Decision { taxon: Taxon | null; why: Why }

const letters = (s: string): string => ` ${s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;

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
  // A listed plant's name in the title keeps its warning, whatever the AI made of it.
  if (namesListedOther(line, plants[0]!, index, listed)) return no("names_a_listed_plant");
  const against = titleAgainst(line, plants[0]!, index, listed);
  if (against) return no(against);
  return { taxon: plants[0], why: "read" };
}
