/**
 * "Fix my cart" and "Report this listing". Pure functions shared by the web pages and the extension card.
 * Nothing here sends anything: the report is a draft the person edits and sends themselves.
 */
import type { ListEntry, Rung, Taxon, Verdict } from "./schema";
import { dateWords, entryWords, isSeedOnly, lawLabelFor, phaseInFor, quoteLead, shownLimits } from "./copy";
import { stateEnd } from "./states";
import { officeFor } from "./offices";
import swapExclude from "./swap-exclude.json";

export type SwapPick = { symbol: string; name: string; common: string; url: string };
export type SwapsForState = Record<string, string[]>;

export const usdaUrl = (symbol: string) => `https://plants.usda.gov/plant-profile/${encodeURIComponent(symbol)}`;
/** The page a row's quoted line is on. (Not in schema.ts: importing a value from there puts all of zod in the extension.) */
export const rowQuoteUrl = (e: ListEntry): string => e.sale_quote_url ?? e.source_url;
/** False for a plant with no USDA page of its own. I gave those an id that starts with "x-" (data/audit-fixes.json). */
export const hasUsdaPage = (symbol: string): boolean => !symbol.startsWith("x-");

/** Rungs where a plant is on some list, so a swap makes sense. */
export const FLAGGED: ReadonlySet<Rung> = new Set<Rung>(["BAN", "LAW", "VAR", "REG", "ADV"]);
/** Rungs where a law list names the plant, so a report to the state makes sense. Council (advice) lists are not reported. */
export const REPORTABLE: ReadonlySet<Rung> = new Set<Rung>(["BAN", "LAW", "VAR", "REG"]);

/** Genera I never suggest planting (lib/swap-exclude.json says why), e.g. ash, which the emerald ash borer kills. */
const NEVER_SWAP: ReadonlySet<string> = new Set(Object.keys(swapExclude.genera));
const genusOf = (acceptedName: string) => acceptedName.replace(/^[×x]\s*/, "").split(" ")[0];

/** Native swaps for a flagged verdict. Only plants USDA lists as native in that state, never a plant on that state's lists, never a NEVER_SWAP genus. */
export function swapsFor(v: Verdict, swaps: SwapsForState | undefined, bySymbol: Map<string, Taxon>, listed: ReadonlySet<string> = new Set()): SwapPick[] {
  if (!v.usda_symbol || !FLAGGED.has(v.rung) || !swaps) return [];
  return (swaps[v.usda_symbol] ?? []).flatMap((sym) => {
    const t = bySymbol.get(sym);
    if (!t || !t.native_states.includes(v.state) || listed.has(sym) || NEVER_SWAP.has(genusOf(t.accepted_name))) return [];
    return [{ symbol: sym, name: t.accepted_name, common: t.common_names[0] ?? t.accepted_name, url: usdaUrl(sym) }];
  });
}

/** A line of the cart: an answered one, or one nobody has confirmed yet, which is always left alone. */
export type CartVerdict = Verdict | { input_text: string; unasked: true };
export type CartLine = { input: string; action: "keep" | "swap" | "remove" | "check"; swap: SwapPick | null; why: string };
export type FixedCart = { lines: CartLine[]; text: string; changed: number };

