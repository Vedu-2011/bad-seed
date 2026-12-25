/** When the "Type the plant's name" box shows, and its words. Kept apart from lib/pick.ts so a page can show the box before it loads the names. */
import type { Verdict } from "./schema";

/** Only when a name would help: no plant was found, and the line isn't several plants with links of their own. */
export const needsName = (v: Pick<Verdict, "rung" | "no_name" | "split">): boolean => v.rung === "CT" && !!v.no_name && !v.split?.length;

/** Longer than any plant name a reader would type (the longest Latin name in the data is under this). */
export const MAX_NAME = 100;

export const PICK_LABEL = "Type the plant's name";
export const PICK_BUTTON = "Check this name";
export const PICK_NOTE = "This answer is for the plant you picked, not for what the shop is selling.";
export const NOTHING_TYPED = "Type a plant's name first.";
export const ONE_AT_A_TIME = "That looks like more than one plant. Type one plant's name.";
export const NOT_IN_DATA = "I don't have a plant by that name, so I still can't tell. Check the spelling, or try its scientific name.";
export const SPELLING = "I don't have that spelling. Pick one only if it's the plant you mean.";
