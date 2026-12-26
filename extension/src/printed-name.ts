/**
 * The botanical name a shop page prints for the plant it sells, and what to do when it and the title don't agree. Code reads it, no AI.
 * A page is a stranger's text, so a printed name can only do two things: name the plant when the title holds a name of that same plant,
 * or make the answer "Can't tell". It never turns into an answer about a plant the title doesn't name.
 */
import { cleanPlantName, normalizeKey } from "../../lib/clean";
import { matchName, namesKind, type NameIndex } from "../../lib/match";
import { readPage, type PageNode, type PageRead, type PageSignals } from "../../lib/pagename";
import type { Taxon } from "../../lib/schema";
import { isShopWord, isSlip, meansOtherAfter, meansOtherBefore } from "../../lib/title";
import { holdsNameOf, namesListedOther, usdaPlant, wordsOf, type Listed } from "../../lib/ai-reader/name-words";
import { GOODS } from "../../lib/ai-reader/title-says";

const QUOTE = "['‘’\"“”]";
const LATIN = /^[A-Z][a-z-]+ (?:[x×] ?)?[A-Za-z-]{3,}/;
/** A label starts its line, or follows a "|" or another label's value ("Zone: 5 Botanical Name: ..."). In the middle of a sentence it's about something else. */
const LABEL = /(?:^|[|•·;]\s*)(?:botanical|scientific|latin) name\s*:\s*(.*)$/i;
const LABEL_LATER = /^[A-Z][\w ]{0,24}:[^.]*\s(?:Botanical|Scientific|Latin) [Nn]ame\s*:\s*(.*)$/;
/** A label with no colon counts only when it is the whole line, as in a table. */
const BARE_LABEL = /^(?:botanical|scientific|latin) name$/i;
const NEXT_LABEL = /\s+(?:[A-Z][\w-]*\s+){0,2}[A-Z][\w-]*\s*:.*$/;
const NAME_CLASS = /(?:botanical|scientific|latin)(?:[-_ ]?name)?(?:$|[-_ ])/i;
const PRODUCT_LINK = /\/(?:products?|items?|p|plants?|shop|catalog)\//i;
const INLINE = new Set("A ABBR B BDI CITE EM FONT I LABEL MARK SMALL SPAN STRONG SUP SUB U".split(" "));
const SKIP = new Set("SCRIPT STYLE NOSCRIPT TEMPLATE TEXTAREA SELECT IFRAME SVG".split(" "));
/** Parts of a page that are not about the plant on sale, unless they hold the page's own title. */
const OTHER_TAGS = new Set("NAV HEADER FOOTER ARTICLE DIALOG BLOCKQUOTE".split(" "));
const OTHER_ROLES = /^(?:navigation|banner|contentinfo|dialog|menu|menubar|search|article)$/i;
const OTHER_CLASS = /(?:^|[-_\s])(?:reviews?|testimonials?|comments?|related|recommend\w*|similar|upsells?|cross-?sells?|also|recent\w*|blogs?|articles?|posts?|menus?|nav\w*|footer|header|(?:mini-?)?(?:cart|bag|basket)|quick-?(?:view|shop|buy|add)|wish-?list|drawer|modal|popup|questions?|faqs?|companions?|collections?|carousel|bundles?)(?:$|[-_\s])/i;
/** A box that may hold another product, or this one. A name in it can make the answer "Can't tell", but never fills a title in. */
const APART_CLASS = /(?:^|[-_\s])(?:cards?|sliders?|slides?|swiper\w*|tiles?|grid-?items?|suggest\w*|like|likes|love|enjoy|seen|viewed|visited|ugc|photos?|customers?|shoppers|community|compar\w*|alternatives?|swaps?|rootstocks?|parents?|promo\w*|ads?|advert\w*|sponsored|featured|trending|sellers|deals?|offers?|pairs?|pairings?)(?:$|[-_\s])/i;
const OTHER_THING_TYPE = /\/(?:Review|Product|Article|BlogPosting|Question|Comment)\b/i;
const OTHER_HEADING = /also (?:like|bought|viewed|love)|(?:might|may|you'?ll|you will) (?:like|love)|\bgoes? \w+ with|works? well with|complete (?:the|your)|\bother \w+|people (?:say|love)|shoppers|bought\b|instead\b|more (?!info|detail|about)\w+|related|recommend|similar|recent|bought together|pairs? (?:\w+ )?with|companion|compare|reviews?\b|customers?\b|comments?\b|questions?\b|blog|article|read more|learn more|(?<!\b(?:planting|planter'?s|care|growing|growers?'?|size|sizing) )guide\b|more (?:from|plants)|featured|arrivals|best ?sellers|trending|popular/i;
const OTHER_LINE = /^(?:you (?:may|might) (?:also )?(?:like|love)|(?:customers?|shoppers) (?:also|reviews?)|goes (?:great|well) with|complete the look|related (?:products|plants|items)|recently viewed|frequently bought together|pairs well with|reviews?)\b/i;
/** A heading over the product's own facts. */
const DETAILS = /^(?:(?:product|plant|botanical|quick|key|additional|more|full|growing) )?(?:details?|descriptions?|specifications?|specs?|info(?:rmation)?|facts?|characteristics|overview|profile|features)$|^at a glance$|^about (?:this|the) (?:plant|product|item|tree|shrub|vine)$/i;
/** Links a shop puts in the product's own part. Any other link there could lead to another product. */
const SERVICE_LINK = /\b(?:reviews?|ratings?|sizes?|sizing|guide|shipping|delivery|share|wishlist|care|zones?|returns?|policy|questions?|checkout|pay\w*|learn|details)\b/i;
/** A closed tab or accordion hides the product's own facts until it is opened, so hidden text there is still read. */
const OPENS = /(?:^|[-_\s])(?:tabs?|tab-?panel|accordion|collaps\w*)(?:$|[-_\s])/i;
/** Short lines a product's own part is made of. Any other short line may be the name or the heading of another product, so the part stops there. */
const FACT = /^(?:[-+~$€£(]?\s?[$€£]?\d[\d.,/ -]*(?:["”″'’%)+]|usd|gal\w*|qt|quarts?|pint|pt|inch(?:es)?|in\.?|ft\.?|feet|pots?|packs?|count|ct|plugs?|plants?|seeds?|lbs?|oz|cm|mm|m|l|liters?|stars?|left|sold|(?:in|out of) stock|available|and up|ea\w*|reviews?|ratings?)?[\s.)-]*(?:pots?|containers?|tall|each)?|(?:only \d+ |currently |now |temporarily )?(?:in|out of|low) stock.*|(?:sold|not) (?:out|available).*|(?:available|unavailable|pre-?order|back-?order|sale|new|on sale|save|you save|was|now|from|price|regular price|sale price|unit price|msrp)\b[\s:$€£\d.,%-]*|(?:usually )?(?:free |fast |live |flat |we )?ship(?:s|ping|ped)?\b.*|(?:free |local )?(?:delivery|pickup)\b.*|(?:add|added) to (?:cart|bag|basket|wish ?list)|buy (?:it )?now|(?:qty|quantity|amount|size|pot size|sku|item (?:no|number|#)|upc)\b.*|(?:pick|choose|select) (?:a|an|your|the)? ?(?:size|pot|option|quantity|color|variant|pack|state|zip).*|(?:highly |top |well )?rated\b.*|(?:notify|email) me\b.*|share|print|guaranteed?.*|(?:description|details|overview|specifications?|specs|care|plant facts|quick facts)|[-–—•*|\/\s\d.,★☆]+)$/i;
const FACT_LABEL = /^(?:(?:usda |hardiness |growing |growth |mature |plant |flower |bloom |leaf |foliage |fall |soil |light |sun |water |container |pot |common |other |botanical |scientific |latin |product |item |max(?:imum)? |average |available |deer |drought |spacing )*)(?:zones?|heights?|widths?|spread|size|sizes|light|sun|sunlight|exposure|soil|soils|moisture|water|watering|bloom|blooms?|blooming|season|time|times?|color|colou?rs?|foliage|rate|habit|form|type|family|genus|sku|price|qty|quantity|spacing|resistan(?:t|ce)|toleran(?:t|ce)|needs?|requirements?|care|names?|number|availability|maturity|hardiness|fragran(?:t|ce)|evergreen|native|attracts|uses?|age|depth|ph|category|vendor|brand|status|condition)\s*[:?]/i;
/** Words that say the lines after them may be about another plant. */
const NOT_THIS = /\b(?:confus\w*|mistak\w*|unlike|alternatives?|instead|similar|companions?|pair(?:s|ed|ing)?|rootstocks?|graft\w*|parents?|parentage|cross(?:ed)? (?:of|between|with)|next to|look[- ]?a?likes?|asked|better (?:\w+ )?than)\b/i;
const NOT_THIS_SHORT = /\b(?:other|others|another|also|too|not|try|this one|see|more|last|with)\b/i;
const LABEL_WORDS = /[|•·;\s]*(?:botanical|scientific|latin) name\s*:\s*$/i;
/** "Zone: 5 | Sun: full": each part is a fact about a plant on sale. */
const isFact = (text: string): boolean => text.length < SHORT_LINE * 2 && text.split(/[|•·;]/).map((t) => t.trim()).every((t) => FACT.test(t) || FACT_LABEL.test(t));
/** Does the product's own part go on after this line? */
const staysOwn = (text: string): boolean => {
  if (NOT_THIS.test(text)) return false;
  return text.length >= SHORT_LINE || FACT.test(text) || FACT_LABEL.test(text) || (/^[A-Z][^.!?]*[a-z] [^.!?]*[.!]$/.test(text) && !NOT_THIS_SHORT.test(text)); // a short sentence about the plant
};
const OWN_LINES = 25, SHORT_LINE = 60;
const MAX_NAMES = 40, MAX_LINES = 20_000, MAX_DEPTH = 400, MAX_LINE = 300, MAX_VALUE = 100, NEAR_TITLE = 3;

const tagOf = (n: PageNode): string => (n.tagName ?? "").toUpperCase();
const attr = (n: PageNode, name: string): string => n.getAttribute?.(name) ?? "";
const squash = (t: string): string => t.replace(/\p{Cf}/gu, "").replace(/\s+/g, " ").trim();

/** Class names like "relatedProducts" as separate words. */
const words = (n: PageNode): string => `${attr(n, "class")} ${attr(n, "id")}`.replace(/([a-z])([A-Z])/g, "$1-$2");
const opens = (n: PageNode): boolean => tagOf(n) === "DETAILS" || attr(n, "role") === "tabpanel" || OPENS.test(words(n));
/** Text the shopper can't see: a quick view or a cart that isn't open. */
function hidden(n: PageNode & { checkVisibility?: (o?: object) => boolean }): boolean {
  if (n.getAttribute?.("hidden") != null || attr(n, "aria-hidden") === "true" || /(?:display\s*:\s*none|visibility\s*:\s*hidden)/i.test(attr(n, "style"))) return true;
  return typeof n.checkVisibility === "function" && !n.checkVisibility({ visibilityProperty: true }) && !/display\s*:\s*contents/i.test(attr(n, "style"));
}

const MIN_CONTRAST = 40;
const rgba = (color: string): number[] => { const n = (color.match(/[\d.]+/g) ?? []).map(Number); return [n[0] ?? 0, n[1] ?? 0, n[2] ?? 0, n[3] ?? 1]; };
/** Text that is on the page but can't be seen: clear, tiny, off the screen, or the color of what is behind it. Only a browser can say. A closed tab doesn't count, see `OPENS`. */
export function unseen(at: PageNode): boolean {
  const look = (globalThis as { getComputedStyle?: (n: unknown) => CSSStyleDeclaration }).getComputedStyle;
  if (typeof look !== "function") return false;
  const first = at as unknown as Element, own = look(first), text = rgba(own.color);
  if (parseFloat(own.fontSize) < 2 || text[3] < 0.1) return true;
  let behind: number[] | null = null, pictures = false;
  for (let n: Element | null = first; n; n = n.parentElement) {
    if (opens(n as unknown as PageNode)) return false;
    const s = look(n), box = n.getBoundingClientRect(), clipped = s.overflow !== "visible" || s.clipPath !== "none" || s.clip !== "auto";
    if (Number(s.opacity) < 0.1 || (clipped && s.display !== "contents" && (box.width <= 1 || box.height <= 1))) return true;
    if (box.width && (box.right + (globalThis.scrollX || 0) <= 0 || box.bottom + (globalThis.scrollY || 0) <= 0)) return true;
    pictures ||= !behind && s.backgroundImage !== "none";
    const back = rgba(s.backgroundColor);
    if (!behind && back[3] > 0.5) behind = back;
  }
  behind ??= [255, 255, 255, 1];
  return !pictures && Math.abs(text[0] - behind[0]) + Math.abs(text[1] - behind[1]) + Math.abs(text[2] - behind[2]) < MIN_CONTRAST;
}

/** `level`: the size of the heading the line is in, or 0. `at`: where its last words stand. `apart`: it is in a box that may be about another product. */
interface Line { text: string; other: boolean; named: boolean; linked: boolean; level: number; at: PageNode | null; apart: boolean }

/** The page's lines after its first h1. `other` is true for a line in a part about something else. */
function linesAfterTitle(root: PageNode): Line[] {
  const holdsTitle = new Set<PageNode>();
  const find = (n: PageNode, depth: number): boolean => {
    if (depth > MAX_DEPTH || SKIP.has(tagOf(n)) || (!any && hidden(n))) return false;
    if (tagOf(n) === "H1") { holdsTitle.add(n); return true; }
    for (let i = 0; i < n.childNodes.length; i++) if (find(n.childNodes[i], depth + 1)) { holdsTitle.add(n); return true; }
    return false;
  };
  let any = false;
  if (!find(root, 0)) { any = true; if (!find(root, 0)) return []; } // a heading the shopper can see comes first

  const lines: Line[] = [];
  const blank = (): Line => ({ text: "", other: false, named: false, linked: false, level: 0, at: null, apart: false });
  let line = blank(), started = false, otherLevel = 0;
  const end = () => {
    const text = squash(line.text);
    if (text && started) {
      if (OTHER_LINE.test(text) && text.length < SHORT_LINE) otherLevel ||= 2;
      lines.push({ ...line, text: text.slice(0, MAX_LINE), other: line.other || otherLevel > 0 });
    }
    line = blank();
  };
  const linksToProduct = (n: PageNode, depth = 0): boolean => {
    if (tagOf(n) === "A" && PRODUCT_LINK.test(attr(n, "href"))) return true;
    if (depth < MAX_DEPTH) for (let i = 0; i < n.childNodes.length; i++) if (linksToProduct(n.childNodes[i], depth + 1)) return true;
    return false;
  };
  const aboutOther = (n: PageNode): boolean => OTHER_TAGS.has(tagOf(n)) || OTHER_ROLES.test(attr(n, "role")) || OTHER_CLASS.test(words(n))
    || OTHER_THING_TYPE.test(attr(n, "itemtype")) || /review/i.test(attr(n, "itemprop"));
  const walk = (n: PageNode, other: boolean, named: boolean, linked: boolean, inHeading: number, inTab: boolean, apart: boolean, depth: number) => {
    for (let i = 0; i < n.childNodes.length && lines.length < MAX_LINES; i++) {
      const c = n.childNodes[i], tag = tagOf(c);
      if (c.nodeType === 3) {
        const text = c.textContent ?? "";
        if (started && text.trim()) line = { text: `${line.text} ${text}`, other: line.other || other, named: line.named || named, linked: line.linked || linked, level: line.level || inHeading, at: n, apart: line.apart || apart };
        continue;
      }
      if (c.nodeType !== 1 || SKIP.has(tag) || depth > MAX_DEPTH) continue;
      const title = holdsTitle.has(c);
      const tab = inTab || opens(c);
      if (started && !title && !tab && hidden(c)) continue;
      if (tag === "H1" && title) { end(); started = true; otherLevel = 0; continue; } // the title itself is read elsewhere
      const inline = INLINE.has(tag);
      if (!inline) end();
      const level = /^H[1-6]$/.test(tag) ? Number(tag[1]) : 0;
      if (level && started) {
        // "You may also like" covers everything under it, up to a heading as big as itself. A second h1 is another page's title.
        if (level === 1 || OTHER_HEADING.test(c.textContent ?? "")) otherLevel = otherLevel ? Math.min(otherLevel, level) : level;
        else if (otherLevel && level <= otherLevel) otherLevel = 0;
      }
      // A part outside the title's own boxes that links to a product is a list of other products.
      const outside = holdsTitle.has(n) && !title && started && linksToProduct(c);
      walk(c, other || (!title && (aboutOther(c) || outside)), named || NAME_CLASS.test(`${attr(c, "class")} ${attr(c, "itemprop")}`), linked || tag === "A", level || inHeading, tab, apart || (!title && ((tag === "ASIDE" && !tab) || APART_CLASS.test(words(c)))), depth + 1);
      if (!inline) end();
    }
  };
  walk(root, false, false, false, 0, false, false, 0);
  end();
  return lines;
}

/** A label without its old names in parentheses (but "(subsp. americanus)" stays) and without anything after the quoted variety. */
const tidyName = (name: string): string => cleanPlantName(name.replace(/\([^)]*\)/g, (m) => (/^\(\s*(?:subsp|ssp|sub-?species|var)\b/i.test(m) ? m : " "))
  .replace(/\bsyn\.?\s+[A-Z][a-z-]+ [a-z-]+/g, " ").replace(new RegExp(`(\\s${QUOTE}[^'‘’"“”]+${QUOTE}).*$`), "$1"));
/** "HEDERA HELIX" and "hedera helix" as "Hedera helix", when that is a plant. */
function latinCase(text: string, index: NameIndex): string {
  if (LATIN.test(text) && /^\S+ (?:[x×] ?)?[a-z]/.test(text)) return text;
  const m = /^([a-z-]+) ((?:[x×] ?)?[a-z-]{3,})(.*)$/i.exec(text);
  if (!m) return text;
  const name = `${m[1][0].toUpperCase()}${m[1].slice(1).toLowerCase()} ${m[2].toLowerCase()}`;
  return usdaPlant(name, index) ? name + m[3] : text;
}

/** `own`: printed where the product itself is described, so it can say more than the title does. Any other name can only make the answer "Can't tell". */
export interface Printed { name: string; own: boolean }

/** Every botanical name printed for the plant on sale: a "Botanical Name:" line, a part of the page marked as one, or a line of its own right under the title. */
export function printedNames(root: PageNode, index: NameIndex): Printed[] {
  const lines = linesAfterTitle(root), found: Printed[] = [], plants = new Set<string>();
  // The product's own part starts at the title. It stops at a heading, a link or a plant's name, because another product may start there,
  // and starts again at a heading like "Details".
  let own = true, stoppedBy = 0, since = 0, value = -1;
  const stop = (level: number) => { if (own) { own = false; stoppedBy = level; } else stoppedBy = Math.min(stoppedBy, level); };
  const latin = (raw: string): string | null => {
    const name = latinCase(raw.replace(NEXT_LABEL, "").replace(/\.\s+[A-Z][a-z]+ .*$/, "").trim(), index);
    return name.length <= MAX_VALUE && LATIN.test(name) ? name : null;
  };
  const take = (raw: string, { at, apart }: Line, lead = ""): void => {
    const name = latin(raw), old = found.find((f) => f.name === name), mine = own && !apart && (!lead || isFact(lead)) && name !== null && !old?.own && !(at && unseen(at));
    if (old) old.own ||= mine;
    // Past the limit only a plant not seen yet counts, so forty varieties of one plant can't hide a second plant.
    else if (name && (found.length < MAX_NAMES || !plants.has(binomial(name)))) { found.push({ name, own: mine }); plants.add(binomial(name)); }
  };
  for (const [i, line] of lines.entries()) {
    const { text, other, named, linked, level } = line;
    if (other && level && OTHER_HEADING.test(text)) stop(level - 1); // "Details" under "Related" may be about the related plant
    if (i === value || other) continue; // the value of the label above it, or another product's part
    if (found.length >= MAX_NAMES && plants.size > 1) break; // "several plants" already
    if (own && i - since > OWN_LINES) stop(2);
    const bare = BARE_LABEL.test(text), label = bare ? null : LABEL.exec(text) ?? LABEL_LATER.exec(text), said = bare ? "" : label?.[1];
    if (bare || said !== undefined) {
      if (said) take(said, line, text.slice(0, text.length - said.length).replace(LABEL_WORDS, "").trim());
      else if (lines[i + 1] && !lines[i + 1].other) { value = i + 1; take(lines[value].text.replace(/^:\s*/, ""), lines[value]); }
      continue;
    }
    if (!linked && (named || i < NEAR_TITLE) && text.length <= MAX_VALUE) {
      const name = latinCase(text, index);
      if (usdaPlant(tidyName(name).split(new RegExp(QUOTE))[0], index)) { take(name, line); continue; }
    }
    if (level) { if (!DETAILS.test(text.replace(/[:\s]+$/, ""))) stop(level); else if (!own && level <= stoppedBy) { own = true; since = i; } }
    else if (own && !(text.length < SHORT_LINE && linked && SERVICE_LINK.test(text)) && ((linked && text.length < SHORT_LINE) || !staysOwn(text) || (text.length < SHORT_LINE && namesAPlant(text, index)))) stop(2);
  }
  return found;
}
const namesAPlant = (text: string, index: NameIndex): boolean => { const { usda_symbol, candidates = [] } = matchName(text, index, { suggest: false }); return usda_symbol !== null || candidates.length > 0; };

export interface Clash { why: "differ" | "several"; plants: string[] }
/** `clash`: the page names more than one plant, so the answer is "Can't tell". The title's own plant always comes first, so its warning is never lost. */
export interface ShopRead extends PageRead { clash?: Clash; printed?: string[] }

/** Is this printed name the plant? A name my data doesn't have still agrees when only the genus is spelled one letter off ("Buddleia davidii"), or it stops at the genus. */
export function namesThis(printed: string, plant: Taxon, index: NameIndex): boolean {
  const label = tidyName(printed), symbol = matchName(label, index, { suggest: false }).usda_symbol;
  if (symbol) return symbol === plant.usda_symbol;
  const [genus, word] = binomial(label).split(" "), cross = / [x×] |\b[x×] ?[A-Z]/.test(label);
  return !cross && [plant.accepted_name, ...plant.synonyms].map(binomial).some((n) => { const [g, w] = n.split(" "); return (w === word && nearSpelling(genus, g)) || (g === genus && /^(?:spp?|species|hybrids?|cultivars?)$/.test(word)); });
}

/** Does the heading name some plant, even one I can't read? A shop's own name ("Green Acres") doesn't. */
const holdsPlantWord = (text: string, index: NameIndex): boolean => normalizeKey(text).split(" ").some((w) => index.plantWords.has(w) || index.plantWords.has(w.replace(/s$/, "")) || index.species.has(w));
/** Is every word of one text in the other? "English Ivy" and "English Ivy, 1 gal, Green Acres". */
const sameWords = (a: string, b: string): boolean => {
  const [x, y] = [a, b].map((t) => normalizeKey(t).split(" ").filter((w) => w && !isShopWord(w))), within = (p: string[], q: string[]) => p.every((w) => q.includes(w));
  return within(x, y) || within(y, x);
};

/**
 * The page's data for search engines can be about another product than the heading the shopper reads. `other`: the plant that data names when the heading
 * names a different one. A heading that names a plant I can't read is the title then. A heading with no plant in it (a shop's name) says nothing.
 */
function titleOf(s: PageSignals, index: NameIndex): { signals: PageSignals; other: string | null } {
  const one = (part: Partial<PageSignals>) => { const r = readPage({ jsonLd: [], ogTitle: null, h1: null, ...part, labelled: null }, index); return r && { name: r.name, symbol: matchName(r.name, index, { suggest: false }).usda_symbol }; };
  const all = one(s), shown = one({ h1: s.h1 }) ?? one({ ogTitle: s.ogTitle });
  if (!all?.symbol || !shown || shown.symbol === all.symbol) return { signals: s, other: null };
  const heading: PageSignals = { jsonLd: [], ogTitle: s.h1 && one({ h1: s.h1 }) ? null : s.ogTitle, h1: s.h1 };
  if (shown.symbol) return { signals: heading, other: index.bySymbol.get(all.symbol)?.accepted_name ?? all.name };
  return holdsPlantWord(shown.name, index) && !sameWords(shown.name, all.name) ? { signals: heading, other: null } : { signals: s, other: null };
}

/** Words that mean another kind of the plant, one a list may leave out. Never read as just a variety's name. */
const OTHER_KIND = /^(?:native|american|sterile|seedless|noninvasive)$/;
const JOINS = /[&+/]|\b(?:and|or|with|plus|vs|versus|spp?)\b/i;
const MAX_EXTRA_WORDS = 4;

/** One letter off, like "Buddleia" for "Buddleja". "Fatsia" and "Lonicera" are two plants that only share a species word. */
const nearSpelling = (typed: string, right: string): boolean => typed === right || isSlip(typed, right)
  || (typed.length === right.length && typed[0] === right[0] && [...typed].filter((c, i) => c !== right[i]).length === 1);
const binomial = (name: string): string => normalizeKey(name).replace(/ ?[x×] ?/, " ").split(" ").slice(0, 2).join(" ");
/** Every plant one printed value names. "Hedera helix, Lobelia cardinalis" names two. */
function plantsIn(value: string, index: NameIndex): string[] {
  const parts = tidyName(value).replace(new RegExp(`${QUOTE}[^'‘’"“”]*${QUOTE}`, "g"), " ").match(/[A-Z][a-z-]+ (?:[x×] ?)?[a-z-]{3,}/g) ?? [];
  return parts.flatMap((p) => usdaPlant(p, index)?.usda_symbol ?? []);
}

/** The title's words that are not in a name of this plant, or null when they may mean another plant, another kind of it, or a thing. */
function extraWords(title: string, plant: Taxon, index: NameIndex): string | null {
  const own = new Set([plant.accepted_name, ...plant.synonyms, ...plant.common_names].flatMap(wordsOf));
  const extra = cleanPlantName(title).split(" ").filter((w) => normalizeKey(w) && !isShopWord(w) && !wordsOf(w).every((p) => own.has(p)));
  const keys = extra.flatMap((w) => normalizeKey(w).split(" ")), typed = normalizeKey(title).split(" ");
  const genera = keys.some((k) => index.species.has(k)), otherPlant = keys.some((k) => index.plantWords.has(k) || index.plantWords.has(k.replace(/s$/, "")));
  if (GOODS.test(title) || JOINS.test(title) || meansOtherBefore(title) || meansOtherAfter(title) || genera || otherPlant) return null;
  return typed.some((w) => OTHER_KIND.test(w)) || extra.length > MAX_EXTRA_WORDS ? null : extra.join(" ").replace(new RegExp(QUOTE, "g"), "");
}

/**
 * The printed botanical name comes first, then the title.
 * - several plants printed, or a printed plant that isn't the title's: "Can't tell", with the names;
 * - the same plant: that plant, with the variety the title gives, or else the one variety the product's own part of the page gives;
 * - a title I can't read alone: the plant printed in the product's own part, if the title holds a name of it and nothing that points to
 *   another plant. The title's other words go along as the variety, because a law can leave a variety out;
 * - nothing printed: the title alone, as before.
 */
export function readShopPage(page: PageSignals, printed: Printed[], index: NameIndex, listed: Listed): ShopRead | null {
  const { signals: s, other } = titleOf(page, index);
  const alone = readPage({ ...s, labelled: null }, index);
  if (!alone || (!printed.length && !other)) return alone;
  const find = (name: string) => matchName(name, index, { suggest: false }), symbolOf = (name: string) => find(name).usda_symbol;
  const nameOf = (symbol: string | null, words: string): string => (symbol ? index.bySymbol.get(symbol)?.accepted_name : undefined) ?? LATIN.exec(words)?.[0] ?? words;
  if (other) {
    const plants = [nameOf(symbolOf(alone.name), alone.name), other, ...printed.map((p) => { const tidy = tidyName(p.name); return nameOf(symbolOf(tidy), tidy); })];
    return { ...alone, clash: { why: "several", plants: [...new Set(plants)] } };
  }
  const first = printed.find((p) => p.own) ?? printed[0], label = tidyName(first.name), symbol = symbolOf(label), titleMatch = find(alone.name), titlePlant = titleMatch.usda_symbol;

  const kinds = new Map(printed.map((p) => { const tidy = tidyName(p.name), at = symbolOf(tidy); return [at ?? binomial(tidy), nameOf(at, tidy)] as const; }));
  const inside = new Set(printed.flatMap((p) => plantsIn(p.name, index)));
  if (kinds.size > 1 || inside.size > 1) {
    const onPage = kinds.size > 1 ? [...kinds.values()] : [...inside].map((at) => nameOf(at, "")), title = titlePlant ? [nameOf(titlePlant, "")] : [];
    return { ...alone, clash: { why: "several", plants: [...new Set([...title, ...onPage])] } };
  }
  if (titlePlant) {
    const own = index.bySymbol.get(titlePlant)!;
    if (!namesThis(first.name, own, index)) return { ...alone, clash: { why: "differ", plants: [own.accepted_name, nameOf(symbol, label)] } };
    const varieties = new Set(printed.map((p) => normalizeKey(tidyName(p.name))).filter((k) => k !== binomial(k)));
    const m = symbol && first.own && varieties.size < 2 ? find(label) : null;
    return m && (m.cultivar_text || m.variety_text) && !titleMatch.cultivar_text && !titleMatch.variety_text ? { name: label, from: "label" } : alone;
  }
  if (!first.own) return alone;
  const old = readPage({ ...s, labelled: first.name }, index)!;
  if (old.from !== "title" || symbolOf(old.name)) return old;
  const plant = symbol ? index.bySymbol.get(symbol) : undefined, title = s.h1 && squash(s.h1) ? squash(s.h1) : alone.name;
  if (!plant || namesKind(label) || !holdsNameOf(alone.name, plant, index) || [alone.name, title].some((t) => namesListedOther(t, plant, index, listed))) return alone;
  const extra = extraWords(alone.name, plant, index);
  if (extra === null) return alone;
  const hasVariety = new RegExp(QUOTE).test(label), read = extra && !hasVariety ? `${label} '${extra}'` : label;
  // A printed variety that isn't the title's extra words could be another variety, so then I can't tell.
  if (extra && hasVariety && !wordsOf(extra).every((w) => wordsOf(label).includes(w))) return alone;
  return symbolOf(read) === symbol ? { name: read, from: extra && !hasVariety ? "both" : "label" } : alone;
}