const swapLabel = (s: SwapPick) => (s.common.toLowerCase() === s.name.toLowerCase() ? s.name : `${cap(s.common)} (${s.name})`);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** One click: every flagged plant becomes its first native swap; plants with no swap are taken out and named at the end. */
export function fixCart(verdicts: CartVerdict[], swapsOf: (v: Verdict) => SwapPick[]): FixedCart {
  // Each flagged plant gets the first swap no earlier plant took, so the new list never has the same plant twice
  // (falls back to the first swap when every one is taken).
  const taken = verdicts.reduce<{ picks: (SwapPick | null)[]; used: ReadonlySet<string> }>((acc, v) => {
    const options = "unasked" in v || v.rung === "CT" || !FLAGGED.has(v.rung) ? [] : swapsOf(v);
    const pick = options.find((o) => !acc.used.has(o.symbol)) ?? options[0] ?? null;
    return { picks: [...acc.picks, pick], used: pick ? new Set([...acc.used, pick.symbol]) : acc.used };
  }, { picks: [], used: new Set() }).picks;
  const lines: CartLine[] = verdicts.map((v, i) => {
    if ("unasked" in v) return { input: v.input_text, action: "check", swap: null, why: "You haven't said what plant this is yet, so I left it." };
    if (v.rung === "CT") return { input: v.input_text, action: "check", swap: null, why: v.usda_symbol ? "I can't tell if the list means this native kind, so I left it." : "I couldn't tell what plant this is, so I left it." };
    if (!FLAGGED.has(v.rung)) return { input: v.input_text, action: "keep", swap: null, why: v.federal_only ? "Not on the federal list, the only one I have here." : "Not on any list I check." };
    const swap = taken[i];
    const words = v.top ? entryWords(v.top) : "";
    return swap ? { input: v.input_text, action: "swap", swap, why: words } : { input: v.input_text, action: "remove", swap: null, why: words };
  });
  const out = lines.filter((l) => l.action !== "remove").map((l) => (l.swap ? swapLabel(l.swap) : l.input));
  const removed = lines.filter((l) => l.action === "remove");
  const text = [
    ...out,
    ...(removed.length ? ["", `Taken out (no native swap in my data): ${removed.map((l) => l.input).join(", ")}`] : []),
  ].join("\n");
  return { lines, text, changed: lines.filter((l) => l.action === "swap" || l.action === "remove").length };
}

export type ReportDraft = { to: string; subject: string; body: string; officeName: string; officePage: string };

function rowLines(e: ListEntry): string[] {
  const lines = [`“${e.listed_as ?? e.list_name}” on ${e.list_name}, ${dateWords(e)}`, `Source: ${e.source_url}`];
  if (e.sale_quote) lines.push(`${quoteLead(e)}: “${e.sale_quote}”`);
  if (e.sale_quote && rowQuoteUrl(e) !== e.source_url) lines.push(`Quote from: ${rowQuoteUrl(e)}`);
  for (const l of shownLimits(e)) lines.push(`Note: ${l}`);
  return lines;
}

/** An editable email draft to the state office, with the list row quoted. "To" is blank unless docs/OFFICES.md has a checked address. */
export function reportDraft(v: Verdict, opts: { listing?: string; pageUrl?: string } = {}): ReportDraft | null {
  if (!REPORTABLE.has(v.rung) || !v.top) return null;
  // Say less when unsure: seed-law rows and lists whose limits haven't started (or aren't reconciled) get no report.
  if (isSeedOnly(v.top) || phaseInFor(v.top)) return null;
  const office = officeFor(v.state);
  const plant = v.common_name ? `${cap(v.common_name)} (${v.name})` : v.name;
  const own = lawLabelFor(v.top.state, v.top.list_name), where = own ? `in an ${own.label}` : "on a noxious weed list";
  const body = [
    "Hello,",
    "",
    `I saw a plant for sale that may be ${where} that applies in ${stateEnd(v.state)} I wanted you to know about it.`,
    "",
    `Listing: ${opts.listing ?? v.input_text}`,
    `Page: ${opts.pageUrl ?? "(paste the link here)"}`,
    `Plant I think it is: ${plant}${v.usda_symbol && hasUsdaPage(v.usda_symbol) ? `, USDA symbol ${v.usda_symbol}` : ""}`,
    "",
    `${entryWords(v.top)}:`,
    ...rowLines(v.top),
    "",
    "I'm not sure this listing breaks a rule, and you would know better than me. Thank you for checking.",
    "",
    "(your name)",
  ].join("\n");
  return {
    to: office?.email ?? "",
    subject: `Plant for sale that may be ${where}: ${v.name}`,
    body,
    officeName: office?.name ?? `${v.top.list_name}`,
    officePage: office?.page ?? v.top.source_url,
  };
}

export const mailtoFor = (d: ReportDraft) =>
  `mailto:${encodeURIComponent(d.to).replace(/%40/g, "@")}?subject=${encodeURIComponent(d.subject)}&body=${encodeURIComponent(d.body)}`;
