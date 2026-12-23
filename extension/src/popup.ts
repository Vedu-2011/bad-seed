import { pickerStates } from "../../lib/states";

declare const __BS_STATES__: string[];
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

document.getElementById("check")!.addEventListener("click", async () => {
  const [tab] = await chromeApi.tabs.query({ active: true, currentWindow: true });
  try {
    await chromeApi.storage.local.set({ state: select.value });
    // If a card is already open, take it off so the new state shows.
    await chromeApi.scripting.executeScript({ target: { tabId: tab.id }, func: () => document.getElementById("bad-seed-card")?.remove() });
    await chromeApi.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
    // The card needs a moment to read the state. No card after a second means the page has no plant name to read.
    const [{ result: shown }] = await chromeApi.scripting.executeScript({ target: { tabId: tab.id }, func: async () => {
      for (let i = 0; i < 20 && !document.getElementById("bad-seed-card"); i++) await new Promise((r) => setTimeout(r, 50));
      return !!document.getElementById("bad-seed-card");
    } });
    msg.textContent = shown ? "Checked this page. Look at the bottom right." : "I couldn't find a plant name on this page. Open one plant's page and try again.";
  } catch {
    msg.textContent = "I can't read this page. Open a plant page on a shop and try again.";
  }
});
