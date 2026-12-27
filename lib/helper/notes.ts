/** Short notes a person can edit and send themselves. Every claim in one comes from a checked row. Nothing here sends anything. */
import type { Verdict } from "@/lib/schema";
import { dateWords, entryWords, isSeedOnly, quoteLead, shownLimits } from "@/lib/copy";
import { rowQuoteUrl, type SwapPick } from "@/lib/actions";
import { stateName } from "@/lib/states";
import { cap, chipOf, isFlagged, oneKindOnly } from "./facts";

export const NOTE_KINDS = ["nursery", "neighbor", "group", "sentence"] as const;
export type NoteKind = (typeof NOTE_KINDS)[number];
export interface Note { subject: string; body: string }

const plantName = (v: Verdict): string => (v.common_name && v.common_name.toLowerCase() !== v.name.toLowerCase() ? `${v.common_name} (${v.name})` : v.name);
const list = (names: string[]): string => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

/** Only plants a list names can go in a note, so it never accuses anyone over a plant I couldn't find. */
export const canBeInNote = (v: Verdict): boolean => isFlagged(v) && !!v.top && !isSeedOnly(v.top) && !oneKindOnly(v);

/** What the list leaves out or adds to its own row: varieties it skips, the day it ends, the part of the state it covers. A letter that leaves these out says too much. */
const limitLines = (v: Verdict): string[] => shownLimits(v.top!).map((l) => `Note: ${l}`);

function factLines(v: Verdict): string[] {
  const top = v.top!;
  return [
    `${cap(plantName(v))}: ${entryWords(top)}.`,
    ...(top.sale_quote ? [`${quoteLead(top)}: “${top.sale_quote}” ${rowQuoteUrl(top)}`] : []),
    ...limitLines(v),
    `Source: ${top.list_name}, ${dateWords(top)}. ${top.source_url}`,
  ];
}

/** A letter to the state's office about a plant growing somewhere. `where` is the person's own words, or "".
 *  No report says "I saw it": someone else may have, and I only have the writer's word. */
export function writeSighting(v: Verdict, where: string, short = false): Note {
  const top = v.top!, about = `This is about ${plantName(v)} that may be growing in ${stateName(v.state)}.`;
  const subject = `Possible ${v.common_name || v.name} (${v.name}) growing in ${stateName(v.state)}`;
  if (short) return { subject, body: ["Hello,", "", about, `Details: ${where || "(describe it)"}`, "Where: (street, park or map pin)", "", `${entryWords(top)}. Source: ${top.source_url}`, ...limitLines(v), "", "I may have the plant wrong, and you would know better than me. Thank you for checking.", "", "(your name)"].join("\n") };
  return {
    subject,
    body: ["Hello,", "", `${about} I wanted you to know about it.`, "",
      `Details: ${where || "(describe it)"}`, "Where: (street, park or map pin)", "When: (date)", "Photos: (attach them if you have any)", "",
      ...factLines(v), "", "I may have the plant wrong, and you would know better than me. Thank you for checking.", "", "(your name)"].join("\n"),
  };
}

/** The sale report in a few lines, for someone who asked for it shorter. */
export function shortReport(v: Verdict, where: string): string {
  const top = v.top!;
  return ["Hello,", "", `This is about ${plantName(v)} that may be for sale.`, `Listing: ${where || "(the shop's name and town)"}`, "Page: (paste the link here)", "", `${entryWords(top)}. Source: ${top.source_url}`, ...limitLines(v), "",
    "I may have the plant or the rule wrong, and you would know better than me. Thank you for looking at this.", "", "(your name)"].join("\n");
}

const KIND_LINE = "I'm not trying to cause any trouble. I just thought you'd want to know.";
/** The reader may not sell it or have it, and I only have the writer's word, so no note says "I saw it at your shop" or "in your yard". */
export function writeNote(kind: NoteKind, plants: Verdict[], swapsOf: (v: Verdict) => SwapPick[], short = false, friendly = false, extra = ""): Note | null {
  const ok = plants.filter(canBeInNote);
  if (ok.length === 0) return null;
  const names = list(ok.map(plantName));
  const swaps = [...new Map(ok.flatMap((v) => swapsOf(v).slice(0, 2)).map((s) => [s.symbol, s])).values()].slice(0, 3);
  const swapWords = list(swaps.map((s) => s.common));
  const st = stateName(ok[0].state);
  const them = ok.length === 1 ? "it" : "them";
  const facts = ok.flatMap((v) => ["", ...factLines(v)]);
  if (kind === "sentence") {
    const facts = ok.map((v) => { if (v.rung === "VAR") return `some kinds of ${v.common_name || v.name} are on a list in ${st}`; const w = v.rung === "ADV" ? chipOf(v).words : chipOf(v).words.replace(/ \([^)]*\)/, ""); return `${v.common_name || v.name} is ${w.charAt(0).toLowerCase()}${w.slice(1)}`; });
    return { subject: `About ${names}`, body: `${cap(list(facts))}, so I'd pick a different plant.${ok.flatMap((v) => { const all = shownLimits(v.top!).join(" "); return all ? [` Note${ok.length > 1 ? ` on ${v.common_name || v.name}` : ""}: ${all}`] : []; }).join("")}` };
  }
  const subject = kind === "nursery" ? `A question about ${names}` : `About ${names}`;
  if (short) {
    const why = ok.flatMap((v) => [`${cap(plantName(v))}: ${entryWords(v.top!)} (${v.top!.list_name}, ${v.top!.source_url}).`, ...limitLines(v)]);
    const ask = kind === "group" ? "Would you think about choosing something else the next time you plant?" : kind === "nursery" ? `If you sell ${them}, would you think about not selling ${them}? Please check me on this.` : "No pressure. I thought you might want to know.";
    const native = swaps.length ? ` ${cap(swapWords)} ${swaps.length === 1 ? "is" : "are"} native to ${st}.` : "";
    return { subject, body: [kind === "neighbor" ? "Hi neighbor," : "Hello,", "", `I looked up ${names} for ${st}.`, ...why, "", ...(friendly ? [KIND_LINE, ""] : []), ...(extra ? [extra, ""] : []), `${ask}${native}`, "", "Thank you.", "", "(your name)"].join("\n") };
  }
  const body = kind === "nursery"
    ? ["Hello,", "", `I looked up ${names} for ${st}. Here is what I found:`, ...facts, "",
      `If you sell ${them}, would you think about not selling ${them}?${swaps.length ? ` ${cap(swapWords)} ${swaps.length === 1 ? "is" : "are"} native to ${st} and could take the spot.` : ""}`, "",
      "I may have the plant or the rule wrong, so please check the source. Thank you for reading this.", "", "(your name)"]
    : kind === "group" ? ["Hello,", "", `I looked up ${names} for ${st}. Here is what I found:`, ...facts, "",
      `Would you think about choosing something else the next time you plant?${swaps.length ? ` ${cap(swapWords)} ${swaps.length === 1 ? "is" : "are"} native to ${st}.` : ""}`, "",
      "I may have the plant or the rule wrong, so please check the source. Thank you for reading this.", "", "(your name)"]
    : ["Hi neighbor,", "", `I looked up ${names} for ${st}. Here is what I found:`, ...facts, "",
      `No pressure at all. I thought you might want to know.${swaps.length ? ` ${cap(swapWords)} ${swaps.length === 1 ? "is" : "are"} native here.` : ""}`, "", "(your name)"];
  if (friendly) body.splice(body.length - 1, 0, KIND_LINE, "");
  if (extra) body.splice(body.length - 1, 0, extra, "");
  return { subject, body: body.join("\n") };
}
