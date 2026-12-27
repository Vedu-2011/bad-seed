/** What the page card and the popup tell each other. The button that sends a title is in the popup, because a shop's page can't touch or cover the popup. */
import type { AiPlant } from "../../lib/ai-reader/verdict";

/** Card to popup: I couldn't read this title. */
export const UNREAD = "bad-seed-unread";
/** Popup to card: AI read this title as this plant. */
export const SHOW_PLANT = "bad-seed-show-plant";
/** Card to popup: the page also names a plant on my lists, so its warning stays. */
export const NOT_THAT_PLANT = "bad-seed-not-that-plant";
export interface Unread { type: typeof UNREAD; title: string }
export interface ShowPlant { type: typeof SHOW_PLANT; title: string; plant: AiPlant }

export const isUnread = (m: unknown): m is Unread => (m as Unread | null)?.type === UNREAD && typeof (m as Unread).title === "string";
export const isShowPlant = (m: unknown): m is ShowPlant => {
  const x = m as ShowPlant | null;
  return x?.type === SHOW_PLANT && typeof x.title === "string" && typeof x.plant?.symbol === "string" && typeof x.plant.name === "string";
};
export const AI_NOTICE = "If you press this, the title below goes to my server, and from there it may go on to Anthropic, the company that makes the AI. Nothing else from the page goes. AI only suggests the name. The law lists decide.";
/** How long a new "Check ..." button waits before it takes a press. */
export const WAIT_MS = 700;
/**
 * A button that comes up under a finger or a held key. A key still held down, or the second half of a double click, was meant for the button before it,
 * so it doesn't count. Focus moves here only when it was on that button (or nowhere).
 */
export function freshButton(button: HTMLElement, onPress: () => void): void {
  const from = Date.now() + WAIT_MS;
  button.addEventListener("keydown", (e) => { if ((e as KeyboardEvent).repeat) e.preventDefault(); });
  button.addEventListener("click", () => { if (Date.now() >= from) onPress(); });
}
export const AI_BUTTON = "Let AI read the title";
