/** Short notes a person can edit and send themselves. Every claim in one comes from a checked row. Nothing here sends anything. */
import type { Verdict } from "@/lib/schema";
import { dateWords, entryWords, isSeedOnly, quoteLead } from "@/lib/copy";
import { rowQuoteUrl, type SwapPick } from "@/lib/actions";
import { stateName } from "@/lib/states";
import { cap, chipOf, isFlagged } from "./facts";

export const NOTE_KINDS = ["nursery", "neighbor", "group", "sentence"] as const;
export type NoteKind = (typeof NOTE_KINDS)[number];
export interface Note { subject: string; body: string }

const plantName = (v: Verdict): string => (v.common_name && v.common_name.toLowerCase() !== v.name.toLowerCase() ? `${v.common_name} (${v.name})` : v.name);
const list = (names: string[]): string => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

/** Only plants a list names can go in a note, so it never accuses anyone over a plant I couldn't find. */
export const canBeInNote = (v: Verdict): boolean => isFlagged(v) && !!v.top && !isSeedOnly(v.top);

function factLines(v: Verdict): string[] {
  const top = v.top!;
  return [
    `${cap(plantName(v))}: ${entryWords(top)}.`,
    ...(top.sale_quote ? [`${quoteLead(top)}: “${top.sale_quote}” ${rowQuoteUrl(top)}`] : []),
    `Source: ${top.list_name}, ${dateWords(top)}. ${top.source_url}`,
  ];
}

export function writeNote(kind: NoteKind, plants: Verdict[], swapsOf: (v: Verdict) => SwapPick[], short = false): Note | null {
  const ok = plants.filter(canBeInNote);
  if (ok.length === 0) return null;
  const names = list(ok.map(plantName));
  const swaps = [...new Map(ok.flatMap((v) => swapsOf(v).slice(0, 2)).map((s) => [s.symbol, s])).values()].slice(0, 3);
  const swapWords = list(swaps.map((s) => s.common));
  const st = stateName(ok[0].state);
  const them = ok.length === 1 ? "it" : "them";
  const facts = ok.flatMap((v) => ["", ...factLines(v)]);
  if (kind === "sentence") {
    const facts = ok.map((v) => { const w = chipOf(v).words.replace(/ \([^)]*\)/, ""); return `${v.common_name || v.name} is ${w.charAt(0).toLowerCase()}${w.slice(1)}`; });
    return { subject: `About ${names}`, body: `${cap(list(facts))}, so we're picking a different plant.` };
  }
  const subject = kind === "group" ? `About ${names}` : kind === "nursery" ? `A question about ${names}` : `About ${names} in your yard`;
  if (short) {
    const why = ok.map((v) => `${cap(plantName(v))}: ${entryWords(v.top!)} (${v.top!.list_name}, ${v.top!.source_url}).`);
    const ask = kind === "group" ? "Would you think about choosing something else the next time you plant?" : kind === "nursery" ? `Would you think about not selling ${them}? Please check me on this.` : "No pressure. I thought you might want to know.";
    return { subject, body: ["Hello,", "", ...why, "", ask, "", "(your name)"].join("\n") };
  }
  const body = kind === "nursery"
    ? ["Hello,", "", `I saw ${names} for sale at your shop and looked ${them} up for ${st}. Here is what I found:`, ...facts, "",
      `Would you think about not selling ${them}?${swaps.length ? ` ${cap(swapWords)} ${swaps.length === 1 ? "is" : "are"} native to ${st} and could take the spot.` : ""}`, "",
      "I may have the plant or the rule wrong, so please check the source. Thank you for reading this.", "", "(your name)"]
    : kind === "group" ? ["Hello,", "", `I looked up ${names} for ${st}. Here is what I found:`, ...facts, "",
      `Would you think about choosing something else the next time you plant?${swaps.length ? ` ${cap(swapWords)} ${swaps.length === 1 ? "is" : "are"} native to ${st}.` : ""}`, "",
      "I may have the plant or the rule wrong, so please check the source. Thank you for reading this.", "", "(your name)"]
    : ["Hi neighbor,", "", `I was checking plants for my own yard and noticed ${names} in yours. Here is what I found for ${st}:`, ...facts, "",
      `No pressure at all. I thought you might want to know.${swaps.length ? ` If you ever swap ${them}, ${swapWords} ${swaps.length === 1 ? "is" : "are"} native here.` : ""}`, "", "(your name)"];
  return { subject, body: body.join("\n") };
}
