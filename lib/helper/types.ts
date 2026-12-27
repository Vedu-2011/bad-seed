/** What the chat helper's page and server send each other. No server code here: the panel imports this file. */
import type { Rung } from "@/lib/schema";

export const LIMITS = {
  turns: 8, // how many past turns are sent
  bodyBytes: 12_000,
  message: 600, // one message
  listText: 6_000, // a pasted list, one plant a line
  listLines: 50,
  name: 200, // one plant on the list
  words: 80, // the longest reply outside a draft
} as const;

export type Tone = "bad" | "warn" | "info" | "ok" | "na";
/** A button that sends these words for the person. */
export interface Pick { label: string; send: string }
export interface Chip { words: string; icon: string; tone: Tone }

/** One plant in one state, drawn from the checker's own answer. */
export interface VerdictRow {
  asked: string;
  plant: string;
  latin: string;
  state: string;
  rung: Rung;
  chip: Chip;
  reason: string;
  limits: string[];
  quote?: { lead: string; text: string; url: string };
  source?: { label: string; url: string; date: string };
  href?: string;
  picks?: Pick[];
}

export interface ListItem {
  name: string;
  /** The person's own plant that this one replaced. */
  was?: string;
  /** Taken out by me because it is listed and I have no swap. Kept so a new state can bring it back. */
  out?: boolean;
  /** The person asked for this plant by name, so a new state doesn't undo it. */
  own?: boolean;
}
export interface ListLine { text: string; chip?: Chip; was?: string }

export type Block =
  | { kind: "verdicts"; rows: VerdictRow[]; note?: string }
  | { kind: "states"; plant: string; groups: { chip: Chip; states: string[] }[]; href?: string }
  | { kind: "swaps"; plant: string; state: string; picks: { label: string; latin: string; url: string }[]; note?: { title: string; text: string; who: string; url: string; label: string } }
  | { kind: "natives"; state: string; what: string; picks: { label: string; latin: string; url: string }[] }
  | { kind: "list"; state: string; lines: ListLine[]; out: string[]; note?: string; href: string }
  | { kind: "pickState" }
  | { kind: "draft"; label: string; to?: string; office?: { name: string; url: string }; subject: string; body: string; email: boolean }
  /** Buttons for the likely next steps. */
  | { kind: "next"; picks: Pick[] }
  | { kind: "links"; links: { label: string; href: string }[] };

export interface Turn { role: "you" | "me"; text: string }
export interface HelpRequest { turns: Turn[]; state: string; page: string; list: ListItem[]; listState?: string; undo?: Undo }
/** The list as it was before the last change, so "undo" can bring it back. */
/** `mine`: the person's own list, put aside because a page came with another one. It stays until they go back to it or change the page's list. */
export interface Undo { list: ListItem[]; listState: string; mine?: boolean; /** they just undid this one */ undid?: boolean }

export interface HelpReply {
  text: string;
  blocks: Block[];
  state: string;
  list: ListItem[];
  /** The state that list was checked for, so a new state brings the person's own plants back first. */
  listState: string;
  /** The list before the last change to it. */
  undo?: Undo;
  /** A short record of what the cards showed, sent back with the next message so "why" and "it" make sense. */
  memo: string;
  mode: "ai" | "code";
  /** One plain line when the AI didn't write this answer. */
  notice?: string;
}
