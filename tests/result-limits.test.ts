import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import Result from "../app/result/page";
import { replacerFor } from "../lib/clean";
import { loadIndex } from "../lib/data";
import { nameCheckFor } from "../lib/match";
import { MAX_LINK_LIST, MAX_READ_LIST, linkFor, readableList } from "../lib/typed";

const sizeOf = (list: string): number => new URLSearchParams({ list }).toString().length;
const page = async (list: string): Promise<string> => renderToStaticMarkup(await Result({ searchParams: Promise.resolve({ state: "CA", list }) }));

describe("an address longer than the site ever sends", () => {
  it("is cut on the server, for every shape of list", () => {
    for (const unit of ["ivy,", "ivy\n", "a", "ﷺ", "English ivy; ", " "]) {
      const list = `Kudzu\n${unit.repeat(15000 / unit.length)}`;
      expect(sizeOf(readableList(list).list), unit).toBeLessThanOrEqual(MAX_READ_LIST);
    }
  });

  it("says that only the start was checked", async () => {
    expect(readableList("ivy,".repeat(4000)).pasted).toBe("more");
    expect(readableList("English ivy\n".repeat(1000)).pasted).toBe(1000);
    expect(await page("ivy,".repeat(4000))).toContain("I only checked the start of it");
  });

  it("leaves every list the site sends alone, with room for a retry link's longer name", () => {
    const sent = new URL(linkFor("CA", "English ivy, ".repeat(2000)), "http://x").searchParams.get("list")!;
    expect(sizeOf(sent)).toBeGreaterThan(MAX_LINK_LIST - 100);
    const retried = `${sent}\nToxicodendron diversilobum`;
    expect(readableList(sent)).toEqual({ list: sent, pasted: null });
    expect(readableList(retried)).toEqual({ list: retried, pasted: null });
  });

  it("does not call blank lines a cut list", () => {
    expect(readableList(`English ivy${"\n".repeat(9000)}Kudzu`)).toEqual({ list: "English ivy\nKudzu", pasted: null });
  });

  it("shows no stray number for a long list of nothing", async () => {
    expect(readableList("\n".repeat(9000))).toEqual({ list: "", pasted: null });
    expect(await page("\n".repeat(9000))).toMatch(/Your plants in California<\/h1>(?!\d)/);
  });

  it("does not count a form's line breaks twice", () => {
    const lines = Array.from({ length: 49 }, () => ["English ivy", ...Array.from({ length: 20 }, () => "12")]).flat();
    const typed = lines.join("\n");
    const arrived = lines.join("\r\n");
    expect(sizeOf(typed)).toBeLessThan(MAX_READ_LIST);
    expect(sizeOf(arrived)).toBeGreaterThan(MAX_READ_LIST);
    expect(readableList(arrived)).toEqual({ list: arrived, pasted: null });
  });
});

describe("retry links", () => {
  it("read the paste once, however many links the page has", () => {
    const real = nameCheckFor(loadIndex());
    let asked = 0;
    const counting = { ...real, part: (t: string) => { asked++; return real.part(t); } };
    const replace = replacerFor("ivy, sedge, maple\niris\n".repeat(20), counting);
    replace(0, "English ivy");
    const once = asked;
    expect(once).toBeGreaterThan(0);
    for (let at = 1; at < 50; at++) replace(at, "English ivy");
    expect(asked).toBe(once);
  });
});
