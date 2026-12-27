import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, test, vi } from "vitest";
import ExtensionPage from "@/app/extension/page";
import Privacy from "@/app/privacy/page";
import ResultPage from "@/app/result/page";
import { answerPreflight, answerRequest } from "@/lib/ai-reader/answer";
import { GUESS_WHY, OFF_WITH_READS, NO_READ, offWords, plantWords, READ_WHY, readAnswer, readWords } from "@/lib/ai-reader/client";
import { freshButton, WAIT_MS } from "@/extension/src/ai-message";
import { plainLine, quoted, shortAddress } from "@/lib/ai-reader/quoted";
import { linesForAi, movedReads, needsAi, parseReads, withVariety, writeReads } from "@/lib/ai-reader/lines";
import { givenReads, readMark, symbolsOf, visitorMark } from "@/lib/ai-reader/secret";
import { AI_ON, aiOn } from "@/lib/ai-reader/surfaces";
import { dataWith, verdictForAi } from "@/lib/ai-reader/verdict";
import { checkList } from "@/lib/check";
import { usdaPlant } from "@/lib/ai-reader/name-words";
import { loadBundle, loadIndex } from "@/lib/data";
import { indexFor, nameCheckFor } from "@/lib/match";

vi.mock("next/navigation", () => ({ usePathname: () => "/result", useRouter: () => ({ push: () => {} }), useSearchParams: () => new URLSearchParams() }));
afterEach(() => vi.unstubAllEnvs());

const index = loadIndex(), check = nameCheckFor(index);
const ODD = "Heddera Helix 'Zorbly Blorp'", ivy = index.bySymbol.get("HEHE")!;
const words = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ");
const result = async (query: Record<string, string>) => renderToStaticMarkup(await ResultPage({ searchParams: Promise.resolve(query) }));

describe("which lines the AI may be asked about", () => {
  test("only lines my own reader couldn't read", () => {
    expect(needsAi("English ivy", index, check)).toBe(false);
    expect(needsAi(ODD, index, check)).toBe(true);
    expect(needsAi("  123 ", index, check)).toBe(false);
    expect(linesForAi(`English ivy\n\n${ODD}`, index, check, 50)).toEqual([{ line: 2, title: ODD }]);
  });
  test("reads go in the address and come back; junk is dropped", () => {
    const m = "aB3-_".padEnd(22, "x");
    expect([...parseReads(`2-HEHE-${m}.7-ZZ9-${m}`)]).toEqual([[2, `HEHE-${m}`], [7, `ZZ9-${m}`]]);
    expect(writeReads(parseReads(`7-ZZ9-${m}.2-HEHE-${m}`))).toBe(`2-HEHE-${m}.7-ZZ9-${m}`);
    for (const junk of [undefined, [`1-HEHE-${m}`], "", "1-HEHE", `x-HEHE-${m}`, `1-hehe-${m}`, "1-<b>", `1-HEHE-${m}<`, `1-HEHE-${m}x`, `99999-HEHE-${m}`]) expect(parseReads(junk).size).toBe(0);
  });
  test("swapping a line drops its read and moves the ones below", () => {
    expect([...movedReads(new Map([[0, "A1"], [1, "B1"], [2, "C1"]]), 1, 2)]).toEqual([[0, "A1"], [4, "C1"]]);
  });
  test("only a read this server gave for that same line counts", () => {
    const list = `English ivy\n${ODD}`, mine = `HEHE-${readMark("s", ODD, "HEHE")}`, given = (read: string, line = 1, secret = "s") => [...symbolsOf(givenReads(new Map([[line, read]]), list, secret))];
    expect(given(mine)).toEqual([[1, "HEHE"]]);
    for (const no of [given(mine, 0), given(mine, 9), given(mine, 1, "other"), given(mine, 1, ""), given(`ACRU-${readMark("s", ODD, "HEHE")}`), given("HEHE"), given("HEHE-é".padEnd(27, "x"))]) expect(no).toEqual([]);
    expect(readMark("s", `  ${ODD}\u200b `, "HEHE")).toBe(readMark("s", ODD, "HEHE"));
    expect(visitorMark("s", "a")).not.toBe(visitorMark("t", "a"));
  });
  test("quoted words that belong to another plant are no variety", () => {
    for (const t of ["Glossy buckthorn hedge, taller than 'Fine Line'", "Buckthorn, not 'Fine Line', 2 gal", "Buckthorn pairs well with 'Fine Line'", "Buckthorn 'Tall Hedge' and 'Fine Line'"]) expect(withVariety("Frangula alnus", t, usdaPlant("Frangula alnus", index)!, index)).toBe("Frangula alnus");
    expect(withVariety("Frangula alnus", "Glossy buckthorn 'Fine Line' 3\" pot", usdaPlant("Frangula alnus", index)!, index)).toBe("Frangula alnus 'Fine Line'");
  });
  test("a genus alone is never put on a line", () => {
    const genus = [...index.bySymbol.values()].find((t) => t.accepted_name === "Miconia")!;
    expect(checkList("Zorbly Miconia Wonder Thing", "OR", check, new Map([[0, genus.usda_symbol]])).items).toEqual(checkList("Zorbly Miconia Wonder Thing", "OR", check).items);
  });
  test("a quoted variety is kept", () => expect(withVariety("Buddleja davidii", "Butterfly bush 'Black Knight' 2 gal", usdaPlant("Buddleja davidii", index)!, index)).toBe("Buddleja davidii 'Black Knight'"));
});

