import { formatAsOf, missingFor, missingWords } from "@/lib/copy";
import { chipWords } from "@/lib/dates";
import { NOT_LISTED_TITLE } from "@/lib/nursery-questions";
import type { DataBundle, Verdict } from "@/lib/schema";

/** The result page goes on to the questions to ask a nursery. The small card doesn't have them, so it doesn't mention them. */
const NOT_LISTED = `${NOT_LISTED_TITLE}. Lists miss some plants that spread.`;

/** What the shop card says once the plant is confirmed. The words come from the same helpers as the result page. */
export interface HomeAnswer {
  says: string;
  /** On a law list: the card turns red. */
  law: boolean;
  /** The state's own words, only for a plant it bans from sale. */
  quote?: string;
  source?: string;
  /** What a shopper should also know, for any answer that isn't a plain law listing. */
  notes: string[];
}

export function answerOf(v: Verdict, b: Pick<DataBundle, "as_of" | "missing_lists">): HomeAnswer {
  const law = v.rung === "BAN" || v.rung === "LAW";
  const missing = v.rung === "NL" || v.rung === "ADV" ? missingFor(b, v.state).map((m) => missingWords(v.state, m)) : [];
  return {
    says: chipWords(v), law,
    ...(v.rung === "BAN" && v.top?.sale_quote && { quote: v.top.sale_quote }),
    ...(v.top && { source: `${v.top.list_name} · read ${formatAsOf(v.top.read_on ?? b.as_of)}` }),
    notes: [...(law ? [] : [v.reason]), ...(v.rung === "NL" ? [NOT_LISTED] : []), ...(v.cultivar_note ? [v.cultivar_note] : []), ...missing],
  };
}
