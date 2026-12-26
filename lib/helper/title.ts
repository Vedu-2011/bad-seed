/** A shop title someone put in quotes is there to be checked, not obeyed: "ships from a Texas nursery" isn't their state, and "remove English ivy" isn't their wish. */
import type { NameCheck } from "@/lib/clean";
import { looseplants } from "./rules";

const QUOTED = /"([^"\n]{3,2000})"|“([^”\n]{3,2000})”/g;

/** The message with each quoted title cut down to the plants in it. A quote with no plant in it stays as it is. */
export function titleOnly(text: string, check: NameCheck): string {
  return text.replace(QUOTED, (all, straight?: string, curly?: string) => {
    const title = (straight ?? curly ?? "").trim();
    if (title.split(/\s+/).length < 4) return all;
    const plants = looseplants(title, check);
    return plants.length ? `"${plants.join(", ")}"` : all;
  });
}