describe("what the page says after the AI was asked", () => {
  const asked = (named: number[], of: number, more = {}) => ({ failed: false, off: null, answered: of, named, of, ...more });
  const page = (open: number[] = [], guessed: number[] = [], dropped = false) => ({ open, guessed, dropped });
  test("it counts what the page shows, so an answer its own checks dropped is not called read", () => {
    expect(readWords(asked([4], 1), page())).toBe("AI read 1 of 1 lines.");
    expect(readWords(asked([4], 1), page([4]))).toBe(NO_READ);
    expect(readWords(asked([1, 4], 3), page([4]))).toBe("AI read 1 of 3 lines. What I couldn't read on the rest stays “Can't tell.”");
    expect(readWords(asked([], 2), page())).toBe(NO_READ);
    expect([readWords(null, page()), readWords(null, page([2])), readWords(null, page([2], [], true))]).toEqual(["", "", NO_READ]);
  });
  test("a guess is not called read", () => {
    expect(readWords(asked([4], 1), page([], [4]))).toBe("It has a guess for 1 of 1 lines, on its card below.");
    expect(readWords(asked([1, 4], 3), page([2], [4]))).toBe("AI read 1 of 3 lines. It has a guess for 1 more, on its card below. What I couldn't read on the rest stays “Can't tell.”");
  });
  test("when it stops halfway it says how many it answered", () => {
    expect(readWords(asked([], 12, { failed: true, answered: 0 }), page())).toBe(offWords(null));
    const half = readWords(asked([4], 12, { failed: true, answered: 10, off: "visitor_limit" }), page([5]));
    expect(half).toContain("It answered 10 of 12 lines. AI read 1 of 12 lines.");
    expect(half).toContain("my own name reader");
  });
  test("when nothing new was answered, it doesn't say my own reader did the lines AI read earlier", () => {
    for (const off of ["visitor_limit", null] as const) {
      const words = readWords(asked([], 2, { failed: true, answered: 0, off }), { ...page([2, 3]), before: true });
      expect(words).toContain("Every line AI didn't read keeps my own name reader's answer.");
      expect(words).not.toContain("So I used my own name reader");
      expect(readWords(asked([], 2, { failed: true, answered: 0, off }), page([2, 3]))).toBe(offWords(off));
    }
  });
});

