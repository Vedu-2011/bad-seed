import { pickerStates } from "../../lib/states";
import { askServer, GUESS_WHY, NO_READ, offWords, plantWords, READ_WHY } from "../../lib/ai-reader/client";
import { tidyTitle } from "../../lib/ai-reader/ask";
import type { ReadPlant } from "../../lib/ai-reader/read";
import { AI_BUTTON, AI_NOTICE, freshButton, isUnread, NOT_THAT_PLANT, SHOW_PLANT } from "./ai-message";

declare const __BS_STATES__: string[];
declare const __BS_AI_URL__: string; // set by the build; empty when the AI reader is off here
const chromeApi = (globalThis as any).chrome;
const select = document.getElementById("state") as HTMLSelectElement;
const msg = document.getElementById("msg") as HTMLElement;

// Offer every state + DC; states with no rows of their own (set at build time from the data) say "(federal list only)".
if (Array.isArray(__BS_STATES__) && __BS_STATES__.length) {
  while (select.firstChild) select.firstChild.remove();
  for (const [s, label] of pickerStates(__BS_STATES__)) {
    const o = document.createElement("option");
    o.value = s;
    o.textContent = label;
    select.append(o);
  }
  select.value = "CA";
}

chromeApi.storage.local.get("state").then((s: { state?: string }) => { if (s.state) select.value = s.state; });
select.addEventListener("change", () => chromeApi.storage.local.set({ state: select.value }));

const make = (tag: string, text: string, className = ""): HTMLElement => { const e = document.createElement(tag); e.textContent = text; e.className = className; return e; };
const aiBox = make("div", "", "ai");
/** The tab I checked last. An answer for an older check is thrown away. */
let tabId: number | null = null, turn = 0;

/** Offers AI for a title the page card couldn't read. What you see here is exactly what is sent, and only when you press. */
function offerAi(shopTitle: string): void {
  const title = tidyTitle(shopTitle), mine = turn, tab = tabId;
  const button = make("button", AI_BUTTON) as HTMLButtonElement, notice = make("p", AI_NOTICE), status = make("p", "", "said");
  button.type = "button";
  status.setAttribute("role", "status");
  status.tabIndex = -1;
  const put = async (plant: ReadPlant): Promise<void> => {
    status.textContent = "Checking the page…"; // a long page takes a few seconds
    const shown: unknown = await chromeApi.tabs.sendMessage(tab, { type: SHOW_PLANT, title, plant }, { frameId: 0 }).catch(() => false);
    if (mine !== turn) return;
    status.textContent = shown === true ? "Done. The card on the page has the answer." : shown === NOT_THAT_PLANT ? NO_READ : "The card was closed or the page changed. Press “Check this page” again.";
  };
  button.addEventListener("click", async () => {
    const hadFocus = document.activeElement === button;
    button.disabled = true;
    status.textContent = "Reading…";
    const answer = await askServer(__BS_AI_URL__, [title]), read = answer?.reads[0];
    if (mine !== turn) return;
    button.disabled = false;
    if (read?.status !== "plant" && read?.status !== "guess") { status.textContent = answer && !answer.off ? NO_READ : offWords(answer?.off ?? null); return; }
    // The page's answer stays until the shopper says this is the plant for sale.
    status.textContent = read.status === "plant" ? `AI reads this title as ${plantWords(read.plant)}. ${READ_WHY}` : `AI's guess: ${plantWords(read.plant)}. ${GUESS_WHY}`;
    const pick = make("button", `Check ${read.plant.name}`) as HTMLButtonElement;
    pick.type = "button";
    freshButton(pick, () => { const here = document.activeElement === pick; pick.remove(); if (here) status.focus(); void put(read.plant); });
    notice.remove(); // it's about the button that is gone: checking the plant sends nothing
    const nowhere = [null, document.body, button].includes(document.activeElement as HTMLElement | null);
    button.remove();
    status.after(pick);
    if (hadFocus && nowhere) pick.focus(); // someone who went on to the state picker stays there
  });
  aiBox.replaceChildren(notice, make("p", title, "title"), button, status);
  msg.after(aiBox);
}
if (__BS_AI_URL__) chromeApi.runtime.onMessage.addListener((m: unknown, sender: { id?: string; frameId?: number; tab?: { id?: number } }) => {
  if (sender.id === chromeApi.runtime.id && sender.frameId === 0 && tabId !== null && sender.tab?.id === tabId && isUnread(m)) offerAi(m.title);
});

document.getElementById("check")!.addEventListener("click", async () => {
  turn++;
  tabId = null;
  aiBox.remove();
  const [tab] = await chromeApi.tabs.query({ active: true, currentWindow: true });
  try {
    tabId = tab.id;
    await chromeApi.storage.local.set({ state: select.value });
    await chromeApi.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
    msg.textContent = "Checked this page. Look at the bottom right.";
  } catch {
    msg.textContent = "I can't read this page. Open a plant page on a shop and try again.";
  }
});
