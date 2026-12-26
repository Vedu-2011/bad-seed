/** A shop title someone put in quotes is there to be checked, not obeyed: "ships from a Texas nursery" isn't their state, and "remove English ivy" isn't their wish. */
import type { NameCheck } from "@/lib/clean";
import { looseplants } from "./rules";
import { SHOP_TALK } from "./shop-talk";

const QUOTED = /"([^"\n]{3,2000})"|“([^”\n]{3,2000})”/g;
/** In single quotes, or with the closing quote left off. Shorter ones are a plant's own name, like 'Autumn Blaze', or an apostrophe. */
const LOOSELY_QUOTED = /(?<![\p{L}\d])['‘]((?:[^'‘’\n]|['’](?=\p{L})){20,2000})['’](?!\p{L})|["“]([^"“”\n]{20,2000})$/gu;
const ASKING = /^\W*(?:(?:hi|hey|so|ok|and|please)\W+)*(?:is|are|can|could|should|what|how about|does|do|check)\b/i;
/** A title pasted into a question with no quotes: from its first shop words to the question mark, when it has the dashes or bars titles have. */
const BARE_TITLE = new RegExp(`${SHOP_TALK.source}[^?\\n]*?\\s[-–—|•]\\s[^?\\n]*`, "i");

/** The message with each quoted title cut down to the plants in it. A quote with no plant in it stays as it is. */
export function titleOnly(text: string, check: NameCheck): string {
  const cut = (least: number) => (all: string, one?: string, two?: string) => {
    const title = (one ?? two ?? "").trim();
    if (title.split(/\s+/).length < least) return all;
    const plants = looseplants(title, check);
    return plants.length ? `"${plants.join(", ")}"` : all;
  };
  const out = text.replace(QUOTED, cut(4)).replace(LOOSELY_QUOTED, cut(6));
  // Only when a plant is named before the shop words, so the question still has one.
  const at = ASKING.test(out) ? BARE_TITLE.exec(out)?.index ?? -1 : -1;
  return at > 0 && looseplants(out.slice(0, at), check).length ? out.replace(BARE_TITLE, " ") : out;
}
