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
import { holdsNameOf, namesListedOther, nameWords, ORDINARY, usdaPlant, wordsOf, type Listed } from "../../lib/ai-reader/name-words";
import { GOODS, OTHER_THING } from "../../lib/ai-reader/title-says";
import { THING } from "./things";

const QUOTE = "['‘’\"“”]";
const LATIN = /^[A-Z][a-z-]+ (?:[x×] ?)?[A-Za-z-]{3,}/;
/** A label starts its line, or follows a "|" or another label's value ("Zone: 5 Botanical Name: ..."). In the middle of a sentence it's about something else. */
const LABEL = /(?:^[^\p{L}\p{N}]*|[|•·;,]\s*|[.!?]\s+)(?:(?:(?:plant|full)[ /&-]+)?(?:botanical|botanic|scientific|latin|binomial)(?:\s*(?:[/&-]|or|and)?\s*(?:botanical|botanic|scientific|latin|binomial))* names?(?:\s*\([^)]{0,20}\)|\s*\?)?|botanical|botanic|scientific|latin)\s*(?::|\s[-–—]\s)\s*(.*)$/iu;
/** "Species: Acer rubrum". It counts only when a plant follows. */
const SPECIES = /(?:^[^\p{L}\p{N}]*|[|•·;,]\s*)(?:plant )?species(?: names?)?\s*(?::|\s[-–—]\s)\s*(.*)$/iu;
/** A label in one word or two that fills its line ("Species", "Botanical / Common"). It counts only when a Latin name follows, and only to say "Can't tell". */
const SHORT_LABEL = /^[^\p{L}\p{N}]*(?:plant |the )?(?:genus(?:,? (?:and|&) |\s*[/&+]\s*))?(?:species|botanical|botanic|scientific|latin|binomial|tax(?:on|onomy))(?:\s*[/|&]\s*[\p{L} ]{3,24})?(?: names?)?[\s:?]*$/iu;
/** "Genus" and "Species" in rows of their own. */
const GENUS_ROW = /^(?:plant )?genus(?: name)?\s*:?\s*([A-Za-z-]{3,})?$/i, SPECIES_ROW = /^(?:plant )?species(?: name| epithet)?\s*:?\s*([a-z-]{3,})?$/i;
/** Both in one line, in either order: "Genus: Acer | Species: platanoides". */
const GENUS_IN = /\bgenus(?: name)?\s*[:=–—-]\s*([a-z-]{3,})/i, SPECIES_IN = /\bspecies(?: name| epithet)?\s*[:=–—-]\s*([a-z-]{3,})/i;
/** A label with no colon and its value in one line ("Botanical Name Acer rubrum"). It counts only when a plant follows. */
const LABEL_NO_COLON = /^[^\p{L}\p{N}]*(?:botanical|botanic|scientific|latin) names?\s+([A-Za-z][a-z-]+ .*)$/iu;
const LABEL_LATER = /^[A-Z][\w ]{0,24}:[^.]*\s(?:Botanical|Scientific|Latin) [Nn]ame\s*:\s*(.*)$/;
/** A label with no colon counts only when it is the whole line, as in a table. */
const BARE_LABEL = /^[^\p{L}\p{N}]*(?:plant )?(?:botanical|botanic|scientific|latin)(?:\s*(?:[/&-]|or|and)?\s*(?:botanical|botanic|scientific|latin))* names?(?:\s*\([^)]{0,20}\)|\s*\?)?$/iu;
/** A label in other words, or further along its line: "Quick Facts Botanical Name:", "Common Name (Botanical Name):", "Genus/Species:", "Plant Name =". Counts only when a Latin name of a plant follows, and only to say "Can't tell". */
const LOOSE_LABEL = /(?:\b(?:botanical|botanic|bot\.?|scientific|sci\.?|latin|binomial|taxonomic)(?: names?)?(?: (?:of|for) (?:the |this )?[a-z]+)?|^[^:=]{1,40}?)[^\p{L}\p{N}:=]{0,4}\s*[:=]\s*(.*)$/iu;
const NEXT_LABEL = /\s+(?:[A-Z][\w-]*\s+){0,2}[A-Z][\w-]*\s*:.*$/;
const NAME_CLASS = /(?:botanical|scientific|latin)(?:[-_ ]?name)?(?:$|[-_ ])/i;
const PRODUCT_LINK = /\/(?:products?|items?|p|plants?|shop|catalog)\//i;
const INLINE = new Set("A ABBR B BDI CITE EM FONT I LABEL MARK SMALL SPAN STRONG SUP SUB U".split(" "));
/** Tags that start a line of their own on the screen. Any other one (a <wbr>, a shop's own tag) can stand in the middle of a word. */
const BLOCK = new Set("ADDRESS ARTICLE ASIDE BLOCKQUOTE BODY BR BUTTON CAPTION CENTER DD DETAILS DIALOG DIV DL DT FIELDSET FIGCAPTION FIGURE FOOTER FORM H1 H2 H3 H4 H5 H6 HEADER HR IMG INPUT LEGEND LI MAIN MENU NAV OL P PRE SECTION SELECT SUMMARY TABLE TBODY TD TFOOT TH THEAD TR UL".split(" "));
const SKIP = new Set("SCRIPT STYLE NOSCRIPT TEMPLATE TEXTAREA SELECT IFRAME SVG".split(" "));
/** Parts of a page that are not about the plant on sale, unless they hold the page's own title. */
const OTHER_TAGS = new Set("NAV HEADER FOOTER ARTICLE DIALOG BLOCKQUOTE".split(" "));
const OTHER_ROLES = /^(?:navigation|banner|contentinfo|dialog|menu|menubar|search|article)$/i;
const OTHER_CLASS = /(?:^|[-_\s])(?:reviews?|testimonials?|comments?|related|recommend\w*|similar|upsells?|cross-?sells?|also|recent\w*|blogs?|articles?|posts?|menus?|nav\w*|footer|header|(?:mini-?)?(?:cart|bag|basket)|quick-?(?:view|shop|buy|add)|wish-?list|drawer|modal|popup|questions?|faqs?|companions?|collections?|carousel|bundles?)(?:$|[-_\s])/i;
/** A box that may hold another product, or this one. A name in it can make the answer "Can't tell", but never fills a title in. */
const APART_CLASS = /(?:^|[-_\s])(?:cards?|sliders?|slides?|swiper\w*|tiles?|grid-?items?|suggest\w*|like|likes|love|enjoy|seen|viewed|visited|ugc|photos?|customers?|shoppers|community|compar\w*|alternatives?|swaps?|rootstocks?|parents?|promo\w*|ads?|advert\w*|sponsored|featured|trending|sellers|deals?|offers?|pairs?|pairings?)(?:$|[-_\s])/i;
const OTHER_THING_TYPE = /\/(?:Review|Product|Article|BlogPosting|Question|Comment)\b/i, SPEECH_TYPE = /\/(?:Review|Question|Comment)\b/i;
const OTHER_HEADING = /also (?:like|bought|viewed|love)|(?:might|may|you'?ll|you will) (?:like|love)|\bgoes? \w+ with|works? well with|complete (?:the|your)|\bother \w+|people (?:say|love)|shoppers|bought\b|instead\b|more (?!info|detail|about)\w+|related|recommend|similar|recent|bought together|pairs? (?:\w+ )?with|companion|compare|reviews?\b|customers?\b|comments?\b|questions?\b|blog|article|read more|learn more|(?<!\b(?:planting|planter'?s|care|growing|growers?'?|size|sizing) )guide\b|more (?:from|plants)|featured|arrivals|best ?sellers|trending|popular/i;
/** A heading that can stand over this product's own facts too: "Why you'll love it", "Learn more", "Plant guide". What is under it is read, but only to say "Can't tell". */
const SOFT_HEADING = /\b(?:why|reasons?)\b.*\blove\b|you'?ll love (?:it|this)\b|^(?:read|learn|see|know) more\b|\bmore (?:info\w*|details?|about)\b|\bguide\b|\bso popular\b|\bdetails$|makes (?:it|this)\b/i;
const OTHER_LINE = /^(?:you (?:may|might) (?:also )?(?:like|love)|(?:customers?|shoppers) (?:also|reviews?)|goes (?:great|well) with|complete the look|related (?:products|plants|items)|recently viewed|frequently bought together|pairs well with)\b/i;
/** A heading over the product's own facts. */
const DETAILS = /^(?:(?:product|plant|botanical|quick|key|additional|more|full|growing) )?(?:details?|descriptions?|specifications?|specs?|info(?:rmation)?|facts?|characteristics|overview|profile|features)$|^at a glance$|^about (?:this|the) (?:plant|product|item|tree|shrub|vine)$/i;
/** Links a shop puts in the product's own part. Any other link there could lead to another product. */
const SERVICE_LINK = /\b(?:reviews?|ratings?|sizes?|sizing|guide|shipping|delivery|share|wishlist|care|zones?|returns?|policy|questions?|checkout|pay\w*|learn|details)\b/i;
/** A closed tab or accordion hides the product's own facts until it is opened, so hidden text there is still read. */
const OPENS = /(?:^|[-_\s])(?:tabs?|tab-?panel|accordion|collaps\w*)(?:$|[-_\s])/i;
/** Other closed boxes that may hold the product's facts, or a menu. What they hide is read only to say "Can't tell". */
const TOGGLES = /(?:^|[-_\s])(?:toggl\w*|expand\w*|(?:show|read|see|view)-?more|disclosure|dropdown-?content)(?:$|[-_\s])/i;
/** A price and nothing else. A second one, or one after the cart button, belongs to the next product. */
const PRICE_LINE = /^(?:(?:from|now|was|only|sale|price)[\s:]*)?[$€£]\s?\d[\d.,]*$/i;
/** Links that only change this product: its size or its color. */
const SAME_PAGE = /^(?:#|mailto:|tel:|sms:|javascript:|data:|blob:)/i, PICTURE_FILE = /\.(?:jpe?g|png|webp|gif|avif|svg|pdf)(?:$|[?#])/i;
/** Short lines a product's own part is made of. Any other short line may be the name or the heading of another product, so the part stops there. */
const FACT = /^(?:[-+~$€£(]?\s?[$€£]?\d[\d.,/ -]*(?:["”″'’%)+]|usd|gal\w*|qt|quarts?|pint|pt|inch(?:es)?|in\.?|ft\.?|feet|pots?|packs?|count|ct|plugs?|plants?|seeds?|lbs?|oz|cm|mm|m|l|liters?|stars?|left|sold|(?:in|out of) stock|available|and up|ea\w*|reviews?|ratings?)?[\s.)-]*(?:pots?|containers?|tall|each)?|(?:only \d+ |currently |now |temporarily )?(?:in|out of|low) stock.*|(?:sold|not) (?:out|available).*|(?:available|unavailable|pre-?order|back-?order|sale|new|on sale|save|you save|was|now|from|price|regular price|sale price|unit price|msrp)\b[\s:$€£\d.,%-]*|(?:add|added) to (?:cart|bag|basket|wish ?list)|buy (?:it )?now|(?:qty|quantity|amount|size|pot size|sku|item (?:no|number|#)|upc)\b.*|(?:pick|choose|select) (?:a|an|your|the)? ?(?:size|pot|option|quantity|color|variant|pack|state|zip).*|(?:highly |top |well )?rated\b.*|share|print|guaranteed?.*|(?:description|details|overview|specifications?|specs|care|plant facts|quick facts)|[-–—•*|\/\s\d.,★☆]+)$/i;
const FACT_LABEL = /^(?:(?:usda |hardiness |growing |growth |mature |plant |flower |bloom |leaf |foliage |fall |soil |light |sun |water |container |pot |common |other |botanical |scientific |latin |product |item |max(?:imum)? |average |available |deer |drought |spacing )*)(?:zones?|heights?|widths?|spread|size|sizes|light|sun|sunlight|exposure|soil|soils|moisture|water|watering|bloom|blooms?|blooming|season|time|times?|color|colou?rs?|foliage|rate|habit|form|type|family|genus|sku|price|qty|quantity|spacing|resistan(?:t|ce)|toleran(?:t|ce)|needs?|requirements?|care|names?|number|availability|maturity|hardiness|fragran(?:t|ce)|evergreen|native|attracts|uses?|age|depth|ph|category|vendor|brand|status|condition)\s*[:?]/i;
/** Words that say the lines after them may be about another plant. */
const NOT_THIS = /\b(?:confus\w*|mistak\w*|unlike|alternatives?|instead|similar|companions?|pair(?:s|ed|ing)?|rootstocks?|graft\w*|parents?|parentage|cross(?:ed)? (?:of|between|with)|next to|look[- ]?a?likes?|asked|better (?:\w+ )?than)\b/i;
const NOT_THIS_SHORT = /\b(?:other|others|another|also|too|not|try|this one|see|more|last|with)\b/i;
const LABEL_WORDS = /[^\p{L}\p{N}]*(?:(?:plant )?(?:botanical|botanic|scientific|latin|binomial)(?:\s*(?:[/&-]|or|and)?\s*(?:botanical|botanic|scientific|latin|binomial))*(?: names?)?(?:\s*\([^)]{0,20}\)|\s*\?)?|(?:plant )?species(?: names?)?)\s*(?::|[-–—])?\s*$/iu;
/** Lines about sending the plant. Every word has to be one of these, because "Ships with October Glory" is about another plant. */
const SENDING = /^(?:(?:usually|free|fast|live|flat|we|local|same|next|day|rate|standard|ground|this|item|plant|in|store|curbside) )*(?:ship(?:s|ping|ped)?|delivery|pickup|notify me|email me)\b/i;
const SENDING_WORDS = new Set(`usually free fast live flat we local same next day days week weeks business rate standard ground express this item items plant plants product in store curbside ship ships shipping shipped delivery deliveries delivered pickup
notify email me when it its is back stock available on over orders order all most of or more above under to from within by and the your you our an a at for now today tomorrow only calculated checkout calculates included includes via ups usps fedex mail priority
monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december spring summer fall autumn winter early late mid time season right after before every
states state us usa united lower contiguous nationwide zone zones zip code home door address not can cannot see policy info information details returns guaranteed guarantee arrival safe safely direct
alabama alaska arizona arkansas california colorado connecticut delaware florida georgia hawaii idaho illinois indiana iowa kansas kentucky louisiana maine maryland massachusetts michigan minnesota mississippi missouri montana nebraska nevada new hampshire jersey mexico york
north south west carolina dakota ohio oklahoma oregon pennsylvania rhode island tennessee texas utah vermont virginia washington wisconsin wyoming`.split(/\s+/));
const isSending = (text: string): boolean => SENDING.test(text) && !/\boctober (?!\d)[a-z]/i.test(text) && (text.toLowerCase().match(/[a-z]+/g) ?? []).every((w) => SENDING_WORDS.has(w));
/** "Zone: 5 | Sun: full": each part is a fact about a plant on sale. */
const isFact = (text: string): boolean => text.length < SHORT_LINE * 2 && text.split(/[|•·;]/).map((t) => t.trim()).every((t) => FACT.test(t) || FACT_LABEL.test(t) || isSending(t));
/** Before a Latin name, these say it is another plant than the one on sale: "a native replacement for", "we also grow". "Also known as" and "our" don't. */
const NOT_NAME = /\b(?:confus\w*|mistak\w*|unlike|alternatives?|instead|similar|companions?|pair(?:s|ed|ing)?|rootstocks?|graft\w* (?:on|onto|to|with)|parents?|parentage|(?:cross(?:ed)?|hybrids?) (?:of|between|with)|next to|look[- ]?a?likes?|asked|better (?:\w+ )?than|replac\w*|substitut\w*|in place of|we (?:\w+ )?(?:carry|sell|stock|offer|grow|have)|also (?:available|consider|try|see|like|in stock|from))\b/i;
const NOT_NAME_AFTER = /^[^.,;|•·]*\b(?:rootstocks?|alternatives?|substitutes?|companions?|replacements?|look[- ]?a?likes?)\b/i;
/** Right before a Latin name, in the same part of the line. */
const NEXT_TO = /\b(?:near|beside|alongside|with|like|carry|carries|than|other\w*|another|plus|try|see|more|not)\b/i;
/** In a line that names a plant, these say it may be another plant than the one on sale. */
const BESIDE = /\b(?:near|beside|alongside|with|like|carry|carries|than|and|or|also|other\w*|another|plus|our|we|try|see|more|not)\b/i;
const CART = /^(?:add to (?:cart|bag|basket)|buy (?:it )?now)$/i;
/** A short sentence about the plant itself: "It grows fast." */
const ABOUT_IT = /^(?:This|It|It[’']s|Its|Grows?|Prefers?|Blooms?|Loves?|Needs?|Likes?|Perfect|Great|Easy|Hardy|Fast|A|An) [^.!?]*[.!]$/;
/** Does the product's own part go on after this line? */
const staysOwn = (text: string): boolean => {
  if (NOT_THIS.test(text)) return false;
  if (text.length >= SHORT_LINE) return !/\b(?:also|other|others|another|we (?:carry|sell|stock|offer|grow|have)|our)\b/i.test(text);
  return SENDING.test(text) ? isSending(text) : FACT.test(text) || FACT_LABEL.test(text) || (ABOUT_IT.test(text) && !NOT_THIS_SHORT.test(text));
};
/** Headings a shop puts between a product's own parts. Any other heading may be another product's name, and then a "Details" as big as it is about that one. */
const BETWEEN = /^(?:shipping|delivery|returns?|care|planting|growing|warranty|guarantee|reviews?|questions?|faqs?|size|sizes|options?|availability|pricing|price|quantity)\b[\w\s&,]*$/i;
const OWN_LINES = 25, SHORT_LINE = 60;
const MAX_NAMES = 40, MAX_LINES = 20_000, MAX_DEPTH = 400, MAX_LINE = 300, MAX_VALUE = 100, NEAR_TITLE = 3;
/** Stands for text I don't reach. It is longer than any line an answer from the AI may have, so the page stays "Can't tell". */
const TOO_DEEP = "x ".repeat(4_000);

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

const MIN_CONTRAST = 40, FAR_OFF = 500;
const rgba = (color: string): number[] => { const n = (color.match(/[\d.]+/g) ?? []).map(Number); return [n[0] ?? 0, n[1] ?? 0, n[2] ?? 0, n[3] ?? 1]; };
/** Text that is on the page but can't be seen: clear, tiny, off the screen, or the color of what is behind it. Only a browser can say. A closed tab doesn't count, see `OPENS`. */
export function unseen(at: PageNode): boolean {
  const look = (globalThis as { getComputedStyle?: (n: unknown) => CSSStyleDeclaration }).getComputedStyle;
  if (typeof look !== "function") return false;
  const first = at as unknown as Element, own = look(first), text = rgba(own.color);
  if (parseFloat(own.fontSize) < 2 || text[3] < 0.1) return true;
  const inTab = (n: Element | null): boolean => n !== null && (opens(n as unknown as PageNode) || inTab(n.parentElement)), closed = inTab(first), place = first.getBoundingClientRect();
  if (!closed && ((!place.width && !place.height && own.display !== "contents") || parseFloat(own.textIndent) < -FAR_OFF)) return true;
  let behind: number[] | null = null, pictures = false;
  for (let n: Element | null = first; n; n = n.parentElement) {
    if (opens(n as unknown as PageNode)) return false;
    const s = look(n), box = n.getBoundingClientRect(), clipped = s.overflow !== "visible" || s.clipPath !== "none" || s.clip !== "auto";
    if (Number(s.opacity) < 0.1 || (clipped && s.display !== "contents" && (box.width <= 1 || box.height <= 1))) return true;
    if (box.width && (box.right + (globalThis.scrollX || 0) <= 0 || box.bottom + (globalThis.scrollY || 0) <= 0)) return true;
    if (box.width && globalThis.innerWidth && (box.left + (globalThis.scrollX || 0) >= globalThis.innerWidth || (s.position === "fixed" && box.top >= globalThis.innerHeight))) return true;
    if (/inset\((?:100|[5-9]\d)%\s*\)/.test(s.clipPath)) return true;
    pictures ||= !behind && s.backgroundImage !== "none";
    const back = rgba(s.backgroundColor);
    if (!behind && back[3] > 0.5) behind = back;
  }
  behind ??= [255, 255, 255, 1];
  return !pictures && Math.abs(text[0] - behind[0]) + Math.abs(text[1] - behind[1]) + Math.abs(text[2] - behind[2]) < MIN_CONTRAST;
}

/** `broken`: a link or a picture of another product stands before it or in it. `level`: the size of the heading the line is in, or 0. `at`: where its last words stand. `apart`: it is in a box that may be about another product. `guess`: only a class, a heading or a line of text says it is about something else, so a labelled name in it can still make the answer "Can't tell". */
interface Line { text: string; other: boolean; guess: boolean; named: boolean; linked: boolean; level: number; at: PageNode | null; apart: boolean; before: boolean; broken: boolean; full?: string }

const MAX_HEADINGS = 20, MAX_HEADING = 2000;
/** What an element says, without the parts a shopper can't see, and with a space where a line breaks. */
export function textOf(n: PageNode, depth = 0): string {
  let text = "";
  for (let i = 0; i < n.childNodes.length && text.length < MAX_HEADING; i++) {
    const c = n.childNodes[i];
    if (c.nodeType === 3) text += c.textContent ?? "";
    else if (c.nodeType === 1 && depth < MAX_DEPTH && !SKIP.has(tagOf(c)) && !hidden(c)) text += INLINE.has(tagOf(c)) ? textOf(c, depth + 1) : ` ${textOf(c, depth + 1)} `;
  }
  return text.slice(0, MAX_HEADING);
}
/** `start`: on a page with no h1, the first smaller heading that names a plant. */
export interface Headings { title: PageNode | null; others: PageNode[]; start?: PageNode }
/** "Red Maple Nursery" and "Maple Grove Farm" are shops. With a "|" or a dash in it, the heading may hold a plant too. */
const SHOP_END = /\b(?:nurser(?:y|ies)|farms?|green ?houses?|garden (?:cent(?:er|re)|shop|store|supply)|gardens|growers|arboretum|landscap(?:e|es|ing|ers)|market|supply|shops?|stores?|company|co|inc|llc|ltd)\.?$/i;
const isShopName = (text: string): boolean => SHOP_END.test(squash(text)) && !/[|–—,:]|\s-\s/.test(text);
/** An h2, or a part marked as a heading or as the product's title. */
const isSmaller = (n: PageNode): boolean => tagOf(n) === "H2" || attr(n, "role") === "heading" || /(?:^|[-_\s])product[-_]{0,2}(?:title|name)(?:$|[-_\s])/i.test(words(n));
/** The page's title: the first h1 a shopper can see that has a plant's word in it, or else the first one. `others`: the other h1s in sight, which may name another plant. */
export function headings(root: PageNode, index: NameIndex): Headings {
  const all: PageNode[] = [], seen: PageNode[] = [], faint: PageNode[] = [], smaller: PageNode[] = [];
  const names = (n: PageNode): boolean => { const text = squash(textOf(n)); return hasGroupWord(text, index) || namesAPlant(text, index); }, isShop = (n: PageNode): boolean => isShopName(squash(textOf(n)));
  const find = (n: PageNode, depth: number, out: boolean): void => {
    if (depth > MAX_DEPTH || SKIP.has(tagOf(n)) || seen.length >= MAX_HEADINGS) return;
    const gone = out || hidden(n);
    if (tagOf(n) === "H1") {
      if (all.length < MAX_HEADINGS) all.push(n);
      if (!gone && squash(textOf(n))) (unseen(n) ? faint : seen).push(n);
      return;
    }
    if (isSmaller(n) && !gone && smaller.length < MAX_HEADINGS && names(n) && !OTHER_HEADING.test(squash(textOf(n))) && !unseen(n)) smaller.push(n);
    for (let i = 0; i < n.childNodes.length; i++) find(n.childNodes[i], depth + 1, gone);
  };
  find(root, 0, false);
  // "Red Maple Nursery" is the shop. The product is under another heading, or under a smaller one.
  const products = seen.filter((n) => !isShop(n));
  if (seen.length && !products.length && smaller.some((n) => !isShop(n))) { const [title, ...others] = smaller.filter((n) => !isShop(n)); return { title, others }; }
  const title = products.find(names) ?? products[0] ?? seen[0] ?? all.find((n) => squash(n.textContent ?? "")) ?? all[0] ?? null;
  if (!all.length) return { title: null, others: [], start: smaller.find((n) => !isShop(n)) };
  // A heading I take for unseen may still be the one the shopper reads, so it can make the answer "Can't tell".
  return { title, others: [...products, ...faint].filter((n) => n !== title && !isShop(n)) };
}

/** The boxes a button on the page opens and closes. */
function panelsOf(root: PageNode): Set<string> {
  const ids = new Set<string>();
  const find = (n: PageNode, depth: number): void => {
    for (const id of attr(n, "aria-controls").split(/\s+/)) if (id) ids.add(id);
    if (depth < MAX_DEPTH) for (let i = 0; i < n.childNodes.length; i++) if (n.childNodes[i].nodeType === 1) find(n.childNodes[i], depth + 1);
  };
  find(root, 0);
  return ids;
}
const styleOf = (n: PageNode): CSSStyleDeclaration | null => { const look = (globalThis as { getComputedStyle?: (n: unknown) => CSSStyleDeclaration }).getComputedStyle; return typeof look === "function" ? look(n) : null; };
const LABEL_WORD = /botanic|scientific|latin|binomial|species/i;
/** The text is shown with its own line breaks, as in a PRE. */
const keepsLines = (n: PageNode, text: string): boolean => /\n/.test(text) && LABEL_WORD.test(text) && (tagOf(n) === "PRE" || /^(?:pre|break-spaces)/.test(styleOf(n)?.whiteSpace ?? ""));
/** A SPAN the page shows as a line of its own. Only looked up near a label. */
const ownLine = (n: PageNode): boolean => { const text = n.textContent ?? ""; return text.length < MAX_LINE && LABEL_WORD.test(text) && /^(?:block|flex|grid|table|list-item)/.test(styleOf(n)?.display ?? ""); };
/** Boxes that stand beside each other on the screen, like the letters of an animated heading. A word goes on from one to the next. */
function besideLast(n: PageNode, parent: PageNode): boolean {
  if (tagOf(n) === "BR" || tagOf(n) === "HR") return false;
  const look = styleOf(n), around = styleOf(parent);
  return look !== null && (/^(?:inline|contents|ruby)/.test(look.display) || /^(?:left|right|inline-)/.test(look.cssFloat ?? "") || (/flex$/.test(around?.display ?? "") && !/^column/.test(around?.flexDirection ?? "")) || /grid$/.test(around?.display ?? ""));
}
/** A link to another page of this shop, which may be another product. Not a link about sizes or shipping, a bigger picture, or this same page. */
function leadsAway(n: PageNode): boolean {
  const href = attr(n, "href").trim();
  if (tagOf(n) !== "A" || !href || SAME_PAGE.test(href) || PICTURE_FILE.test(href)) return false;
  const says = squash(n.textContent ?? "");
  if (says && says.length < SHORT_LINE && SERVICE_LINK.test(says)) return false;
  const here = (globalThis as { location?: Location }).location;
  if (!here?.href) return true;
  try { const to = new URL(href, here.href); return to.host === here.host && (to.pathname !== here.pathname || (here.search !== "" && to.search !== "" && to.search !== here.search)); } catch { return false; }
}
/** A picture whose own words name a plant, and not the one in the title. */
function showsOther(n: PageNode, title: string, index: NameIndex): boolean {
  const says = tagOf(n) === "IMG" ? squash(attr(n, "alt")).slice(0, MAX_VALUE) : "";
  if (!says || !(hasGroupWord(says, index) || namesAPlant(says, index)) || sameWords(says, title)) return false;
  const has = keysOf(says), own = keysOf(title).filter((w) => !hasGroupWord(w, index));
  return !own.length || !own.every((w) => has.includes(w));
}

const holds = (n: PageNode, tags: RegExp, depth = 0): boolean => { if (depth < MAX_DEPTH) for (let i = 0; i < n.childNodes.length; i++) if (tags.test(tagOf(n.childNodes[i])) || holds(n.childNodes[i], tags, depth + 1)) return true; return false; };
/** The page's lines around its title, or all of them when there is no title. `before`: it stands above the title. `other` is true for a line in a part about something else. */
function linesAfterTitle(root: PageNode, heading: PageNode | null, index: NameIndex, split: string[] = []): Line[] {
  const holdsTitle = new Set<PageNode>();
  const find = (n: PageNode, depth: number): boolean => {
    if (n === heading) { holdsTitle.add(n); return true; }
    if (depth > MAX_DEPTH) return false;
    for (let i = 0; i < n.childNodes.length; i++) if (find(n.childNodes[i], depth + 1)) { holdsTitle.add(n); return true; }
    return false;
  };
  if (!heading) holdsTitle.add(root);
  else if (!find(root, 0)) return [];

  const lines: Line[] = [], titleText = heading ? squash(textOf(heading)) : "", closedPanels = panelsOf(root);
  const blank = (): Line => ({ text: "", other: false, guess: true, named: false, linked: false, level: 0, at: null, apart: false, before: !started, broken: false });
  let started = !heading, otherLevel = 0, broken = false, line = blank(), whole = "", inWord = false;
  /** A word can go on in the next tag: "Nor<wbr>way maple". `lines` has it in two parts, so the line as it shows on the screen is kept beside it. */
  const endWhole = () => { if (inWord) split.push(squash(whole)); whole = ""; inWord = false; };
  const end = () => {
    const text = squash(line.text);
    if (text && !started) { if (BARE_LABEL.test(text) || LABEL.test(text) || LABEL_NO_COLON.test(text) || BARE_LABEL.test(lines.at(-1)?.text ?? "") || (!line.linked && LOOSE_LABEL.test(text) && LATIN_IN.test(text)) || (!line.linked && text.length <= MAX_VALUE && (namedPlant(unbracket(text), index) || (text.length < SHORT_LINE && latinAnywhere(text, index).length)))) lines.push({ ...line, text: text.slice(0, MAX_LINE), before: true }); }
    else if (text) {
      if (OTHER_LINE.test(text) && text.length < SHORT_LINE && !otherLevel) otherLevel = 2;
      lines.push({ ...line, text: text.slice(0, MAX_LINE), other: line.other || otherLevel > 0, broken, full: text.length > MAX_LINE ? text : undefined });
      // "Botanical Name:" further on in a long text.
      const later = text.length > MAX_LINE ? text.search(LONG_LABEL) : -1;
      if (later > 0) lines.push({ ...line, text: text.slice(later, later + MAX_LINE), other: line.other || otherLevel > 0, apart: true });
      broken = false;
    }
    line = blank();
  };
  /** A link to a product, or its picture, that names another plant than the title. */
  const linksOther = (n: PageNode, depth = 0): boolean => {
    if (tagOf(n) === "A" && PRODUCT_LINK.test(attr(n, "href"))) { const says = squash(textOf(n)).slice(0, MAX_VALUE); if (says && (hasGroupWord(says, index) || namesAPlant(says, index)) && !sameWords(says, titleText)) return true; }
    if (depth < MAX_DEPTH) for (let i = 0; i < n.childNodes.length; i++) if (linksOther(n.childNodes[i], depth + 1)) return true;
    return false;
  };
  /** The products a part links to, up to two. */
  const productLinks = (n: PageNode, found = new Set<string>(), depth = 0): Set<string> => {
    if (tagOf(n) === "A" && PRODUCT_LINK.test(attr(n, "href"))) found.add(attr(n, "href").replace(/[?#].*$/, ""));
    if (depth < MAX_DEPTH) for (let i = 0; i < n.childNodes.length && found.size < 2; i++) productLinks(n.childNodes[i], found, depth + 1);
    return found;
  };
  /** Another product's card: a link to a product with a picture or a heading in it, or in a heading. */
  const isCard = (n: PageNode, inHeading = false, depth = 0): boolean => {
    const link = tagOf(n) === "A" && PRODUCT_LINK.test(attr(n, "href")), head = inHeading || /^H[1-6]$/.test(tagOf(n));
    if (link && (head || holds(n, /^(?:IMG|PICTURE|H[1-6])$/))) return true;
    if (depth < MAX_DEPTH) for (let i = 0; i < n.childNodes.length; i++) if (isCard(n.childNodes[i], head, depth + 1)) return true;
    return false;
  };
  /** Two common shop themes put the product's own text in an article, or in a box that only a quick-add window hides. */
  const boxWords = (n: PageNode): string => words(n).replace(/\bquick-add-hidden\b/gi, " "), ownText = (n: PageNode): boolean => tagOf(n) === "ARTICLE" && /\bproduct(?:view)?[-_]{1,2}description\b/i.test(words(n));
  const aboutOther = (n: PageNode): boolean => (OTHER_TAGS.has(tagOf(n)) && !ownText(n)) || OTHER_ROLES.test(attr(n, "role")) || OTHER_CLASS.test(boxWords(n))
    || OTHER_THING_TYPE.test(attr(n, "itemtype")) || /review/i.test(attr(n, "itemprop"));
  /** A box with a "Details" heading, or a label that stands before its first product, holds more than another product's card. */
  const ownFacts = (box: PageNode): boolean => {
    let linked = false;
    const look = (n: PageNode, depth: number): boolean => {
      linked ||= tagOf(n) === "A" && PRODUCT_LINK.test(attr(n, "href"));
      for (let i = 0; i < n.childNodes.length && depth < MAX_DEPTH; i++) {
        const c = n.childNodes[i], text = c.nodeType === 3 && !linked ? c.textContent ?? "" : "";
        if (LABEL_WORD.test(text) || (/^H[1-6]$/.test(tagOf(c)) && DETAILS.test(squash((c.textContent ?? "").slice(0, MAX_VALUE)))) || (c.nodeType === 1 && look(c, depth + 1))) return true;
      }
      return false;
    };
    return look(box, 0);
  };
  /** More than a guess: the site's menu, someone's own words about a product, or another product's card. */
  const surely = (n: PageNode): boolean => /^(?:NAV|FOOTER|DIALOG)$/.test(tagOf(n)) || OTHER_ROLES.test(attr(n, "role")) || SPEECH_TYPE.test(attr(n, "itemtype")) || /review/i.test(attr(n, "itemprop")) || (isCard(n) && productLinks(n).size === 1 && !ownFacts(n));
  const walk = (n: PageNode, other: boolean, sure: boolean, named: boolean, linked: boolean, inHeading: number, inTab: boolean, apart: boolean, depth: number) => {
    for (let i = 0; i < n.childNodes.length && lines.length < MAX_LINES; i++) {
      const c = n.childNodes[i], tag = tagOf(c);
      if (c.nodeType === 3) {
        const text = c.textContent ?? "";
        if (started && !other && !linked && otherLevel === 0) { inWord ||= /\p{L}$/u.test(whole) && /^\p{L}/u.test(text); whole += text; }
        for (const [k, piece] of (keepsLines(n, text) ? text.split(/\r?\n/) : [text]).entries()) {
          if (k) end();
          if (piece.trim()) line = { before: !started, text: `${line.text}${/(?:^|\s)[A-Z]$/.test(line.text) && /^[a-z]/.test(piece) ? "" : " "}${piece}`, other: line.other || other, guess: line.guess && !sure, named: line.named || named, linked: line.linked || linked, level: line.level || inHeading, at: n, apart: line.apart || apart, broken: false };
        }
        continue;
      }
      if (c.nodeType === 1 && depth > MAX_DEPTH && started && !other && !SKIP.has(tag) && /\p{L}/u.test(c.textContent ?? "")) split.push(TOO_DEEP);
      if (c.nodeType !== 1 || SKIP.has(tag) || depth > MAX_DEPTH) continue;
      const title = holdsTitle.has(c);
      const isHidden = !inTab && hidden(c), closed = isHidden && !opens(c) && (TOGGLES.test(words(c)) || closedPanels.has(attr(c, "id")) || (started && LABEL_WORD.test(c.textContent ?? "")));
      const tab = inTab || closed || opens(c);
      if (!title && !tab && isHidden) continue;
      if (c === heading) { end(); started = true; otherLevel = 0; continue; } // the title itself is read elsewhere
      const inline = INLINE.has(tag) && !ownLine(c);
      /** Only asked in the middle of a word, or between the words of a heading cut into letters, because looking up how each box is shown takes time. */
      const endsWord = (): boolean => ownLine(c) || (BLOCK.has(tag) && !((inWord ? /\p{L}\s*$/u : /\p{L}$/u).test(whole) && besideLast(c, n)));
      if (!inline) end();
      if (endsWord()) endWhole();
      if (started && !broken && !title && !other && otherLevel === 0 && !aboutOther(c)) broken = leadsAway(c) || showsOther(c, titleText, index);
      const level = /^H[1-6]$/.test(tag) ? Number(tag[1]) : 0;
      if (level && started) {
        // "You may also like" covers everything under it, up to a heading as big as itself. A second h1 is another page's title.
        const says = squash((c.textContent ?? "").slice(0, MAX_HEADING)).slice(0, MAX_LINE), soft = SOFT_HEADING.test(says);
        if (!soft && ((level === 1 && !DETAILS.test(says)) || OTHER_HEADING.test(says))) otherLevel = otherLevel ? Math.min(otherLevel, level) : level;
        else if (otherLevel && level <= otherLevel) otherLevel = 0;
      }
      // A part outside the title's own boxes that links to a product is a list of other products.
      const links = holdsTitle.has(n) && !title && started ? productLinks(c).size : 0, outside = links > 1 || (links === 1 && linksOther(c));
      const elsewhere = !title && (aboutOther(c) || outside);
      walk(c, other || elsewhere, sure || ((other || elsewhere || otherLevel > 0) && surely(c)), named || NAME_CLASS.test(`${attr(c, "class")} ${attr(c, "itemprop")}`), linked || tag === "A", level || inHeading, tab, apart || closed || links === 1 || (!title && ((tag === "ASIDE" && !tab) || APART_CLASS.test(words(c)))), depth + 1);
      if (!inline) end();
      if (endsWord()) endWhole();
    }
  };
  walk(root, false, false, false, false, 0, false, false, 0);
  end();
  endWhole();
  return lines;
}

/** A label without its old names in parentheses (but "(subsp. americanus)" stays) and without anything after the quoted variety. */
const tidyName = (name: string): string => cleanPlantName(name.replace(/\([^)]*\)/g, (m) => (/^\(\s*(?:subsp|ssp|sub-?species|var)\b/i.test(m) ? m : " "))
  .replace(/\bsyn\.?\s+[A-Z][a-z-]+ [a-z-]+/g, " ").replace(new RegExp(`(\\s${QUOTE}[^'‘’"“”]+${QUOTE}).*$`), "$1"));
/** "(Acer rubrum)" without its brackets. */
const unbracket = (text: string): string => text.replace(/^[([{]\s*([^)\]}]*).*$/, "$1");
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

/**
 * Every botanical name printed for the plant on sale: a "Botanical Name:" line, a part of the page marked as one, or a line of its own right under the title.
 * `alsoNamed` collects what the product's own part calls the plant in other ways: an everyday name on a line of its own, after a label or at the start of the
 * description, or a Latin name my data doesn't have. Each entry holds the plants one name can mean. `said`: every line under the title that isn't a link or
 * another product's part. `near`: lines under a heading like "Goes great with" that may still be about this product, and lines with a word that goes on in the next tag. Only an answer from the AI has to agree with these three.
 */
export function printedNames(root: PageNode, index: NameIndex, alsoNamed: string[][] = [], said: string[] = [], near: string[] = []): Printed[] {
  const { title, start: smaller } = headings(root, index), split: string[] = [], lines = linesAfterTitle(root, title ?? smaller ?? null, index, split), found: Printed[] = [], plants = new Set<string>(), above = new Set<string>(); // `above`: printed only over the title
  if (!title) for (const l of lines) l.apart = true; // no title of the top size, so what is printed can only make the answer "Can't tell"
  // "Celastrus" and "orbiculatus" on two lines are one name.
  for (const [i, l] of lines.entries()) { const next = lines[i + 1]?.text ?? "", genus = /(?:^|[:\s])([A-Z][a-z-]+)$/.exec(l.text)?.[1]; if (genus && l.text.length < SHORT_LINE && /^[a-z-]{3,}\b/.test(next) && index.species.has(genus.toLowerCase()) && startsWith(`${genus} ${next}`, index)) { l.text = `${l.text} ${next}`; lines.splice(i + 1, 1); } }
  for (const [i, { text, other, guess, linked, before, full }] of lines.entries()) {
    if (other && guess && !linked && !before) near.push(full ?? text);
    // "You get:" and then a link with the plant's name: the link is part of that sentence.
    if (linked && !other && !before && (GETS.test(lines[i - 1]?.text ?? "") || LINK_SAYS.test(text))) said.push(full ?? text);
    if (!other && !linked && !before) { said.push(full ?? text); alsoNamed.push(...calledOnLine(text, index)); }
    // "Is this a real plant?" "No, it is artificial." counts wherever the page puts its questions.
    else if (other && ASKS_REAL.test(text)) { const answer = lines[i + 1]?.text ?? ""; if (/^\s*no\b/i.test(answer) || /\b(?:artificial|fake|faux|plastic|silk)\b/i.test(answer.replace(/\bnot (?:an? )?\w+/gi, " "))) said.push("Not a real plant"); }
    else if (other && SAYS_FAKE.test(text)) said.push("Not a real plant"); // also under "Popular for a reason"
    // "Which maple do I get?" "Norway Maple"
    else if (other && ASKS_WHICH.test(text)) said.push(lines[i + 1]?.text ?? "");
  }
  near.push(...split);
  const told: Set<string>[] = []; // the plants each line of the product's own part names
  let carts = 0, price = -1;
  // The product's own part starts at the title. It stops at a heading, a link or a plant's name, because another product may start there,
  // and starts again at a heading like "Details".
  let own = true, stoppedBy = 0, since = 0, value = -1;
  const stop = (level: number) => { if (own) { own = false; stoppedBy = level; } else stoppedBy = Math.min(stoppedBy, level); };
  const latin = (raw: string): string | null => {
    const said = latinCase(unbracket(raw).replace(NEXT_LABEL, "").replace(/\.\s+[A-Z][a-z]+ .*$/, "").trim(), index), name = strangeInCase(said, index) ?? said;
    return name.length <= MAX_VALUE && LATIN.test(name) ? name : null;
  };
  const take = (raw: string, { at, apart, before, broken }: Line, lead = ""): void => {
    const name = latin(raw), old = found.find((f) => f.name === name), symbol = name === null ? null : matchName(tidyName(name), index, { suggest: false }).usda_symbol;
    const mine = own && !before && !apart && !broken && (!lead || isFact(lead)) && name !== null && !old?.own && told.every((t) => symbol !== null && t.has(symbol)) && !(at && unseen(at));
    if (!before) above.delete(name ?? "");
    else if (name && !old) above.add(name);
    if (old) old.own ||= mine;
    // Past the limit only a plant not seen yet counts, so forty varieties of one plant can't hide a second plant.
    else if (name && (found.length < MAX_NAMES || !plants.has(binomial(name)))) { found.push({ name, own: mine }); plants.add(binomial(name)); }
  };
  /** The Latin names in what a label says: the value itself, or the one in it: "Norway Maple (Acer platanoides)". */
  const latinIn = (said: string): string | undefined => [said, ...(said.match(LATIN_ALL) ?? [])].map((t) => unbracket(t.trim())).find((t) => namedPlant(t, index)) ?? unknownLatin(unbracket(said.trim()), index) ?? undefined;
  /** Every Latin name in a line that isn't about another plant. After "goes with Cornus florida", the rest of that list is about others too. */
  const mentions = (i: number): void => {
    const { text } = lines[i];
    let end = 0, skipped = false;
    for (const { name, from } of latinAnywhere(text, index)) {
      const before = text.slice(0, from), sameList: boolean = skipped && !/[.;|•·]/.test(text.slice(end, from));
      skipped = sameList || NOT_NAME.test(before) || NEXT_TO.test(before.split(/[,;|•·.]/).at(-1)!) || NOT_NAME_AFTER.test(text.slice(from + name.length));
      end = from + name.length;
      if (!skipped) take(name, { ...lines[i], apart: true });
    }
  };
  /** A description that starts with a Latin name, or has one right after the title's own words: "Our Red Maples (Acer platanoides) are shade trees". */
  const opening = (i: number): void => {
    const { text } = lines[i], strange = strangeLatin(STRANGE_START.exec(text)?.[1] ?? "", false, index);
    if (strange && !NOT_NAME_AFTER.test(text.slice(text.indexOf(" ")))) take(strange, { ...lines[i], apart: true });
    for (const { name, from } of latinAnywhere(text, index)) {
      const before = text.slice(0, from), called = keysOf(before.split(/[.;:!?]\s/).at(-1)!).map((w) => w.replace(/s$/, ""));
      const own = headingKeys.length > 0 && called.length >= headingKeys.length && called.slice(-headingKeys.length).every((w, j) => w === headingKeys[j]);
      if ((own || !/[\p{L}\p{N}]/u.test(before)) && !NOT_NAME.test(before) && !NOT_NAME_AFTER.test(text.slice(from + name.length))) take(name, { ...lines[i], apart: true });
    }
  };
  /** A long line of facts: "Zone 3-9 • Full sun • 40-60 ft tall • Acer platanoides • Fast growth". A part that is a Latin name, or an everyday name with one in brackets, and no more counts. */
  const facts = (i: number): void => {
    const { text } = lines[i];
    let from = 0;
    for (const part of text.split(FACT_ENDS)) {
      const at = text.indexOf(part, from), before = text.slice(0, at), both = /^\s*([\p{L}'’ -]{3,40}?)\s*[([]([^)\]]+)[)\]]\W*$/u.exec(part);
      from = at + part.length;
      const name = latinCase(unbracket((both?.[2] ?? part).trim().replace(/\.$/, "")), index), bare = name.replace(new RegExp(`\\s*${QUOTE}[^'‘’"“”]+${QUOTE}\\s*$`), "");
      if (LATIN.test(bare) && namedPlant(bare, index) && binomial(bare) === normalizeKey(bare) && !NOT_NAME.test(before + (both?.[1] ?? "")) && !BESIDE.test(both?.[1] ?? "") && !(/,\s*$/.test(before) && BESIDE.test(before.split(/[;|•·.]/).at(-1)!.replace(/\b(?:and|or)\b/gi, "")))) take(name, { ...lines[i], apart: true });
    }
  };
  /** A labelled name in a place that may not be about this plant. It can only make the answer "Can't tell". */
  const doubtful = (i: number): void => {
    if (i - start < NEAR_TITLE && !lines[i].linked && !lines[i].before) mentions(i);
    const { text } = lines[i], said = BARE_LABEL.test(text) ? (lines.slice(i + 1, i + 1 + MAX_COLUMNS).find((l) => namedPlant(l.text, index)) ?? lines[i + 1])?.text : (LABEL.exec(text) ?? SPECIES.exec(text) ?? LABEL_NO_COLON.exec(text) ?? (NAMING.test(text) ? LOOSE_LABEL.exec(text) : null))?.[1], name = said && latinIn(said);
    if (name) take(name, { ...lines[i], apart: true });
  };
  const headingKeys = keysOf(squash(title ?? smaller ? textOf((title ?? smaller)!) : "")).map((w) => w.replace(/s$/, ""));
  const start = lines.findIndex((l) => !l.before), unsure: number[] = [];
  let genus = "", epithet = "";
  for (const [i, line] of lines.entries()) {
    const { text, other, named, linked, level, before } = line;
    if (line.broken) stop(1);
    if (other && level && OTHER_HEADING.test(text)) stop(level - 1); // "Details" under "Related" may be about the related plant
    if (i === value) continue; // the value of the label above it
    if (other) { if (line.guess) unsure.push(i); continue; } // another product's part, or what looks like one
    if (found.length >= MAX_NAMES && plants.size > 1) break; // "several plants" already
    if (own && i - since > OWN_LINES) stop(2);
    const bare = BARE_LABEL.test(text), plain = LABEL_NO_COLON.exec(text), follows = plain && namedPlant(plain[1], index) ? plain : null, kind = SPECIES.exec(text), species = kind && namedPlant(kind[1], index) ? kind : null, label = bare ? null : LABEL.exec(text) ?? LABEL_LATER.exec(text) ?? follows ?? species, said = bare ? "" : label?.[1];
    const nextText = lines[i + 1]?.other === false ? lines[i + 1].text : "", row = GENUS_ROW.exec(text), kindRow = SPECIES_ROW.exec(text);
    const oneWord = /^[A-Za-z-]{3,}$/.exec(nextText)?.[0] ?? "", both = [GENUS_IN.exec(text)?.[1], SPECIES_IN.exec(text)?.[1]];
    if (row) genus = row[1] ?? oneWord;
    if (kindRow) epithet = kindRow[1] ?? nextText;
    if (both[0] && both[1]) [genus, epithet] = both as [string, string];
    if (genus && epithet && (row || kindRow || both[1])) { const both = `${genus} ${epithet.toLowerCase()}`, name = startsWith(latinCase(both, index), index) ?? strangeLatin(both, true, index); if (name) take(name, { ...line, apart: true }); }
    if (!bare && SHORT_LABEL.test(text)) for (const { name } of latinAnywhere(nextText, index)) take(name, { ...lines[i + 1], apart: true });
    if (bare || said !== undefined) {
      const whole = said || nextText.replace(/^:\s*/, "");
      if (!latin(whole)) for (const { name } of latinAnywhere(whole, index).slice(0, 1)) take(name, { ...line, apart: true });
      if (said) take(said, line, text.slice(0, text.length - said.length).replace(LABEL_WORDS, "").trim());
      else if (lines[i + 1] && !lines[i + 1].other) {
        value = i + 1;
        const next = lines[value].text.replace(/^:\s*/, ""), below = latin(next) ? undefined : lines.slice(value + 1, value + 1 + MAX_COLUMNS).find((l) => (!l.other || l.guess) && namedPlant(l.text, index));
        if (below) take(below.text, { ...below, apart: true }); // a table with its labels in the first row
        else {
          take(next, lines[value]);
          // "Botanical Name | Acer rubrum | Acer platanoides": a table that compares plants has one in each column.
          for (const l of lines.slice(value + 1, value + 1 + MAX_COLUMNS)) { if (l.other || !namedPlant(unbracket(l.text), index)) break; take(l.text, { ...l, apart: true }); }
        }
      }
      continue;
    }
    const unknown = kind ? startsWith(kind[1], index) : LABEL_NO_COLON.test(text) ? startsWith(plain![1], index) : null;
    if (unknown) { take(unknown, { ...line, apart: true }); continue; }
    const loose = LOOSE_LABEL.exec(text), value2 = loose && !NOT_THIS.test(text.slice(0, text.length - loose[1].length)) ? latinIn(loose[1]) : undefined;
    if (value2) { take(value2, { ...line, apart: true }); continue; }
    if (!linked && text.length <= MAX_VALUE) {
      const name = latinCase(unbracket(text), index), near = before || named || i - start < NEAR_TITLE;
      if (LATIN.test(name) && namedPlant(name, index) && (near || name.length === unbracket(text).length)) { take(name, near ? line : { ...line, apart: true }); if (near) continue; }
      // "Acer platanoides - Norway Maple" right under the title.
      else if (near) for (const part of text.split(/\s[-–—|]\s|[()]/).slice(0, 4)) if (LATIN.test(part.trim()) && namedPlant(part.trim(), index)) take(part.trim(), { ...line, apart: true });
    }
    const strange = linked || before ? null : strangeLatin(text, named, index) ?? (kind ? strangeLatin(kind[1], true, index) : null);
    if (strange && (named || kind || i - start < NEAR_TITLE)) { take(strange, { ...line, apart: true }); continue; }
    if (named || (!linked && text.length < SHORT_LINE) || ((title ?? smaller) && !before && i - start < NEAR_TITLE)) mentions(i);
    else if (!linked) { facts(i); opening(i); }
    if (before) continue;
    if (level) {
      const title = text.replace(/[:\s]+$/, "");
      if (!DETAILS.test(title)) stop(BETWEEN.test(title) ? level : level - 1);
      else if (!own && level <= stoppedBy) { own = true; since = i; }
      continue;
    }
    if (!own) continue;
    if (PRICE_LINE.test(text)) { // the old price and the new one stand together; a price further down is the next product's
      if (carts || (price >= 0 && i - price > 1)) stop(1);
      price = i;
      continue;
    }
    if (CART.test(text) && ++carts > 1) { stop(1); continue; } // a second product to buy
    const service = text.length < SHORT_LINE && linked && SERVICE_LINK.test(text), names = service ? [] : plantsNamed(text, index);
    if (names.length && BESIDE.test(text)) stop(1);
    else if (!service && ((linked && text.length < SHORT_LINE) || !staysOwn(text) || (text.length < SHORT_LINE && namesAPlant(text, index)))) stop(2);
    else told.push(...names);
  }
  // With a name printed in the product's own part, one in a menu over the title or in a card is another product's.
  if (found.some((f) => f.own)) return found.filter((f) => !above.has(f.name));
  unsure.forEach(doubtful);
  return found;
}
const COMMON_LABEL = /^\s*(?:(?:(?:common|plant|product|other|english|local) )+names?\s*(?:[:–—-]\s*|(?=[A-Z]))|(?:plant|variety|type|species|also called|also known as|aka|you are buying|you get|this is)\s*[:–—-]\s*)/i, SENTENCE = /^\s*(?:(?:the|a|an|our|this) )?([\p{L}'’ -]{4,50}?)\s*(?:[,(:;–—]|\s-\s|(?<=\s)(?:is|are|was|has|have|can|will|grows?|makes?|forms?|produces?|comes?|does|also|known|provides?|offers?|thrives?|prefers?|needs?|likes?|loves?|tolerates?|blooms?|flowers?|turns?|reach(?:es)?|spreads?|climbs?|features?|adds?|gives?|requires?|adapts?|should|may|must|would|bears?|displays?|performs?|looks?)\b)/iu;
/** "The live Norway maple tree 3 gal" without the words any plant can have around its name. */
const bareName = (key: string): string => key.replace(/^(?:(?:the|a|an|our|this|live|one|potted|young|fresh)\s+)+/i, "").replace(/(?:\s+(?:trees?|plants?|shrubs?|vines?|bush(?:es)?|seeds?|seedlings?|shade|live|potted|\d+|gal|gallons?|inch|ft|qt|quarts?|pots?))+$/i, "");
/** What a line calls the plant: the whole line, what follows "Common name:", or what a sentence starts with ("Norway maple is"). */
function calledOnLine(text: string, index: NameIndex): string[][] {
  const line = text.slice(0, MAX_LINE), rest = line.replace(COMMON_LABEL, ""), strange = strangeLatin(STRANGE_START.exec(rest)?.[1] ?? "", false, index) ?? strangeLatin(bareName(rest), false, index);
  if (strange) return [[strange]];
  const said = [rest.length < SHORT_LINE ? rest.replace(/[.:\s]+$/, "") : "", SENTENCE.exec(rest)?.[1] ?? ""].flatMap((t) => { const key = normalizeKey(t); return [key, bareName(key)]; }).filter((k) => k.includes(" ") || (k && !ORDINARY.has(k) && !ORDINARY.has(k.replace(/s$/, "")) && !isShopWord(k)));
  const hits = said.map((k) => (index.byKey.get(k) ?? index.byKey.get(k.replace(/s$/, "")) ?? []).filter((h) => k.includes(" ") || h.taxon.accepted_name.includes(" "))).find((h) => h.length);
  return hits ? [hits.flatMap((h) => [h.taxon.accepted_name, h.taxon.accepted_name.replace(/ (?:var|subsp|ssp)\..*$/, "")])] : [];
}
/** The plant a text starts with when it is a Latin name. */
const namedPlant = (text: string, index: NameIndex): Taxon | null => usdaPlant(tidyName(latinCase(text, index)).split(new RegExp(QUOTE))[0], index);
/** "Buddleja globosa": a genus I know with a species word I don't. Such a name can only make the answer "Can't tell". */
const SPECIES_LOOK = /(?:a|um|us|is|ii|ei|ens|ans|oides|ix)$/, NO_SPECIES = /^(?:plus|this|extra|area|focus|bonus|versus)$/;
function unknownLatin(text: string, index: NameIndex): string | null {
  const m = /^([A-Za-z][a-z-]+) ((?:[x×] ?)?)([a-z-]{4,})(?: (?:var|subsp|ssp)\.? [a-z-]+)?$/.exec(tidyName(/[a-z]/.test(text) ? text : text.toLowerCase()).split(new RegExp(QUOTE))[0].trim());
  return m && index.species.has(m[1].toLowerCase()) && SPECIES_LOOK.test(m[3]) && !NO_SPECIES.test(m[3]) ? `${m[1][0].toUpperCase()}${m[1].slice(1)} ${m[2] ? "x " : ""}${m[3]}` : null;
}
/** A sentence that starts with a name in the shape of Latin and goes on about it: "Fatsia japonica is", "(Fargesia rufa)". Not "Plus delicious berries". */
const STRANGE_START = /^[^\p{L}\p{N}]*([A-Z][a-z]+ (?:[x×] ?)?[a-z-]+(?<!ous))(?=\s*(?:[(),:;–—]|$)|\s-\s| (?:is|are|was|has|have|can|will|grows?|makes?|forms?|produces?|comes?|does|also|commonly|known|or)\b)/u;
const LATIN_START = /^[A-Z][a-z-]+ (?:[x×] ?)?[a-z-]{3,}(?: (?:var|subsp|ssp)\.? [a-z-]+)?/;
/** The Latin name a line starts with, whatever stands after it: "Celastrus orbiculatus Thunb." */
const startsWith = (text: string, index: NameIndex): string | null => { const name = LATIN_START.exec(text)?.[0]; return !name ? unknownLatin(text, index) : namedPlant(name, index) ? name : unknownLatin(name, index) ?? unknownLatin(name.split(" ").slice(0, /^\S+ [x×] /.test(name) ? 3 : 2).join(" "), index); };
/** The Latin names in a text, wherever they stand and however they are written, and where each one starts. */
function latinAnywhere(text: string, index: NameIndex): { name: string; from: number }[] {
  return [...text.matchAll(/(?<![\p{L}-])[A-Za-z][a-z-]{2,}(?= )|(?<![\p{L}-])[A-Z][A-Z-]{2,}(?= )/gu)].flatMap((m) => {
    const name = index.species.has(m[0].toLowerCase()) ? startsWith(latinCase(text.slice(m.index), index), index) : null;
    return name ? [{ name, from: m.index }] : [];
  });
}
const LATIN_ALL = /[A-Z][a-z-]+ (?:[x×] ?)?[a-z-]{3,}(?: (?:var|subsp|ssp)\.? [a-z-]+)?/g, LATIN_IN = new RegExp(LATIN_ALL.source), NAMING = /botanic|scientific|latin|binomial|taxonomic|species|\b(?:bot|sci)\.? name/i;
const FACT_ENDS = /[,;|•·*▪●◦]|\s[-–—/]\s|\.\s/;
/** A label anywhere in a long text. */
const ASKS_REAL = /^\s*(?:is|are) (?:this|it|these|they)\b.*\b(?:real|live|living|alive)\b.*\?\s*$/i;
const SAYS_FAKE = /^\s*(?:this|these|it) (?:is|are) (?:an? )?(?:artificial|fake|faux|plastic|silk)\b/i;
const ASKS_WHICH = /^\s*(?:which|what)\b.*\b(?:do|will|would|does) (?:i|we|you|it) (?:get|receive|ship|send|sell|come)\b.*\?\s*$/i;
const LONG_LABEL = /(?<!\p{L})(?:botanical|botanic|scientific|latin) names?\s*(?::|[-–—]\s)/iu;
/** "Fatsia japonica": the shape of a Latin name, also when my data has no such genus. Only used where a shop marks a botanical name, or right under the title, and only to say "Can't tell". */
const strangeLatin = (text: string, marked: boolean, index: NameIndex): string | null => {
  const m = /^([A-Z][a-z]{3,}) ((?:[x×] ?)?)([a-z-]{4,})$/.exec(tidyName(unbracket(text.trim())).split(new RegExp(QUOTE))[0].trim());
  return m && !index.species.has(m[1].toLowerCase()) && !NO_SPECIES.test(m[3]) && !isShopWord(m[1]) && !ORDINARY.has(m[1].toLowerCase()) && !hasGroupWord(m[1], index) && (marked || (SPECIES_LOOK.test(m[3]) && GENUS_LOOK.test(m[1]) && !hasGroupWord(m[3], index))) ? `${m[1]} ${m[2] ? "x " : ""}${m[3]}` : null;
};
/** The same name after a label, in capitals or in small letters: "CERCIDIPHYLLUM JAPONICUM". */
function strangeInCase(text: string, index: NameIndex): string | null {
  const bare = text.replace(new RegExp(`\\s*${QUOTE}.*$`), "").trim();
  return /^(?:[A-Z]+ (?:[X×] ?)?[A-Z-]+|[a-z]+ (?:[x×] ?)?[a-z-]+)$/.test(bare) ? strangeLatin(`${bare[0].toUpperCase()}${bare.slice(1).toLowerCase()}`, true, index) : null;
}
const GENUS_LOOK = /(?:a|us|um|is|on|es|ys|ax|ix|yx|go|os)$/;
const MAX_COLUMNS = 8, MAX_NAME_WORDS = 4;
/** Every plant a line names with a whole name of two words or more, longest names first. Each entry holds the plants that one name can mean. */
function plantsNamed(text: string, index: NameIndex): Set<string>[] {
  const typed = normalizeKey(text).split(" ").filter(Boolean), found: Set<string>[] = [];
  for (let from = 0; from < typed.length; from++) for (let n = Math.min(MAX_NAME_WORDS, typed.length - from); n > 1; n--) {
    const run = typed.slice(from, from + n).join(" "), hits = index.byKey.get(run) ?? index.byKey.get(run.replace(/s$/, "")) ?? [];
    if (hits.length) { found.push(new Set(hits.map((h) => h.taxon.usda_symbol))); from += n - 1; break; }
  }
  return found;
}
/** A naming word of some plants ("maple", "ivy") or a genus. "Tree" and "garden" are ordinary words. */
const hasGroupWord = (text: string, index: NameIndex): boolean => { const { genera } = nameWords(index); return wordsOf(text).some((w) => genera.has(w)) || normalizeKey(text).split(" ").some((w) => index.species.has(w)); };
const namesAPlant = (text: string, index: NameIndex): boolean => { const { usda_symbol, candidates = [] } = matchName(text, index, { suggest: false }); return usda_symbol !== null || candidates.length > 0; };

export interface Clash { why: "differ" | "several" | "shop"; plants: string[] }
/** `clash`: the page names more than one plant, so the answer is "Can't tell". The title's own plant always comes first, so its warning is never lost. */
/** For an answer from the AI: `printed`, the names it has to agree with; `said`, the page's own lines; `titles`, what the share title and the data call the product. */
export interface ShopRead extends PageRead { clash?: Clash; printed?: string[][]; said?: string[]; near?: string[]; titles?: string[] }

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

/** What a page says it sells. `others`: the other headings of the top size a shopper can see. `shop`: what the page calls its shop, and its address. */
export interface ShopSignals extends PageSignals { others?: string[]; shop?: string[] }
interface Title { signals: PageSignals; other: string[]; doubts: string[] }
const SHOP_NAME = /\b(?:nurser(?:y|ies)|gardens?|shops?|stores?|farms?|plants|greenhouses?|growers?|market|supply|seeds|company|co|inc|llc|com)\b/i;
const GETS = /\b(?:gets?|receive|buy(?:ing)?|ordering|sell(?:ing)?|ships? as|this is(?: an?| the)?|item|product|plant|tree|species|variety)\s*:?\s*$/i;
/** The same, when the link stands in the sentence itself. */
const LINK_SAYS = /^\W*(?:you(?:['’]ll| will| are|['’]re)? (?:get|receive|buy|buying|ordering)|this (?:(?:tree|plant|shrub|vine) )?is|(?:we|i)(?:['’]ll| will)? (?:ship|send|sell)|(?:sold|ships|shipped) as|(?:item|product|plant|tree|species|variety|common name)\s*:)/i;
const SHARE_SPLIT = /[|–—]|\s-\s/;
const keysOf = (text: string): string[] => normalizeKey(text).split(" ").filter((w) => w && !isShopWord(w));

/** The page's data has a name I can't read, and the heading one I can. Is that name about something else ("other"), about a thing ("goods"), or only the same words with a shop's name? */
function beside(data: string, heading: string, index: NameIndex): "other" | "goods" | "same" {
  const has = keysOf(data), shown = keysOf(heading), extra = has.filter((w) => !shown.includes(w)), whole = shown.every((w) => has.includes(w)), shared = shown.some((w) => has.includes(w));
  if (shared && (GOODS.test(data) || OTHER_THING.test(data) || extra.some((w) => OTHER_KIND.test(w)))) return "goods";
  return whole ? (hasGroupWord(extra.join(" "), index) ? "other" : "same") : (hasGroupWord(data, index) ? "other" : "same");
}

/** Is the heading the shop's name? It has a word like "Farm", or it is what the page calls its shop, stands after the "|" in the share title, or is the page's address. */
function isShopsOwn(heading: string, share: string[], shop: string[]): boolean {
  const glued = (t: string) => normalizeKey(t).replace(/ /g, ""), h = glued(heading);
  return SHOP_NAME.test(heading) || h.length < 3 || share.slice(1).some((p) => glued(p) === h) || shop.some((n) => glued(n) === h || (h.length > 5 && glued(n.replace(/^www\./, "")).startsWith(h)));
}

/**
 * Which words are the title. The page's data for search engines can be about another product than the heading the shopper reads, and a page can have more
 * than one heading. `other`: names of other plants the page gives as its title, so the answer is "Can't tell". `doubts`: a plant only the data names, while
 * the heading names one I can't read; the AI's answer has to agree with it. A heading that reads wins, because the shopper sees it. One with no plant in it (a shop's name) says nothing.
 */
function titleOf(page: ShopSignals, index: NameIndex): Title {
  // A shop's own name ("Red Maple Nursery") is no plant, wherever it stands.
  const shareParts = page.ogTitle?.slice(0, MAX_HEADING).split(SHARE_SPLIT) ?? [], ownParts = shareParts.filter((p) => !isShopName(p));
  const s: PageSignals = { jsonLd: page.jsonLd, ogTitle: ownParts.length < shareParts.length ? ownParts.join(" | ") || null : page.ogTitle, h1: page.h1 && isShopName(page.h1) ? null : page.h1 };
  const one = (part: Partial<PageSignals>) => { const r = readPage({ jsonLd: [], ogTitle: null, h1: null, ...part, labelled: null }, index); return r && { name: r.name, symbol: matchName(r.name, index, { suggest: false }).usda_symbol }; };
  // "Norway Maple | Green Acres": a share title often ends in the shop's name.
  const sharePart = (text: string | null) => { const whole = one({ ogTitle: text }); return whole?.symbol || !text ? whole : text.slice(0, MAX_VALUE).split(SHARE_SPLIT).map((part) => one({ ogTitle: part })).find((r) => r?.symbol) ?? whole; };
  const nameOf = (r: { name: string; symbol: string | null }) => (r.symbol ? index.bySymbol.get(r.symbol)?.accepted_name : undefined) ?? r.name.slice(0, MAX_VALUE);
  const all = one(s), shown = one({ h1: s.h1 }), og = sharePart(s.ogTitle), data = one({ jsonLd: s.jsonLd }), more = (page.others ?? []).flatMap((h1) => one({ h1 }) ?? []);
  const heading: PageSignals = { jsonLd: [], ogTitle: null, h1: s.h1 }, plain: Title = { signals: s, other: [], doubts: [] };
  const named = [shown, all, data, og, ...more].filter((r) => r !== null).filter((r) => r.symbol !== null), first = named[0];
  if (!all || !first) {
    // Nothing reads alone, but the share title holds the whole name of a plant the heading doesn't: "Norway Maple Crimson King" over "Red Maple Crimson King".
    const inHeading = new Set(plantsNamed(s.h1 ?? "", index).flatMap((p) => [...p]));
    return !s.h1 ? plain : { ...plain, doubts: ownParts.flatMap((p) => plantsNamed(p, index)).flatMap((p) => (p.size === 1 && ![...p].some((at) => inHeading.has(at)) ? index.bySymbol.get([...p][0])?.accepted_name ?? [] : [])) };
  }
  // The page's product data, or its share title and another heading, name a thing that has no word of this heading: "Red Maple" over a page about "Crimson King".
  const apart = (a: string, b: string) => { const x = keysOf(a), y = keysOf(b); return x.length > 0 && y.length > 0 && !x.some((w) => y.includes(w)); };
  const claimed = [data?.name, ...ownParts.map(cleanPlantName).filter((p) => (page.others ?? []).some((h) => keysOf(h).join(" ") === keysOf(p).join(" ")))].filter((c): c is string => !!c && !SHOP_NAME.test(c));
  if (shown?.symbol && named.every((r) => r.symbol === shown.symbol)) { const against = claimed.find((c) => apart(c, shown.name) && matchName(c, index, { suggest: false }).usda_symbol !== shown.symbol); if (against) return { ...plain, signals: heading, other: [against.slice(0, MAX_VALUE)] }; }
  const title: Title = shown?.symbol ? { ...plain, signals: heading } : plain, others = named.filter((r) => r.symbol !== (shown?.symbol ?? all.symbol));
  // Another heading may name a plant I can't read.
  const unread = more.filter((r) => !r.symbol && hasGroupWord(r.name, index) && !sameWords(r.name, first.name));
  if (new Set(named.map((r) => r.symbol)).size > 1 || unread.length) return { ...title, other: [...new Set([...others, ...unread].map(nameOf))] };
  if (shown?.symbol) {
    const about = all.symbol ? "same" : beside(all.name, shown.name, index);
    // "Red Maple | Green Acres" over "Red Maple (Acer rubrum)": the share title's own part reads as the same plant, and the rest names none.
    if (about === "other" && !data && og?.symbol === shown.symbol && !hasGroupWord(keysOf(all.name).filter((w) => !keysOf(og.name).includes(w)).join(" "), index)) return title;
    // "Oriental Bittersweet" under "Celastrus orbiculatus (Oriental Bittersweet)" says nothing the heading doesn't.
    if (about === "other" && keysOf(all.name).every((w) => keysOf(s.h1 ?? "").includes(w))) return title;
    return about === "same" ? title : about === "goods" ? plain : { ...title, other: [nameOf(all)] };
  }
  if (!all.symbol) return { ...plain, doubts: [nameOf(first)] };
  if (shown && holdsPlantWord(shown.name, index) && !sameWords(shown.name, all.name)) return { signals: heading, other: [], doubts: [nameOf(all)] };
  // The heading and the page's share title are the same words, and the product data has none of them: that is no shop's name.
  if (shown && og && data?.symbol && keysOf(shown.name).join(" ") === keysOf(og.name).join(" ") && !SHOP_NAME.test(shown.name) && !keysOf(shown.name).some((w) => keysOf(data.name).includes(w))) return { ...plain, other: [shown.name.slice(0, MAX_VALUE)] };
  // "Crimson King" over data that says "Red Maple" may be a maple I don't know. Only a shop's name says nothing about the plant.
  if (shown && apart(shown.name, all.name) && !DETAILS.test(shown.name) && !isShopsOwn(shown.name, shareParts, page.shop ?? [])) return { signals: heading, other: [], doubts: [nameOf(all)] };
  return plain;
}

/** Words that mean another kind of the plant, one a list may leave out. Never read as just a variety's name. */
const OTHER_KIND = /^(?:native|american|sterile|seedless|noninvasive)$/;
const JOINS = /[&+/]|\b(?:and|or|with|plus|vs|versus|spp?)\b/i;
const MAX_EXTRA_WORDS = 4;
/** "Japanese Barberry for Sale": these alone are no variety's name. */
const FILLER = /^(?:for|the|an?|in|of|by|to|from|on|at|your|our|trees?|shrubs?|bush(?:es)?|vines?)$/i;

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
  return typed.some((w) => OTHER_KIND.test(w)) || extra.length > MAX_EXTRA_WORDS ? null : extra.every((w) => FILLER.test(w)) ? "" : extra.join(" ").replace(new RegExp(QUOTE, "g"), "");
}

/**
 * The printed botanical name comes first, then the title.
 * - several plants printed, or a printed plant that isn't the title's: "Can't tell", with the names;
 * - the same plant: that plant, with the variety the title gives, or else the one variety the product's own part of the page gives;
 * - a title I can't read alone: the plant printed in the product's own part, if the title holds a name of it and nothing that points to
 *   another plant. The title's other words go along as the variety, because a law can leave a variety out;
 * - nothing printed: the title alone, as before.
 */
export function readShopPage(page: ShopSignals, printed: Printed[], index: NameIndex, listed: Listed, alsoNamed: string[][] = []): ShopRead | null {
  const { signals: s, other, doubts } = titleOf(page, index);
  const read = readTitleAnd(s, other, [...printed, ...strays(page, s, printed, index)], index, listed);
  if (!read && page.h1 && isShopName(page.h1)) return { name: cleanPlantName(page.h1) || squash(page.h1), from: "title", clash: { why: "shop", plants: [] } };
  const agree = [...doubts.map((d) => [d]), ...alsoNamed, ...titleDoubts(page, index)];
  return read && agree.length ? { ...read, printed: agree } : read;
}
const dataName = (page: ShopSignals, index: NameIndex): string => readPage({ jsonLd: page.jsonLd, ogTitle: null, h1: null, labelled: null }, index)?.name ?? "";
/** What the share title, the data and other big headings call the product. Every part of the share title counts, except the shop's own name. */
export function productTitles(page: ShopSignals, index: NameIndex): string[] {
  const heading = keysOf(page.h1 ?? ""), glued = (t: string) => normalizeKey(t).replace(/ /g, ""), shops = (page.shop ?? []).map((n) => glued(n.replace(/^www\./, "")));
  const isShops = (t: string) => isShopName(t) || (SHOP_NAME.test(t) && !THING.test(t) && !GOODS.test(t) && !hasGroupWord(t, index)) || shops.some((n) => { const p = glued(t); return p.length > 2 && (n === p || (p.length > 5 && n.startsWith(p))); });
  const tidy = (parts: string[]) => parts.map((t) => squash(t).slice(0, MAX_LINE)).filter((t) => t && !isShopName(t)), shares = (p: string) => keysOf(p).some((w) => heading.includes(w));
  return [...tidy([dataName(page, index)]), ...tidy((page.ogTitle ?? "").split(SHARE_SPLIT)).filter((p) => !isShops(p)), ...tidy(page.others ?? []).filter((p) => shares(p) || GOODS.test(p) || THING.test(p) || OTHER_THING.test(p))];
}
/** What the page's data says its product is: "Category: Wallpaper". */
export function dataKinds(jsonLd: string[]): string[] {
  const found: string[] = [];
  const look = (v: unknown, depth: number): void => {
    if (depth > 6 || found.length > 20 || typeof v !== "object" || v === null) return;
    if (Array.isArray(v)) { for (const one of v) look(one, depth + 1); return; }
    const o = v as Record<string, unknown>;
    if (/product/i.test(String(o["@type"]))) for (const kind of [o.category, o.material].flat()) if (typeof kind === "string") found.push(`Category: ${squash(kind.slice(0, MAX_LINE))}`);
    for (const key of ["@graph", "mainEntity"]) look(o[key], depth + 1);
  };
  for (const text of jsonLd) try { look(JSON.parse(text), 0); } catch { /* broken data is never read */ }
  return found;
}
/** What the share title and the page's data say that my own reader can't use: a Latin name my data doesn't have, or a thing ("Red Maple Cutting Board"). An empty entry agrees with no plant. */
function titleDoubts(page: ShopSignals, index: NameIndex): string[][] {
  const heading = keysOf(page.h1 ?? ""), data = dataName(page, index);
  const parts = [data, ...(page.ogTitle ?? "").split(SHARE_SPLIT)].map((t) => squash(t).slice(0, MAX_LINE)).filter(Boolean);
  const about = parts.filter((p) => (GOODS.test(p) || OTHER_THING.test(p)) && keysOf(p).some((w) => heading.includes(w)));
  return [...about.map(() => []), ...[page.h1 ?? "", ...parts].flatMap((p) => p.split(/[()[\],;:]/)).flatMap((p) => { const name = strangeLatin(p, false, index); return name ? [[name]] : []; })];
}
/** The heading, the share title or the data can print the Latin name of another plant than the one I read there: "Red Maple - Acer platanoides". */
function strays(page: ShopSignals, s: PageSignals, printed: Printed[], index: NameIndex): Printed[] {
  const symbolIn = (name: string | undefined) => (name ? matchName(tidyName(name), index, { suggest: false }).usda_symbol : null);
  const symbol = symbolIn(readPage({ ...s, labelled: null }, index)?.name) ?? symbolIn((printed.find((p) => p.own) ?? printed[0])?.name), plant = symbol ? index.bySymbol.get(symbol) : undefined;
  if (!plant) return [];
  const own = [plant.accepted_name, ...plant.synonyms].map(binomial);
  const said = [page.h1, page.ogTitle, readPage({ jsonLd: page.jsonLd, ogTitle: null, h1: null, labelled: null }, index)?.name].map((t) => squash(t ?? "").slice(0, MAX_LINE));
  return said.flatMap((t) => latinAnywhere(t, index)).filter(({ name }) => !own.includes(binomial(name)) && !namesThis(name, plant, index)).map(({ name }) => ({ name, own: false }));
}
function readTitleAnd(s: PageSignals, other: string[], printed: Printed[], index: NameIndex, listed: Listed): ShopRead | null {
  const alone = readPage({ ...s, labelled: null }, index);
  if (!alone || (!printed.length && !other.length)) return alone;
  const find = (name: string) => matchName(name, index, { suggest: false }), symbolOf = (name: string) => find(name).usda_symbol;
  const nameOf = (symbol: string | null, words: string): string => (symbol ? index.bySymbol.get(symbol)?.accepted_name : undefined) ?? LATIN.exec(words)?.[0] ?? words;
  if (other.length) {
    const plants = [nameOf(symbolOf(alone.name), alone.name), ...other, ...printed.map((p) => { const tidy = tidyName(p.name); return nameOf(symbolOf(tidy), tidy); })];
    return { ...alone, clash: { why: "several", plants: [...new Set(plants)] } };
  }
  const first = printed.find((p) => p.own) ?? printed[0], label = tidyName(first.name), symbol = symbolOf(label), titleMatch = find(alone.name), titlePlant = titleMatch.usda_symbol;

  const titleTaxon = titlePlant ? index.bySymbol.get(titlePlant) : undefined;
  const kinds = new Map(printed.map((p) => { const tidy = tidyName(p.name), at = symbolOf(tidy) ?? (titleTaxon && namesThis(p.name, titleTaxon, index) ? titlePlant : null); return [at ?? binomial(tidy), nameOf(at, tidy)] as const; }));
  const inside = new Set(printed.flatMap((p) => plantsIn(p.name, index)));
  if (kinds.size > 1 || inside.size > 1) {
    const onPage = kinds.size > 1 ? [...kinds.values()] : [...inside].map((at) => nameOf(at, "")), title = titlePlant ? [nameOf(titlePlant, "")] : [];
    return { ...alone, clash: { why: "several", plants: [...new Set([...title, ...onPage])] } };
  }
  if (titlePlant) {
    const own = index.bySymbol.get(titlePlant)!;
    if (!namesThis(first.name, own, index)) return { ...alone, clash: { why: "differ", plants: [own.accepted_name, nameOf(symbol, label)] } };
    const varieties = new Set(printed.map((p) => normalizeKey(tidyName(p.name)))); // with and without a variety is two answers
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
