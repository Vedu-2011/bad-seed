const chromeApi = (globalThis as any).chrome;
const select = document.getElementById("state") as HTMLSelectElement;
const msg = document.getElementById("msg") as HTMLElement;

chromeApi.storage.local.get("state").then((s: { state?: string }) => { if (s.state) select.value = s.state; });
select.addEventListener("change", () => chromeApi.storage.local.set({ state: select.value }));

document.getElementById("check")!.addEventListener("click", async () => {
  const [tab] = await chromeApi.tabs.query({ active: true, currentWindow: true });
  try {
    await chromeApi.storage.local.set({ state: select.value });
    await chromeApi.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
    msg.textContent = "Checked this page. Look at the bottom right.";
  } catch {
    msg.textContent = "I can't read this page. Open a plant page on a shop and try again.";
  }
});
