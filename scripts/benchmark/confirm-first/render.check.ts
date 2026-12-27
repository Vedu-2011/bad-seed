/**
 * Draws the real result page and the real extension card for every title and reads them the way a shopper would. score.mjs runs this; it isn't part of `npm test`.
 * RENDER_TITLES is a private file with a list of titles, RENDER_OUT the file for the counts. Titles never reach the screen or the counts, so failures say a number, never a title.
 */
import fs from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import Result from "../../../app/result/page";
import { checkList } from "../../../lib/check";
import { YES, yesFor } from "../../../lib/confirm";
import { loadSwaps } from "../../../lib/data";
import { compactBundle } from "../../../lib/ext-bundle";
import { nameOnlyFor } from "../../../lib/match";
import { DataBundle } from "../../../lib/schema";
import { ANSWER, cards, shop, text } from "../../../tests/shop-page";

const read = (f: string) => JSON.parse(fs.readFileSync(f, "utf8")), raw = DataBundle.parse(read("public-data/live/bundle.json"));
const compact = JSON.stringify(compactBundle({ ...raw, name_only: nameOnlyFor(raw, read("public-data/live/names_other.json")) }, loadSwaps()));
vi.mock("../../../extension/bundle.json", () => ({ default: compact }));

const titles: string[] = read(process.env.RENDER_TITLES!), STATE = "CA";
const page = async (list: string, ok: string[] = []) => renderToStaticMarkup(await Result({ searchParams: Promise.resolve({ state: STATE, list, ok }) }));
/** What the scored version said when it answered a printed scientific name with no question. No card says it now, so any answer counts as one nobody asked for. */
const SCIENTIFIC_NOTE = "The full scientific name is written there, so I didn't have to ask.";
/** The card's words without the shop's own title, which may say "invasive" itself. */
const without = (seen: string, title: string) => [title, ...title.split(/[,;]/)].map((t) => t.trim()).filter(Boolean).reduce((s, t) => s.replaceAll(t, " "), seen);
/** `titles` goes up only once a title was really drawn. */
type Count = { titles: number; with_an_answer: number; answer_says_scientific_name: number; answer_without_a_yes_or_scientific_name: number; questions: number; answered_after_a_yes: number };
const blank = (): Count => ({ titles: 0, with_an_answer: 0, answer_says_scientific_name: 0, answer_without_a_yes_or_scientific_name: 0, questions: 0, answered_after_a_yes: 0 });
const paste = blank(), extension = blank();

function note(c: Count, seen: string[]) {
  const answers = seen.filter((s) => ANSWER.test(s)), bare = answers.filter((s) => !s.includes(SCIENTIFIC_NOTE));
  c.titles += 1;
  c.with_an_answer += answers.length ? 1 : 0;
  c.answer_says_scientific_name += answers.length && !bare.length ? 1 : 0;
  c.answer_without_a_yes_or_scientific_name += bare.length ? 1 : 0;
}

it("the result page", async () => {
  for (const title of titles) {
    const html = await page(title), seen = cards(html).map((c) => without(text(c), title));
    if (/Fix my cart|Report this/.test(text(html)) && !seen.some((s) => ANSWER.test(s))) seen.push("Fix my cart");
    note(paste, seen);
    const asked = checkList(title, STATE).items.flatMap((i) => (i.reading?.kind === "ask" ? [yesFor(i.text, i.reading.best.symbol)] : []));
    if (!asked.length) continue;
    paste.questions += 1;
    if (cards(await page(title, asked)).filter((c) => ANSWER.test(without(text(c), title))).length >= asked.length) paste.answered_after_a_yes += 1;
  }
}, 600_000);

it("the extension's card", async () => {
  for (const title of titles) {
    const body = await shop(title, STATE);
    note(extension, [without(body.all(), title)]);
    const yes = body.every().find((n) => n.tagName === "button" && n.all() === YES);
    if (yes) {
      extension.questions += 1;
      yes.click();
      if (ANSWER.test(without(body.all(), title))) extension.answered_after_a_yes += 1;
    }
    vi.unstubAllGlobals();
    vi.resetModules();
  }
}, 600_000);

it("saves the counts, only if every title was drawn in both places and every yes led to an answer", () => {
  expect([paste.titles, extension.titles]).toEqual([titles.length, titles.length]);
  expect([paste.answered_after_a_yes, extension.answered_after_a_yes]).toEqual([paste.questions, extension.questions]);
  fs.writeFileSync(process.env.RENDER_OUT!, JSON.stringify({ paste, extension }));
});