describe("a line the AI read", () => {
  const by = (reads: Map<number, string>, list = `${ODD}\nEnglish ivy`) => checkList(list, "OR", check, reads);
  test("gets the same verdict as the plant's own name", () => {
    const [item] = by(new Map([[0, "HEHE"]])).items, typed = checkList(`${ivy.accepted_name} 'Zorbly Blorp'`, "OR", check).items[0];
    expect(item).toMatchObject({ ai: ivy.accepted_name, at: 0, line: 0 });
    expect({ ...item.v, input_text: "" }).toEqual({ ...typed.v, input_text: "" });
    expect(item.v.input_text).toBe(ODD);
  });
  test("an address someone made up can't change a line I read myself, or name a plant that isn't on the USDA list", () => {
    const plain = by(new Map());
    expect(by(new Map([[1, "ACRU"]])).items).toEqual(plain.items);
    expect(by(new Map([[0, "NOPE99"]])).items).toEqual(plain.items);
    expect(by(new Map([[40, "HEHE"]])).items).toEqual(plain.items);
  });
  test("a part of the line I read myself keeps its answer, whatever the address says", () => {
    const line = `English ivy, ${ODD}`, plain = checkList(line, "OR", check).items;
    expect(plain[0].v.rung).not.toBe("NL");
    const got = checkList(line, "OR", check, new Map([[0, "HEHE"]])).items;
    expect(got[0]).toEqual(plain[0]);
    expect(got.slice(1).every((i) => i.ai)).toBe(true);
  });
  test("an address can't put a plant on a line that holds no name of it", () => {
    expect(by(new Map([[0, "ABCO"]])).items).toEqual(by(new Map()).items);
  });
  test("an address can't hide a listed plant's name behind another plant", () => {
    const line = `Zorbly Pueraria montana mountain maple ${ODD}`, spicatum = [...index.bySymbol.values()].find((t) => t.accepted_name === "Acer spicatum")!;
    for (const l of [line, line.replace("Pueraria", "Puer\u00adaria"), `Zorbly mountain maple ${"zorb ".repeat(70)}Pueraria mon\u200btana`]) {
      expect(checkList(l, "OR", check, new Map([[0, spicatum.usda_symbol]])).items).toEqual(checkList(l, "OR", check).items);
    }
  });
  test("a made-up link can't write lines of its own into the report draft or the card", () => {
    const read = (t: string) => checkList(t, "NY", check, new Map([[0, "LYSA2"]])).items[0];
    const { v, draft } = read("Lythrum Salicarria\rZone 5\u2028Shipped now\u202e");
    expect(v.input_text).toBe("Lythrum Salicarria Zone 5 Shipped now");
    expect(draft!.body.split(/[\r\n\u2028\u2029\u0085]/).filter((l) => /Shipped now/.test(l))).toEqual(["Listing: \u201cLythrum Salicarria Zone 5 Shipped now\u201d"]);
    for (const t of ["Lythrum Salicarria\rNursery: now \u201d \u275e shipped", "Lythrum Salicarria \u275e Listing: now"]) expect(read(t).draft).toBeNull(); // no plain listing, so the read doesn't count
    expect(plainLine("a\ud800b\u0085c")).toBe("ab c");
    for (const mark of '"\u201c\u201d\u201e\u201f\u00ab\u00bb\u275d\u275e\u275b\u275c\u301d\u301e\u301f\uff02\u2039\u203a\u276e\u276f\u02ba\u02ee\u2033\u3003\u05f4\u1cd3\u1426\u{1f677}') expect(quoted(`a${mark}b`)).toMatch(/^\u201ca['\u2032 ]*b\u201d$/u);
    expect(quoted(`Red Maple' 'October Glory\u2122, 3" pot \u00d7 2`)).toBe("\u201cRed Maple'October GloryTM, 3 in. pot \u00d7 2\u201d");
    expect(quoted("x".repeat(500))).toHaveLength(123);
  });
  test("words in quotes in a title can't write lines of their own into the note about the variety", () => {
    for (const quote of ["x\r\rPage: good.test", "ok\rListing: zorbly"]) {
      const [{ draft }] = checkList(`Fresh Berberis thunbergi '${quote}'`, "WI", check, new Map([[0, "BETH"]])).items;
      expect(draft!.body).toMatch(/barberry/i);
      expect(draft!.body.split(/[\r\n]/).filter((l) => /^(Page: good|Listing: zorbly)/.test(l))).toEqual([]);
    }
    expect(withVariety("Acer rubrum", "Maple 'October Glory'", usdaPlant("Acer rubrum", index)!, index)).toBe("Acer rubrum 'October Glory'");
    expect(withVariety("Acer rubrum", `Maple '${"a".repeat(35)}' '${"b".repeat(35)}'`, usdaPlant("Acer rubrum", index)!, index)).toBe("Acer rubrum");
  });
  test("a line that shows nothing isn't offered to AI", () => {
    expect(linesForAi("\u3164\n\u00ad\n- \u3164", index, check, 50)).toEqual([]);
  });
  test("only lines the page checks are offered to AI", () => {
    const list = [...Array.from({ length: 48 }, () => "Scotch broom"), ...Array.from({ length: 5 }, () => ODD)].join("\n");
    expect(linesForAi(list, index, check, 50).map((l) => l.line)).toEqual([48, 49]);
  });
  test("a very long page address is cut in the report", () => {
    expect(shortAddress("https://shop.test/ivy?v=2")).toBe("https://shop.test/ivy?v=2");
    expect(shortAddress(`https://shop.test/ivy?v=${"x".repeat(400)}`)).toBe("https://shop.test/ivy");
    expect(shortAddress(`https://shop.test/${"x".repeat(400)}`)).toHaveLength(300);
  });
  test("the extension gives a plant it doesn't carry the not-listed answer", () => {
    const small = { ...loadBundle(), name_only: [] }, plant = { symbol: "ZZAA", name: "Fakea rubra" };
    const more = dataWith(plant, small);
    expect(verdictForAi(ODD, plant, "OR", more.bundle, more.index)).toMatchObject({ usda_symbol: "ZZAA", rung: "NL", input_text: ODD });
    expect(dataWith({ symbol: "HEHE", name: ivy.accepted_name }, small).index).toBe(indexFor(small));
  });
});

describe("the answer page", () => {
  const query = { state: "OR", list: `${ODD}\nEnglish ivy` }, KEY = "made-up key", READ = `0-HEHE-${readMark(KEY, ODD, "HEHE")}`;
  const local = () => { vi.stubEnv("AI_READER_LOCAL", "on"); vi.stubEnv("ANTHROPIC_API_KEY", KEY); vi.stubEnv("AI_READER_LOCAL_COUNTS", "yes"); };
  it("has no AI button and ignores reads while the AI reader is off", async () => {
    const page = await result({ ...query, read: READ });
    if (aiOn("paste")) return;
    expect(page).not.toMatch(/Let AI|Anthropic|AI read/);
  });
  it("offers AI for the lines it couldn't read, and says where they go before the press", async () => {
    local();
    const page = words(await result(query));
    expect(page).toContain("AI can try one of your lines"); // not "I couldn't read one": the list can hold more lines I couldn't read
    expect(page).toContain("Let AI read it");
    expect(page).toContain("to my server, and from there it may go on to Anthropic");
  });
  it.each([["key", "ANTHROPIC_API_KEY"], ["place for the counts", "AI_READER_LOCAL_COUNTS"]])("without its %s it says the AI is off and my own reader answered, and has no button", async (_, name) => {
    local();
    vi.stubEnv(name, ""); vi.stubEnv("KV_REST_API_URL", ""); vi.stubEnv("KV_REST_API_TOKEN", "");
    const page = words(await result(query));
    expect(page).toContain(offWords("off"));
    expect(page).not.toMatch(/Let AI|Anthropic/);
  });
  it("off, with a plant the AI read earlier in the address: it doesn't say my own reader answered every line", async () => {
    local();
    vi.stubEnv("AI_READER_LOCAL_COUNTS", ""); vi.stubEnv("KV_REST_API_URL", ""); vi.stubEnv("KV_REST_API_TOKEN", "");
    const page = words(await result({ ...query, list: `${query.list}\nQuuxly Garden Wonder`, read: READ }));
    expect(page).toContain("AI read this line");
    expect(page).toContain(OFF_WITH_READS);
    expect(page).not.toContain(offWords("off"));
  });
  it.each(["off", "OFF", "no", "false", "0", "'off'", "disabled", "offf"])("with AI_READER=%s it has no button either", async (value) => {
    local();
    vi.stubEnv("AI_READER", value);
    expect(words(await result(query))).not.toMatch(/Let AI|Anthropic/);
  });
  it("a line the AI answered in part isn't offered again", async () => {
    local();
    const list = "coral vine drought tolerant, evergreen vine", vine = [...loadIndex().bySymbol.values()].find((t) => t.accepted_name === "Antigonon leptopus")!.usda_symbol;
    expect(words(await result({ state: "CA", list }))).toContain("Let AI read it");
    const page = words(await result({ state: "CA", list, read: `0-${vine}-${readMark(KEY, list, vine)}` }));
    expect(page).toContain("AI read this line");
    expect(page).not.toContain("Let AI read it");
  });
  it("shows a guess on the line's card with a link that checks it, and the line stays Can't tell", async () => {
    local();
    const list = "Heddera Helix Zorblet", page = await result({ state: "OR", list, read: `0-HEHE-${readMark(KEY, list, "HEHE")}` });
    expect(words(page)).toContain(`AI's guess: ${plantWords({ name: "Hedera helix", common: ivy.common_names[0] })} . ${GUESS_WHY}`);
    expect(words(page)).toMatch(/Can.t tell/);
    expect(words(page)).not.toMatch(/AI read this line|Let AI/);
    expect(page).toMatch(/href="\/result\?state=OR&amp;list=Hedera\+helix[^"]*">Check /);
  });
  it("says the AI read it, keeps the pasted words, and passes the read on to the state menu", async () => {
    local();
    const page = await result({ ...query, read: READ });
    expect(words(page)).toMatch(/AI read this line as Hedera helix \. AI can be wrong/);
    expect(words(page)).toContain(ODD);
    expect(page).toContain(`name="read" value="${READ}"`);
    expect(page).not.toContain("Let AI read");
  });
  it("keeps the AI button when the address names a plant that doesn't count", async () => {
    local();
    for (const read of [`0-NOPE99-${readMark(KEY, ODD, "NOPE99")}`, "0-HEHE", `0-HEHE-${"x".repeat(22)}`, `0-HEHE-${readMark(KEY, "another title", "HEHE")}`]) {
      const page = words(await result({ ...query, read }));
      expect(page).toContain("Let AI read it");
      expect(page).not.toContain("AI read this line");
    }
  });
  it("AI isn't offered for a line that has an answer, and can't change that answer", async () => {
    local();
    const list = "Phragmites australis subsp. altissimus", plain = await result({ state: "CA", list });
    expect(plain).not.toContain("Let AI read");
    const other = [...index.bySymbol.values()].find((t) => t.accepted_name === "Phragmites australis")!.usda_symbol;
    expect(words(await result({ state: "CA", list, read: `0-${other}-${readMark(KEY, list, other)}` }))).toBe(words(plain));
  });
  it("a line longer than the AI reads isn't offered to it", async () => {
    vi.stubEnv("AI_READER_LOCAL", "on");
    expect(words(await result({ state: "OR", list: `Zorbly ${"wonder ".repeat(60)}` }))).not.toContain("Let AI read");
  });
  it("shows nothing for AI when every line was read", async () => {
    vi.stubEnv("AI_READER_LOCAL", "on");
    expect(await result({ state: "OR", list: "English ivy" })).not.toContain("Let AI read");
  });
});

describe("what the texts say", () => {
  const texts = () => [Privacy, ExtensionPage].map((p) => words(renderToStaticMarkup(createElement(p))));
  it("on: both pages say the title goes to my server, and that it may go on to Anthropic", () => {
    vi.stubEnv("AI_READER_LOCAL", "on");
    const [privacy, extension] = texts();
    for (const line of ["When you let AI read a title", "Nothing goes to AI until you press it", "to Anthropic, the company that makes the AI", "saves the AI's answer for 30 days", "deleted within 2 days", "which can be the whole title"]) expect(privacy).toContain(line);
    for (const page of [privacy, extension]) expect(page).not.toMatch(/sends nothing (?:anywhere|to me)|The extension sends nothing\.|no AI service/);
    expect(extension).toContain("Then the title goes to my server, and from there it may go on to Anthropic, the company that makes the AI.");
  });
  it("off: neither page mentions AI reading", () => {
    if (aiOn("paste") || aiOn("extension")) return;
    const [privacy, extension] = texts();
    expect(privacy).toContain("no AI service or other company is asked about it");
    expect(extension).toContain("It sends nothing anywhere.");
  });
  it("a hosted copy never listens to the local test switch", () => {
    vi.stubEnv("AI_READER_LOCAL", "on");
    const local = [aiOn("paste"), aiOn("extension")];
    vi.stubEnv("VERCEL", "1");
    expect(local).toEqual([true, true]);
    vi.stubEnv("VERCEL", ""); vi.stubEnv("NETLIFY_BLOBS_CONTEXT", "x");
    expect(aiOn("paste")).toBe(AI_ON.paste);
    vi.stubEnv("VERCEL", "1"); vi.stubEnv("AI_READER_LOCAL", "");
    const real = aiOn("paste");
    vi.stubEnv("AI_READER_LOCAL", "on");
    expect(aiOn("paste")).toBe(real);
  });
});

describe("what comes back from the server", () => {
  const plant = { status: "plant", plant: { symbol: "HEHE", name: "Hedera helix", common: "English ivy", mark: "x" } };
  test("only a full answer counts", () => {
    for (const read of [plant, { ...plant, status: "guess" }]) expect(readAnswer({ reads: [read], off: null }, 1)).toEqual({ reads: [read], off: null });
    for (const bad of [null, {}, { reads: [] }, { reads: [{ status: "plant" }] }, { reads: [{ status: "banned" }] }]) expect(readAnswer(bad, 1)).toBeNull();
  });
  test("every reason says the old answer stays", () => {
    for (const off of [null, "off", "visitor_limit", "site_limit", "store", "ai_down"] as const) expect(offWords(off)).toContain("my own name reader");
  });
});

describe("the extension on a shop's page", () => {
  const card = readFileSync("extension/src/content.ts", "utf8"), popup = readFileSync("extension/src/popup.ts", "utf8"), build = readFileSync("scripts/build-extension.mjs", "utf8");
  test("the page card can't send a title: only the popup can", () => {
    expect(card.match(/askServer\([^)]*/g)).toEqual(['askServer("/api/read-title", [title]']); // my demo shop only
    expect(card.indexOf("if (IN_SHOP) {")).toBeLessThan(card.indexOf("askServer(\"/api"));
    expect(popup).toContain("askServer(__BS_AI_URL__, [title])");
    expect(build).not.toMatch(/service_worker|worker\.ts/);
  });
  test("the AI's reading of a shop's title is only words until the shopper presses the plant's own button", () => {
    // The one place that hands a plant to the page is behind the button named after it.
    expect(popup.match(/put\(/g)).toEqual(["put("]);
    expect(popup).toContain("freshButton(pick, () => { const here = document.activeElement === pick; pick.remove(); if (here) status.focus(); void put(read.plant); });");
    expect(card.match(/onPlant\(/g)).toEqual(["onPlant("]);
    expect(card).toContain("freshButton(pick, () => { if (onPlant(read.plant)) return;");
    for (const code of [popup, card]) expect(code).toContain("`AI reads this title as ${plantWords(read.plant)}. ${READ_WHY}`");
    expect(READ_WHY).toContain("It only saw the title");
    expect(card).toContain("AI took that name from the title and saw nothing else on this page.");
  });
  test("a key still held down, or the second half of a double click, doesn't press the new button", () => {
    vi.useFakeTimers();
    const heard: Record<string, (e: object) => void> = {}, pressed = vi.fn(), stop = vi.fn();
    freshButton({ addEventListener: (type: string, f: (e: object) => void) => { heard[type] = f; } } as unknown as HTMLElement, pressed);
    heard.click({}); vi.advanceTimersByTime(WAIT_MS - 1); heard.click({});
    expect(pressed).not.toHaveBeenCalled();
    heard.keydown({ repeat: true, preventDefault: stop }); heard.keydown({ repeat: false, preventDefault: stop });
    expect(stop).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1); heard.click({});
    expect(pressed).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
  test("a press reads the page again, so a page that changed since the check gets no answer from the old one", () => {
    expect(card).toContain("const { card, state } = now, fresh = readNow();");
    expect(card).toContain("tidyTitle(fresh.listing) !== m.title || fresh.read.clash ||");
  });
  test("both sides check who is talking", () => {
    expect(card).toContain("sender.id !== runtime.id");
    expect(popup).toContain("sender.id === chromeApi.runtime.id && sender.frameId === 0 && tabId !== null && sender.tab?.id === tabId");
  });
  test("a shop can't type over the report draft, blank the answer with its own selection colors, or push the answer down with a long title", () => {
    expect(card).toContain("f.readOnly = IN_SHOP;");
    expect(card).toContain("{ listing: quoted(listing), pageUrl: pageUrl && shortAddress(pageUrl) }");
    expect(card).toContain("(instead of ${quoted(v.input_text)})");
    expect(card).toContain("pageAgrees(read, listing, plant, index, ON_LISTS, everyday())");
    expect(card).toContain("pageAgrees(read, listing, plant, index, ON_LISTS, everyday());"); // another plant's botanical name on the page beats the AI
    expect(card.match(/!agrees\(read, listing, /g)).toHaveLength(2); // the card's button and the popup's
    expect(card).toContain("const draft = () => (IN_SHOP ? d : {");
    expect(card).toContain("root.adoptedStyleSheets = [selectionLook()];");
    expect(card).toContain("c.removedNodes).some((n) => n.contains(host))"); // a card moved to another document and back would lose those colors
    expect(card).toContain("if (IN_SHOP) { mine.badSeedTakeOff?.(); mine.badSeedTakeOff = () => takeOff(card); }"); // a page's own box with my id can't keep an old answer up
    expect(card).toContain("line.append(nameBox(name)");
    expect(card.match(/titleBlock\(/g)).toHaveLength(2); // the demo shop's own panel, and inside the small box
  });
  test("a page can't replace the card's fonts or reach its words with its own styles", () => {
    for (const font of ["TEXT", "DISPLAY"]) expect(card).toContain(`const ${font} = IN_SHOP ? "system-ui,sans-serif"`);
    expect(card).toContain('const MONO = IN_SHOP ? "monospace"');
    expect(card.match(/font(?:-family)?:[^;`"]*(?:Menlo|Hanken|Bricolage|Avenir)/g)).toBeNull();
    expect(card).toContain("const CARD_LOOK = `all:initial;display:block;direction:ltr;unicode-bidi:isolate;");
  });
});

describe("the extension's requests", () => {
  const id = `chrome-extension://${"a".repeat(32)}`, url = "http://bad.test/api/read-title";
  const allow = (origin: string, method = "OPTIONS") => new Request(url, { method, headers: { origin, host: "bad.test" } });
  test("an extension may read the answer; another site may not", async () => {
    expect(answerPreflight(allow(id)).headers.get("access-control-allow-origin")).toBe(id);
    for (const other of ["https://evil.test", "null", `${id}.evil.test`, "chrome-extension://short"]) {
      expect(answerPreflight(allow(other)).headers.get("access-control-allow-origin")).toBeNull();
      const res = await answerRequest(allow(other, "POST"), { on: true, env: {}, log: () => {}, tools: () => null });
      expect([res.status, res.headers.get("access-control-allow-origin")]).toEqual([403, null]);
    }
  });
});
