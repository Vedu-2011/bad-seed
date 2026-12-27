/**
 * What the title itself says against the AI's plant. The AI may fill in what a title leaves open, but it may never go against a word that is
 * printed there, and it may never pick an unlisted plant when the title could just as well mean a listed one.
 */
import { normalizeKey } from "../clean";
import { type NameIndex } from "../match";
import type { Taxon } from "../schema";
import { isPlainListing } from "./plain-listing";
import { forwards, nameWords, oneSlip, ORDINARY, plainLetters, sameLatin, single, usdaPlant, wordsOf, type Listed } from "./name-words";

/** Things sold for a plant, or made to look like one. "Vase-shaped" and "ground cover" are about real plants, so "vase" alone counts and "cover" doesn't. */
export const GOODS = new RegExp(`\\b(?:${`fertilizers? aprons? art artificial assortment bandanas? banners? blankets? bookmarks? books? bouquet bowls? bracelets? brooch(?:es)? calendars? candles? canvas capsules? cards? charcoal chips coasters? collection control cookies? cookie cutters? costumes? crochet curtains? cutters? decals? decor decorations? doormats? dried
diffusers? earrings? embroidery essence extract fabric fake faux feed figurines? firewood food frames? furniture garlands? gloves? gummies herbicides? hood(?:y|ie|ies) jam jars? jelly jewelry jigsaws? journals? keychains? keyrings? killers? kits? labels? lapel lotion lumber magnets? masks? mats? mix mousepads? mugs? mulch napkins? necklaces? notebooks? oil ornaments? ovens? paintings? pendants? patterns? pens? perfume pesto phone
pillows? planters? plaques? plastic plates? platters? posters? potpourri preserved prints? pruners? puzzles? quilts? remover rugs? sachets? salve scar(?:f|ves) shears shirts? signs? silk soap socks? soil spray stands? stationery statues? stencils? stickers? storage sweaters? sweatshirts? syrup tapestr(?:y|ies) tattoos? tea tiles? tins? tinctures? tools?
totes? towels? toys? trellis(?:es)? tumblers? wallets? wristbands? yarn vases?(?![-\\s]*shaped) wallpaper weaving wreaths?`.split(/\s+/).join("|")}|variety pack|cutting boards?)\\b`, "i");
/** The title says it is about something else than the plant it names: "not English ivy", "English ivy alternative", "looks like English ivy". "Fern-like" says how a plant looks. */
export const OTHER_THING = /\b(?:alternatives?|replac(?:e|es|ing|ements?)|substitutes?|instead|look[- ]?a?likes?|unlike|resembl(?:es?|ing)|similar|mistaken|confused|companions?|pairs? (?:\w+ )?with|not|non|never|isn['’]?t|aren['’]?t)\b|(?<![-\p{L}])like\b|\bthan\b/iu;
/** Words for another kind of a listed plant, one a list may leave out or never meant. */
const OTHER_KIND = /^(?:native|american|sterile|seedless|noninvasive)$/;
const JOINS = /[&+,;/|[\]\t•·、・‧∙●▪■◦»«›‹>~*→✦★]|\b(?:and|or|with|plus|vs|versus)\b/i;
/** Where one plant's words may stop and another's start. */
const PARTS = /[&+,;/|()[\]•·、・‧∙●▪■◦»«›‹>~*→✦★]|\s[-–—]+\s|\b(?:and|or|with|plus|vs|versus)\b/i;
/** Sizes and counts: "1 gal", "3 pack". */
const SIZE_WORD = /^(?:gal|gallons?|qt|quarts?|pint|pot|pots|inch|inches|in|ft|feet|cm|pack|packs|count|ct|plugs?|trees?|shrubs?|bush|bushes|vines?|seeds?|seedlings?|bulbs?|bare|roots?|x)$/;
/** What stands between the things in a list. A dash or round brackets can also stand between two names of one plant. */
const LIST = /[&+,;/|[\]\t•·、・‧∙●▪■◦»«›‹>~*→✦★]|\b(?:and|or|with|plus|vs|versus)\b/i;
export const LIST_PARTS = new RegExp(LIST.source, "gi");
/** A size, a price or a count of its own: "1 gal", "$12", "2 x". */
const SIZED = /[$€£]\s?\d|\d\s*(?:"|”|″|gal|gallons?|qt|quarts?|pints?|pots?|inch(?:es)?|in|ft|feet|cm|packs?|count|ct|plugs?|plants?|trees?|shrubs?|bush(?:es)?|vines?|bulbs?|x)(?!\p{L})|^\s*\d+\s+\p{L}/iu;
/** Words about the plant that is on sale, which make no plant of their own: "shade tree", "2 ft tall". */
const ABOUT = /^(?:tall|wide|high|height|width|zones?|usda|hardy|hardiness|shade|sun|full|part|partial|flowering|blooming|climbing|deciduous|ornamental|privacy|fast|growing|grower|fruit|fruiting|outdoor|indoor|garden|landscape|landscaping|ground|cover|groundcover|dwarf|mature|established|healthy|starter|nursery|grown|container|containers|pack|each|per|for|sale|free|shipping|ships?|shipped|now|your|yard|to|of|in|a|an|beautiful|showy|fragrant|deer|resistant|drought|tolerant|low|maintenance|easy|care|and|with|green|red|white|pink|purple|blue|yellow|orange|foliage|flowers?|blooms?|blossoms?|leaf|leaves|fall|spring|summer|winter|color|colour)$/;
const KIND_OF_PLANT = /^(?:vines?|plants?|weeds?|grass(?:es)?|ferns?|trees?|shrubs?|bush(?:es)?|flowers?|lil(?:y|ies)|palms?|cactus|moss)$/;
/** The words of a part that could name something: no sizes, no shop words, nothing about the plant on sale. */
export const naming = (part: string): string[] => plainLetters(part).split(/[^\p{L}]+/u).filter((w) => w && !SHOP_WORDS.test(w) && !SIZE_WORD.test(w) && !ABOUT.test(w));

/** The title is a list of more than one thing: two parts with a size of their own, two counts, or a part that says what kind of plant it is and isn't this one ("dog strangling vine"). */
function isList(title: string, isIts: (part: string) => boolean): boolean {
  const parts = title.split(LIST).filter((p) => /\p{L}/u.test(p));
  if ((title.match(/(?<![\p{L}\p{N}.$#-])\d+\s*(?:x\s+)?(?=\p{L}{3,})/giu) ?? []).filter((m) => !SIZE_WORD.test(plainLetters(title.slice(title.indexOf(m) + m.length)).split(/[^\p{L}]+/u)[0])).length > 1) return true;
  if (parts.length < 2) return false;
  if (parts.filter((p) => SIZED.test(p) && naming(p).length).length > 1) return true;
  return parts.some((p) => { const all = plainLetters(p).split(/[^\p{L}]+/u).filter(Boolean), last = all.filter((w) => !SIZE_WORD.test(w) || KIND_OF_PLANT.test(w)).at(-1); return last !== undefined && KIND_OF_PLANT.test(last) && naming(p).length > 0 && all.length > 1 && !isIts(p); });
}

/** Words a shop puts in front of any plant. */
const SHOP_WORDS = /^(?:live|fresh|organic|potted|plants?|large|small|big|young|rare|perennial|annual|evergreen|the|new)$/;
/** Latin words that are also sold as a variety's name ("Variegata"). They speak against a plant only when its genus has a species called that. */
const VARIETY_LATIN = /^(?:variegat|alb|nan|compact|aure|rose|rubr|superb|grandiflor|gracillim|zebrin|purpure|atropurpure|pendul|glauc|erect|fastigiat|plen|flore|major|minor|maxim|splenden|elegan|magnific|robust|prostrat)(?:a|us|um|is|e|s|i|ior|iu)?$/;
const LATIN_END = /(?:ensis|ense|oides|folia|folium|folius|ata|atum|atus|osa|osum|osus|ica|icum|icus|ana|anum|anus|ina|inum|inus|ii|ella|ellum|escens|ifera|iferum|ulata|ulatum)$/;

export type Against = "mixed_letters" | "goods" | "about_something_else" | "another_kind" | "other_species_word" | "other_genus" | "other_everyday_name" | "two_plants" | "could_be_listed" | "only_a_group_word" | "words_left_over" | "not_a_plain_listing";

const latinWords = (name: string): string[] => plainLetters(name).replace(/[×✕]/g, " ").split(/[^\p{L}-]+/u).filter((w) => w.length > 2);

/** `listedBy`: a genus or a naming word ("maple") that a plant on my lists goes by. */
interface Latin { epithets: Set<string>; listedBy: Map<string, Set<string>>; listedWords: Set<string> }
const kept = new WeakMap<NameIndex, Map<Listed, Latin>>();
function latinOf(index: NameIndex, listed: Listed): Latin {
  const mine = kept.get(index) ?? new Map<Listed, Latin>();
  kept.set(index, mine);
  const old = mine.get(listed);
  if (old) return old;
  const listedBy = new Map<string, Set<string>>(), listedWords = new Set<string>();
  for (const symbol of listed) {
    const t = index.bySymbol.get(symbol);
    if (!t) continue;
    const naming = t.common_names.map((n) => wordsOf(forwards(n)).at(-1)).filter((w): w is string => w !== undefined && !ORDINARY.has(w));
    for (const w of new Set([...[t.accepted_name, ...t.synonyms].map((n) => single(latinWords(n)[0])), ...naming])) listedBy.set(w, (listedBy.get(w) ?? new Set<string>()).add(symbol));
    for (const w of t.common_names.flatMap(wordsOf)) if (!ORDINARY.has(w)) listedWords.add(w);
  }
  const made = { epithets: new Set([...index.species.values()].flatMap((s) => [...s])), listedBy, listedWords };
  mine.set(listed, made);
  return made;
}

/** A part of the title that is only another plant's one-word name: the second half of "Eastern redbud 1 gal, holly 1 gal". */
function namesOtherAlone(title: string, isKin: (t: Taxon) => boolean, ownGenera: ReadonlySet<string>, index: NameIndex): boolean {
  const { genera } = nameWords(index), parts = title.split(PARTS).map((p) => plainLetters(p).split(/[^\p{L}]+/u).filter((w) => w && !SHOP_WORDS.test(w) && !SIZE_WORD.test(w)));
  return parts.filter((p) => p.length).length > 1 && parts.some((p) => {
    if (p.length !== 1) return false;
    const w = p[0], hits = [w, single(w), w.replace(/s$/, "")].flatMap((k) => index.byKey.get(k) ?? []), group = genera.get(single(w));
    if (ownGenera.has(w) || (group && [...ownGenera].some((g) => group.has(g)))) return false;
    return group !== undefined || index.species.has(w) || (hits.length > 0 && !hits.some((h) => isKin(h.taxon)));
  });
}

/** Letters that aren't ours. They may look like ours ("Bսrning" with an Armenian u), or name a plant I can't read. */
const STRUCK = /\p{L}[\u0334-\u0338\u20d2\u20d3\u20e5\u20e6\u20ea\u20eb]/u; // a line through a letter says the word doesn't count
const oddLetters = (title: string): boolean => STRUCK.test(title.normalize("NFKD")) || title.normalize("NFKD").split(/[^\p{L}\p{M}]+/u).some((w) => !/^[a-zæœøßłðþ\p{M}]*$/iu.test(w));

/** A variety's name in quotes. */
const VARIETY = /(?<![\p{L}\d])['‘"“]([^'‘’"“”]{2,40})['’"”](?!\p{L})/gu;
/** The title with each variety in quotes standing apart, so "Eastern Redbud 'Forest Pansy'" isn't about a pansy. A quoted word that a plant on my lists goes by stays where it is. */
const varietyApart = (title: string, keep: boolean, listedBy: ReadonlyMap<string, unknown>): string =>
  title.replace(VARIETY, (all, name: string) => (wordsOf(name).some((w) => listedBy.has(w)) ? all : keep ? ` | ${name} | ` : " "));
/** A word right before a quote that makes what is quoted a second thing. */
const JOINED_QUOTE = /(?<![\p{L}\d])(?:x|×|by|for|n|and|with|on|from|of|to|in|near|under|w)[\s/.]*$/iu;
/** Words of a sentence, and of things that are no plant. A variety's name has none of them. */
const SAYS = /^(?:no|not|none|it|its|is|isnt|are|this|that|a|an|only|too|also|free|included|plus|photo|photos|picture|pictures|image|pdf|seedling|seedlings|lamp|gift|copy)$/;
/** Words that say how a plant grows or is sold. They never tell one plant from another, so they may stand anywhere. */
const NO_NAME = /^(?:tall|wide|high|height|width|zones?|usda|hardiness|sun|full|part|partial|flowering|blooming|deciduous|ornamental|privacy|fast|growing|grower|fruiting|outdoor|indoor|landscape|landscaping|groundcover|mature|established|healthy|starter|nursery|grown|containers?|each|per|for|sale|free|shipping|ships?|shipped|now|your|yard|to|of|in|a|an|deer|resistant|drought|tolerant|low|maintenance|easy|care|and|with|x|by|size|quart|trade|bareroot|bare|root|roots|rooted|well|cutting|cuttings|qty|quantity|set|lot|var|ssp|subsp|cv)$/;
/** "Tree", "bush" and "vine" say how a plant grows, and "Sweet Pea Bush" is no sweet pea: the word has to fit this plant. Growth forms come from USDA. */
function growsSo(word: string, plant: Taxon): boolean {
  const w = single(word), habit = plant.growth_habit;
  if (w === "tree") return !habit || habit === "unknown" || /tree|shrub/.test(habit);
  if (w === "bulb") return !/tree|shrub|vine/.test(habit);
  return /^(?:bush|bushe|shrub)$/.test(w) ? /shrub/.test(habit) : !/^(?:vine|climber)$/.test(w) || /vine/.test(habit);
}
/** "Small celandine", "annual mugwort" and "evergreen bittersweet" are other plants than celandine, mugwort and bittersweet. Before the name these words are part of it. */
const MAY_NAME = /^(?:large|small|big|tall|young|rare|new|perennial|annual|evergreen|deciduous|flowering|blooming|fruiting|ornamental|outdoor|indoor)$/;
/** After the name they are too ("celandine, small"), unless a word for a plant on sale follows: "lavender perennial plant". */
const ON_SALE = /^(?:plants?|trees?|shrubs?|bush(?:es)?|vines?|seeds?|seedlings?|bulbs?|pots?|containers?|plugs?|size)$/;
/**
 * Words that are fine in one place and speak of another thing in the next: "drought tolerant" and "kudzu tolerant", "free shipping" and "kudzu free",
 * "English ivy for shade" and "pots for English ivy", "easy care" and "English ivy care".
 */
function turnsAway(part: string[], i: number, its: ReadonlySet<number>): boolean {
  const w = part[i], before = part[i - 1] ?? "", after = part[i + 1] ?? "", name = Math.min(...its);
  if (MAY_NAME.test(w)) return its.size > 0 && (i < name || (its.has(i - 1) && !ON_SALE.test(after)));
  if (/^(?:for|with|in|to)$/.test(w)) return its.size > 0 && i < name;
  if (/^(?:resistant|tolerant)$/.test(w)) {
    let from = i - 1;
    while (from >= 0 && /^(?:deer|drought|sun|and)$/.test(part[from])) from--;
    return from === i - 1 || (its.has(from) && part[from + 1] === "and");
  }
  if (w === "free") return !/^(?:shipping|ship)$/.test(after);
  if (/^(?:care|maintenance)$/.test(w)) return !/^(?:easy|low)$/.test(before);
  if (w === "shipping") return !/^(?:free|fast|for|with|and)$/.test(before) && !/^(?:now|in|to|free)$/.test(after);
  if (w === "landscaping") return !/^(?:for|and|in)$/.test(before);
  if (w === "growing") return !/^(?:fast|low)$/.test(before);
  if (/^(?:set|lot)$/.test(w)) return after !== "of";
  // "Deer resistant" and "deer and drought tolerant", but "Red Maple deer" may be a wooden one.
  if (/^(?:deer|drought)$/.test(w)) return !part.slice(i + 1, i + 4).some((x) => /^(?:resistant|tolerant)$/.test(x));
  if (w === "trade") return !/^(?:gal|gallons?|pots?|quart|qt|size)$/.test(after);
  if (w === "privacy") return !/^(?:trees?|shrubs?|bush(?:es)?|plants?|vines?)$/.test(after);
  if (w === "part") return !/^(?:sun|shade)$/.test(after);
  if (/^(?:height|width)$/.test(w)) return its.size > 0 && i < name;
  return /^(?:pots?|containers?|roots?|nursery|growers?|landscap(?:e|ing))$/.test(w) && (its.has(i - 1) || before === "and" || (/^(?:trees?|shrubs?|bush(?:es)?|vines?|plants?)$/.test(before) && its.has(i - 2))) && !/^(?:grown|pots?|containers?)$/.test(after);
}
/** A part that ends in a joining word points at the plant instead of naming it ("containers for:", "resistant to:"), and pots with no size of their own are what is for sale. */
const POINTS_AT = /(?<!\p{L})(?:for|to|of|with|by|from|on|under|near)\s*(?:[^\p{L}\p{N}\s$#-]|\s-+\s|$)/u, SET_OF_POTS = /(?<!\p{L})(?:sets?|lots?|packs?) of \d*\s*(?:\p{L}+ ){0,2}(?:pots?|containers?|planters?)(?!\p{L})/u;
/** Sold by length, like a cloth, or pots and services with their own "for sale". */
const BY_LENGTH = /(?<!\p{L})(?:by|per) (?:the |a )?(?:yards?|foot|feet|meters?|metres?|inch|roll)(?!\p{L})/u;
/** "Your container for sale", "Yard for sale". A plant in a container, or in a 3 gallon container, may be for sale. */
const SELLS_POTS = /(?<!\p{L})(?<!(?:in|in a|gal|gallon|qt|quart|inch) )(?:pots|containers?|planters?|nursery|nurseries|landscap(?:e|ing)|shipping|yards?|gardens?|root|cuttings? by \p{L}+) for (?:sale|rent|hire)(?!\p{L})/u;
/** "3D", and three measures in a row, are a print's or a board's. */
const MEASURED = /(?<![\p{L}\d])3[\s-]?d(?![\p{L}\d])|\d\s*(?:ft|feet|in|inch|inches|cm)?\s*[x×]\s*[\d/]+\s*(?:ft|feet|in|inch|inches|cm)?\s*[x×]\s*\d/u;
/** Letters that stand alone spell a word nobody checked: "F A K E", "H-O-S-T-A". */
const SPELLED = /(?<![\p{L}\p{M}])(?:\p{L}[^\p{L}\p{M}\p{N}]+){2,}\p{L}(?![\p{L}\p{M}])/u;
/** A word for a plant on the other side of "and", "&", "with" or "/" is a second plant, also when it says only its kind: "Red Maple & evergreen climber". */
const STRONG_JOIN = /[&+/]|(?<!\p{L})(?:and|or|with|plus|n)(?!\p{L})/u;
const PLANT_THING = /^(?:vines?|plants?|weeds?|grass(?:es)?|ferns?|trees?|shrubs?|bush(?:es)?|flowers?|palms?|cactus|moss|climbers?|groundcovers?|plugs?|seeds?|seedlings?|bulbs?|cuttings?|starters?)$/;
const PLANT_SORT = /^(?:perennials?|annuals?|evergreens?|rare|potted|ornamental|live|indoor|outdoor)$/;
/** Pictures that go with any plant for sale. A chair or a shoe says what is really for sale. */
const PLANT_PICTURE = /[🌱🌿🍀☘🍁🍂🍃🌲🌳🌴🌵🌾🌷🌸🌹🌺🌻🌼💐🪴🪻🪷🏵🌞☀💧💦❄⭐🌟✨🔥✅✔☑❤💚💜💛🧡💙♥🚚📦🆕©®™▪▫◼◻▶◀→➡]/gu;
/** An "x" with no number beside it is a cross: "Acer x Red Maple". "3 x" and "12 in x 12 in" are counts and sizes. */
const CROSSED = /(?<![\p{L}\p{M}])(?<!\d\s*(?:["”″']|in|inch|inches|ft|feet|cm)?\s*)[x×✕](?!\s*\d)(?![\p{L}\p{M}])/iu;
const sellsAround = (line: string): boolean => (/(?<!\p{L})(?:height|width|zones?)(?!\p{L})/u.test(line) && !/\d/.test(line)) || POINTS_AT.test(line) || SET_OF_POTS.test(line) || BY_LENGTH.test(line) || SELLS_POTS.test(line) || SPELLED.test(line) || MEASURED.test(line)
  || line.split(/[,;:|()[\]]|\s-+\s/).some((part) => /(?<!\p{L})(?:pots|containers?|pot)\s*$/u.test(part) && !/\d|(?<!\p{L})(?:in|gal|gallon|quart|qt|pint|trade|inch|deep|grown)(?!\p{L})/u.test(part));
/**
 * A word next to the plant's name that turns it into something else: "small celandine", "pots for English ivy", or a word some other plant goes by.
 * `isOther` says which left-over words count. For an answer that is every one of them: it may be another plant, or a thing named after this one ("English Ivy Privacy
 * Screen"), and nobody can list all of those. For a guess a word that is in no plant's name ("Zorblet") may stay, because it is most often a variety's.
 */
function turnedInto(printed: string, title: string, plant: Taxon, epithets: ReadonlySet<string>, isGuess: boolean, isGenus: (w: string) => boolean, isGroup: (w: string) => boolean, isOther: (w: string) => boolean, isOtherGroup: (w: string) => boolean = () => false): boolean {
  const free = (w: string) => w.length < 2 || SHOP_WORDS.test(w) || ((SIZE_WORD.test(w) || w === "climber") && growsSo(w, plant)) || NO_NAME.test(w);
  // "Wood's rose" is no wood rose, so the "s" stays here. "Broad-leaved", "broad leaf" and "broadleaf" are one word.
  const letters = (t: string) => plainLetters(t.replace(/['’]s(?!\p{L})/giu, "s"));
  const wordList = (t: string) => letters(t).split(/[^\p{L}]+/u).filter(Boolean).map((w) => w.replace(/lea[fv]ed$/, "leaf").replace(/flowered$/, "flower"));
  const names = [plant.accepted_name, ...plant.synonyms, ...plant.common_names, ...plant.common_names.map(forwards)].map(wordList).filter((n) => n.length);
  // "Knapweed, spotted" is one name written backwards, and the dot in "var." ends no part.
  let line = letters(title).replace(/\b(var|ssp|subsp|cv|spp?|f)\./g, "$1 ");
  for (const n of names) if (n.length > 1) line = line.replace(new RegExp(`(?<!\\p{L})${n.at(-1)}\\s*,\\s*${n.slice(0, -1).join("\\s+")}(?!\\p{L})`, "gu"), n.join(" "));
  line = line.replace(/,\s*(?=(?:large|small|big|tall|perennial|annual|evergreen|deciduous)(?!\p{L}))/gu, " ");
  // Parts with only shop words can still say that something else is for sale: "Pots for: English Ivy", "English Ivy | Set of 2 pots".
  if (!isGuess && sellsAround(line)) return true;
  if (!isGuess && /\p{Extended_Pictographic}/u.test(title.replace(PLANT_PICTURE, ""))) return true;
  if (!isGuess && !/[×✕]/.test([plant.accepted_name, ...plant.synonyms].join(" ")) && CROSSED.test(title)) return true;
  const itsOwn = (w: string) => single(w) === single(wordList(plant.accepted_name)[0]) || isGroup(w) || names.some((n) => n.some((own, j) => (j === n.length - 1 && single(w) === single(own)) || sameLatin(w, own)));
  if (!isGuess) {
    // "Lot for sale" and "yard sale": what stands before "sale" is what is for sale.
    const sold = [...line.matchAll(/(\p{L}+)[^\p{L}\d]*?\s+(?:for (?:sale|rent|hire|trade|swap)|sale)(?!\p{L})/gu)].map((m) => m[1]);
    if (sold.some((w) => !/^(?:for|on|containers?)$/.test(w) && !itsOwn(w) && !KIND_OF_PLANT.test(w) && !SIZE_WORD.test(w) && !SHOP_WORDS.test(w))) return true;
    const sides = line.split(STRONG_JOIN).map(wordList), first = sides.findIndex((p) => p.some(itsOwn));
    if (sides.some((p, i) => !p.some(itsOwn) && p.some((w) => PLANT_THING.test(w) || (i > first && PLANT_SORT.test(w))))) return true;
  }
  const bits = line.split(/[^\p{L}\p{M}\s-]|\s-+\s|\s-+|-+\s/u).map(wordList), parts = bits.filter((p) => p.some((w) => !free(w)));
  if (!isGuess && bits.some((p) => p.length > 0 && !parts.includes(p) && p.some((w, i) => !/^(?:set|lot)$/.test(w) && turnsAway(p, i, new Set())))) return true;
  const genus = single(wordList(plant.accepted_name)[0]);
  // Only the last word of a name can be many: "sugar maples", but "woods rose" is no wood rose.
  const same = (a: string, b: string, last: boolean) => (last && single(a) === single(b)) || sameLatin(a, b);
  const own = [plant.accepted_name, ...plant.synonyms].flatMap(latinWords), quoted = [...printed.matchAll(VARIETY)].map((m) => wordList(m[1]));
  // A species word in quotes that isn't this plant's names another one, also when my data doesn't have that one.
  if (quoted.some((q) => q.some((w) => !VARIETY_LATIN.test(w) && !own.some((o) => sameLatin(w, o)) && (epithets.has(w) || (w.length > 5 && LATIN_LOOK.test(w)))))) return true;
  // "Redbud by 'Snake Plant'" and "'Limelight Hydrangea'": a joining word before the quote, or another genus or kind of plant at its end, makes it a second thing.
  if (!isGuess && [...printed.matchAll(VARIETY)].some((m) => {
    const said = wordList(m[1]), last = said.at(-1) ?? "";
    if (JOINED_QUOTE.test(printed.slice(0, m.index)) || said.length > 4 || (said.length > 1 && (KIND_OF_PLANT.test(last) || said.some((w) => SAYS.test(w) || (isGenus(w) && w !== genus) || isOtherGroup(w))))) return true;
    // A variety's name stands right beside its plant's. "Red Maple for your yard 'Photo Only'" says something else in quotes.
    const beside = [wordList(printed.slice(0, m.index)).at(-1), wordList(printed.slice(m.index + m[0].length))[0]];
    return !beside.some((w) => w !== undefined && (KIND_OF_PLANT.test(w) || /^(?:cv|var|variety|cultivar)$/.test(w) || isGroup(w) || names.some((n) => n.some((own, j) => same(w, own, j === n.length - 1)))));
  })) return true;
  // 'Red maple, "Chanticleer"': a name in quotes in a part of its own may be another plant's.
  if (printed.replace(VARIETY, (q) => q.replace(/[^\p{L}'‘’"“”\s]/gu, " ")).split(LIST).some((p) => p.search(VARIETY) >= 0 && !wordList(p.replace(VARIETY, " ")).some((w) => !free(w)))) return true;
  return parts.some((part) => {
    const its = new Set<number>();
    for (const n of names) for (let i = 0; i < part.length; i++) {
      // "butter cup" for "buttercup": the same letters in other words.
      let to = i, run = "";
      while (to < part.length && run.length < n.join("").length) run += part[to++];
      const fits = single(run) === single(n.join("")) ? to - i : i + n.length <= part.length && n.every((w, j) => same(part[i + j], w, j === n.length - 1)) ? n.length : 0;
      for (let j = 0; j < fits; j++) its.add(i + j);
    }
    part.forEach((w, i) => { if (single(w) === genus || isGroup(w)) its.add(i); });
    return part.some((w, i) => !its.has(i) && (free(w) ? turnsAway(part, i, its) : isOther(w)));
  });
}
/** Is the name in quotes another plant's whole everyday name ('Common Hackberry')? One word ('Lampshade') or a made-up name ('Forest Pansy') is a variety's name. */
const quotesOtherPlant = (title: string, isKin: (t: Taxon) => boolean, index: NameIndex): boolean => [...title.matchAll(VARIETY)].some((m) => {
  const key = normalizeKey(m[1].replace(/[^\p{L}\p{M}\s'’-]+/gu, " ").trim()), hits = key.includes(" ") ? index.byKey.get(key) ?? index.byKey.get(key.replace(/s$/, "")) ?? [] : [];
  return hits.length > 0 && !hits.some((h) => isKin(h.taxon));
});
/** "Texas umbrella tree" is another tree than umbrella tree: English names grow at the front. True when no whole name of the plant stands without such a word before it. */
const namesInFront = (words: string[], whole: number[][]): boolean => !whole.some(([from]) => words.slice(0, from).every((w) => w.length < 2 || SHOP_WORDS.test(w) || SIZE_WORD.test(w) || NO_NAME.test(w)));
/** Everyday names that a list prints beside its plant and that my names data doesn't have. The AI may not say which plant they mean. */
const LIST_PRINTS = /\b(?:thorny acacias?|gum arabic trees?|swamp morning[\s-]?glor(?:y|ies)|exotic bur[\s-]?reeds?|three[\s-]cornered jacks?|devil thorns?|giant sensitive[\s-]?plants?|(?:apricot|one[\s-]?leaf|two[\s-]?leaf|red|yellow) cape[\s-]?tulips?|(?:marine|slender) naiads?|(?:little )?floating hearts?|water clovers?|kapok trees?|mile[\s-]a[\s-]minute weeds?|wand loosestrifes?|black swallow[\s-]?worts?|asiatic dewflowers?|wart[\s-]?removing herbs?)\b/u;
/** "Kudzoo" for "kudzu": the same consonants, in a word that is no plant's. */
const soundsLike = (a: string, b: string): boolean => {
  if (b.length < 5 || Math.abs(a.length - b.length) > 2) return false;
  const bones = (w: string) => w[0] + w.slice(1).replace(/[aeiouy]/g, "").replace(/(.)\1+/g, "$1");
  return bones(a).length > 2 && bones(a) === bones(b);
};
/** How a Latin species word ends. */
const LATIN_LOOK = /(?:ensis|ense|oides|folia|folium|folius|ata|atum|atus|osa|osum|osus|ica|icum|icus|ana|anum|anus|ina|inum|inus|ii|escens|ifera|iferum|ulata|ulatum|petalum|carpa|carpum|florum|flora)$/;

/**
 * The first thing in the title that speaks against this plant, or null. For an answer every word has to be explained. With `guess`, a word that is in no
 * plant's name may be left over, and a group's word ("maple") may do: that is enough to show the shopper what the AI thinks, and never enough for an answer.
 */
export function titleAgainst(title: string, plant: Taxon, index: NameIndex, listed: Listed, guess = false): Against | null {
  if (oddLetters(title)) return "mixed_letters";
  if (GOODS.test(title)) return "goods";
  if (OTHER_THING.test(title)) return "about_something_else";
  const ownWords = new Set([plant.accepted_name, ...plant.synonyms, ...plant.common_names].flatMap(wordsOf));
  if (LIST_PRINTS.test(plainLetters(title))) return "could_be_listed";
  if (listed.has(plant.usda_symbol) && wordsOf(title).some((w) => OTHER_KIND.test(w) && !ownWords.has(w))) return "another_kind";
  const { known, genera } = nameWords(index), { epithets, listedBy, listedWords } = latinOf(index, listed), typed = latinWords(title), everyday = (w: string) => known.has(single(w)) || ORDINARY.has(single(w));
  const names = [plant.accepted_name, ...plant.synonyms].map(latinWords), genus = names[0][0], ownGenera = new Set(names.map((n) => n[0])), own = names.flatMap((n) => n.slice(1));
  const isOwn = (w: string) => own.some((o) => sameLatin(w, o)), hasSpecies = typed.some((w, i) => names.some((n) => n[1] !== undefined && sameLatin(w, n[1]) && (!index.species.has(w) || typed[i - 1] === n[0])));
  const inGenus = (w: string) => [...(index.species.get(genus) ?? [])].some((s) => sameLatin(w, s));

  // "Salvinia natans" is that plant's name today, and another one's old name. An old name two plants had doesn't say which one it is.
  const isKin = (t: Taxon) => t.usda_symbol === plant.usda_symbol || t.accepted_name.startsWith(`${plant.accepted_name} `) || plant.accepted_name.startsWith(`${t.accepted_name} `);
  if (latinMeans(title, index).some((plants) => !plants.some(isKin) || (!guess && !plants.every(isKin)))) return "other_species_word";

  // `hasSpecies`: a word that is a genus too ("Leucanthemum") is a species word only right after its own genus.
  // "Acer griseum": the word after a genus is a species word, so the plant must have it too.
  for (const [i, w] of typed.entries()) {
    const next = typed[i + 1];
    if (!index.species.has(w) || !next || everyday(next) || isOwn(next)) continue;
    if (VARIETY_LATIN.test(next) ? inGenus(next) : epithets.has(next) || LATIN_END.test(next)) return "other_species_word";
  }
  if (!hasSpecies && typed.some((w) => !everyday(w) && !isOwn(w) && !ownGenera.has(w) && !VARIETY_LATIN.test(w) && inGenus(w))) return "other_species_word";
  if (typed.some((w) => index.species.has(w) && !everyday(w) && !ownGenera.has(w) && !isOwn(w))) return "other_genus";

  // "Boston ivy" is a whole name of its own, so it isn't English ivy.
  const apart = varietyApart(title, false, listedBy), kept = varietyApart(title, true, listedBy);
  const words = plainLetters(kept).split(/[^\p{L}-]+/u).filter(Boolean), latinInTitle = typed.some((w, i) => typed[i + 1] !== undefined && usdaPlant(`${w} ${typed[i + 1]}`, index)?.usda_symbol === plant.usda_symbol);
  // "Seven Sisters Rose" is no seven sisters, and "Paperbark Maple" no paperbark: the name goes on when a word after it, in the same part, names other plants.
  const otherNaming = (w: string): boolean => { const g = genera.get(single(w)); return !ownWords.has(single(w)) && !ownGenera.has(w) && (index.species.has(w) || (g !== undefined && !ORDINARY.has(single(w)) && ![...ownGenera].some((o) => g.has(o)))); };
  const goesOn = (rest: string[], short: boolean): boolean => rest.some(otherNaming) || (rest.length > 0 && /^(?:vines?|flowers?|weeds?)$/.test(rest[0]) && !ownWords.has(single(rest[0]))) || (short && rest.length > 0 && known.has(single(rest[0])) && !ownWords.has(single(rest[0])) && !SHOP_WORDS.test(rest[0]));
  const line = plainLetters(kept), spots = [...line.matchAll(/[\p{L}-]+/gu)];
  /** The words after word `i` up to the next comma, number or bracket. Words in quotes are a variety's name. */
  const restAfter = (i: number): string[] => (spots[i] ? line.slice(spots[i].index + spots[i][0].length).split(/[^\p{L}\p{M}\s-]|\s-+\s/u)[0].split(/[^\p{L}-]+/u).filter(Boolean) : []);
  // "Riddell's goldenrod" is "riddells goldenrod" in my data. Both spellings have the same words in the same places.
  const withS = plainLetters(kept.replace(/['’]s(?!\p{L})/giu, "s")).split(/[^\p{L}-]+/u).filter(Boolean), typedS = withS.length === words.length ? withS : words;
  let ownName = false;
  const ownAt = new Set<number>(), others: number[][] = [], whole: number[][] = [], oneWord: number[] = [];
  for (let from = 0; from < words.length; from++) for (let n = 1; n <= 4 && from + n <= words.length; n++) {
    const run = words.slice(from, from + n), at = run.map((_, i) => from + i), hits = [run.join(" "), [...run.slice(0, -1), single(run[n - 1])].join(" "), run.join(" ").replace(/s$/, ""), typedS.slice(from, from + n).join(" ")].flatMap((k) => index.byKey.get(k) ?? []);
    if (!hits.length) continue;
    if (!hits.some((h) => isKin(h.taxon))) { if (n > 1) others.push(at); else if (!ORDINARY.has(single(run[0])) && hits.some((h) => h.taxon.accepted_name.includes(" "))) oneWord.push(from); continue; }
    // "Willow" is the whole group's name, and "water cabbage" may be another plant than cabbage.
    const alone = () => hits.every((h) => isKin(h.taxon) && h.taxon.accepted_name.includes(" ")) && !index.species.has(words[from]) && !(from > 0 && known.has(single(words[from - 1])) && !SHOP_WORDS.test(words[from - 1]));
    if ((n > 1 || alone()) && !goesOn(restAfter(from + n - 1), n === 1)) whole.push(at);
    for (const i of at) ownAt.add(i);
  }
  // "Large yellow loosestrife" is the name of another plant than yellow loosestrife, so the shorter name in it says nothing.
  ownName = whole.some((at) => !others.some((o) => o.length > at.length && at.every((i) => o.includes(i))));
  // Written backwards in the data ("knapweed, spotted"), or typed as two words ("butter cup").
  const runs = kept.split(PARTS).map(wordsOf), short = (c: string) => !/[\s,-]/.test(c);
  const has = (name: string[]) => name.length > 1 && runs.some((run) => run.some((_, i) => name.every((w, j) => run[i + j] === w) && !goesOn(run.slice(i + name.length), false)));
  const glued = (c: string) => short(c) && runs.some((run) => run.some((w, i) => run[i + 1] !== undefined && w + run[i + 1] === single(plainLetters(c)) && !goesOn(run.slice(i + 2), true)));
  ownName ||= plant.common_names.some((c) => has(wordsOf(c)) || has(wordsOf(forwards(c))) || glued(c));
  if (others.length && !ownName && !latinInTitle) return "other_everyday_name";
  // Two whole names with nothing between them ("English ivy angel's trumpet"), or "tomato" for a nightshade: not even a guess.
  if (guess && others.some((at) => !at.some((i) => ownAt.has(i)))) return "two_plants";
  if (!ownName && !latinInTitle && oneWord.some((i) => !ownAt.has(i))) return "other_everyday_name";
  if (!guess && !latinInTitle && quotesOtherPlant(title, isKin, index)) return "two_plants";
  // "Polkadots" is one plant's name and "polkadot plant" another's: many of the second is written like the first.
  if (!latinInTitle && oneWord.some((i) => words[i] !== single(words[i]) && !ownAt.has(i) && !ownWords.has(words[i]) && (index.byKey.get(words[i]) ?? []).some((h) => h.kind === "common" && !isKin(h.taxon)))) return "other_everyday_name";
  // Lists and shops use everyday names my data doesn't have ("Japanese arrowroot"), so a group's word plus a word I can't explain could be a listed plant's name.
  // A guess that could clear a warning needs the plant's own whole name or its species word, and an everyday name with nothing unexplained in front of it.
  if (guess && !listed.has(plant.usda_symbol) && !typed.some((w) => !everyday(w) && isOwn(w)) && !latinInTitle && (!ownName || namesInFront(words, whole))) return "could_be_listed";
  if ((JOINS.test(apart) || /\s[-–—]+\s/.test(apart)) && others.some((at) => !at.some((i) => ownAt.has(i)))) return "two_plants";
  if (namesOtherAlone(apart, isKin, ownGenera, index)) return "two_plants";
  // "Camellia • Sasanqua camellia": a group's name in a part of its own is a second thing for sale.
  const said = apart.split(LIST).map((p) => wordsOf(p).filter((w) => !SHOP_WORDS.test(w) && !SIZE_WORD.test(w))).filter((p) => p.length);
  if (said.length > 1 && said.some((p) => p.length === 1 && (ownGenera.has(p[0]) || genera.has(p[0]))) && said.some((p) => p.length > 1)) return "two_plants";
  const ownNaming = (w: string): boolean => ownGenera.has(w) || (genera.get(single(w)) !== undefined && [...ownGenera].some((g) => genera.get(single(w))!.has(g)));
  if (isList(apart, (part) => wordsOf(part).some((w) => ownWords.has(w) && !ORDINARY.has(w)))) return "two_plants";
  // "Red maple, Crimson King maple" and "English ivy Persian ivy": the group's name stands there again, outside the plant's own name.
  const partAt = (i: number): string => { const at = spots[i]?.index ?? 0; let from = 0; for (const p of line.split(LIST_PARTS)) { const start = line.indexOf(p, from); from = start + p.length; if (at >= start && at < from) return p; } return ""; };
  const itsWords = new Set(words.filter((_, i) => ownAt.has(i)).map(single)), isJoined = LIST.test(apart);
  if (ownName && !latinInTitle && words.some((w, i) => ownNaming(w) && !ownAt.has(i) && (itsWords.has(single(w)) || (isJoined && naming(partAt(i)).length > 1)))) return "two_plants";
  if (JOINS.test(apart) && wordsOf(apart).some((w) => { const g = genera.get(w); return g && !ORDINARY.has(w) && ![...ownGenera].some((o) => g.has(o)); })) return "two_plants";

  // Neither a species word nor a whole name of the plant, only its group ("maple", "Acer"). A naming word alone is in too many plants' names, and one of them may be a
  // listed plant my data doesn't have that name for. The genus is enough for an answer only when no listed plant is in it, and the plant isn't listed itself.
  // For a guess the title has to say more than the group ("Crimson King maple"), and an unlisted plant is no guess if a listed one goes by the group's word too.
  if (!hasSpecies && !ownName) {
    const isListed = listed.has(plant.usda_symbol), printsGenus = typed.some((w) => ownGenera.has(w));
    if (guess ? (isListed || !printsGenus) && !naming(title).some((w) => !ownNaming(w)) : isListed || !printsGenus) return "only_a_group_word";
    // "Polygonum Zorblet" may be the listed one of that group, and the AI may not pick another for the shopper.
    if (guess && [...typed, ...wordsOf(title)].some((w) => ownNaming(w) && [...(listedBy.get(single(w)) ?? [])].some((s) => s !== plant.usda_symbol))) return "could_be_listed";
    // "Ground elder" and "willow weed" are no elder and no willow: a plain word right beside the group's word can make it a listed plant's name I don't have.
    const besides = words.flatMap((w, i) => (ownNaming(w) ? [words[i - 1], words[i + 1]] : [])).filter((w) => w !== undefined && !ownNaming(w));
    if (!printsGenus && besides.some((w) => known.has(single(w)) && (ABOUT.test(w) || KIND_OF_PLANT.test(w)) && !SHOP_WORDS.test(w))) return "could_be_listed";
    if (!isListed && [genus, ...typed, ...wordsOf(title)].some((w) => listedBy.has(single(w)))) return "could_be_listed";
  }
  /** The last word of a quoted name that other plants go by: "Meyer Lemon". A variety that is called so ("Forest Pansy") is Can't tell too. */
  const isOtherGroup = (w: string): boolean => genera.has(single(w)) && !ownNaming(w);
  if (!guess) {
    // "Quince, flowering shrub" and "Soybean - perennial plant": a word that stands apart makes another plant's name together with this one's.
    const inName = new Set(whole.flat());
    if (!latinInTitle && [...whole, ...words.flatMap((w, i) => (ownNaming(w) && !inName.has(i) ? [[i]] : []))].some((at) => { const name = at.map((i) => words[i]).join(" "), forms = [name, [...name.split(" ").slice(0, -1), single(words[at.at(-1)!])].join(" "), name.replace(/s$/, "")]; return words.some((w, i) => !inName.has(i) && !at.includes(i) && forms.some((f) => [`${w} ${f}`, `${f} ${w}`].some((k) => { const hits = index.byKey.get(k) ?? []; return hits.length > 0 && !hits.some((h) => isKin(h.taxon)); }))); })) return "other_everyday_name";
    // "Deer golden bush" is deer goldenbush, another plant: two words can be one word of its name.
    if (!latinInTitle && words.some((_, from) => [2, 3, 4, 5].some((n) => from + n <= words.length && words.slice(from + 1, from + n).some((_, j) => {
      const run = words.slice(from, from + n), hits = index.byKey.get([...run.slice(0, j), run[j] + run[j + 1], ...run.slice(j + 2)].join(" ")) ?? [];
      return hits.length > 0 && !hits.some((h) => isKin(h.taxon)) && !whole.some((own) => own.length >= n && run.every((_, k) => own.includes(from + k)));
    })))) return "other_everyday_name";
    // "Low northern sedge" is one plant and "northern sedge" another: a size word in front can make another plant's whole name.
    if (!latinInTitle && others.some((at) => at.length > 1 && at.some((i) => ownAt.has(i)) && !whole.some((own) => own.length >= at.length && at.every((i) => own.includes(i))))) return "other_everyday_name";
    return turnedInto(title, apart, plant, epithets, false, (w) => index.species.has(w), () => false, () => true, isOtherGroup) ? "words_left_over" : null;
  }
  // On a line with commas, "and" or a second sentence, a word that is left over may be a plant of its own: "Red Maple and Chanticleer".
  const joined = JOINS.test(apart) || /[.!?:]\s+\p{L}/u.test(apart);
  // "Pampas" beside an unlisted plant may be a listed one's name cut short.
  const isOther = (w: string): boolean => otherNaming(w) || (!listed.has(plant.usda_symbol) && listedWords.has(single(w))) || joined || SIZE_WORD.test(w) || /leaf$/.test(w) || (!everyday(w) && !isOwn(w) && (epithets.has(w) || (w.length > 5 && LATIN_LOOK.test(w))))
    || (!known.has(single(w)) && [...listedBy.keys()].some((n) => oneSlip(single(w), n) || soundsLike(w, n)));
  return turnedInto(title, apart, plant, epithets, true, (w) => index.species.has(w), ownNaming, isOther) ? "words_left_over" : null;
}

/** The plants a printed Latin name means. When it is some plant's current name, it no longer means the plants that once had it. A kind's name counts in full: "Festuca rubra arctica". */
function latinMeans(title: string, index: NameIndex): Taxon[][] {
  const typed = plainLetters(title).replace(/[×✕]/g, " x ").split(/[^\p{L}-]+/u).filter(Boolean);
  const named = (name: string): Taxon[] => {
    const key = normalizeKey(name), hits = index.sciKeys.has(key) ? (index.byKey.get(key) ?? []).filter((h) => h.kind !== "common") : [], now = hits.filter((h) => h.kind === "accepted");
    return (now.length ? now : hits).map((h) => h.taxon);
  };
  return typed.flatMap((genus, i) => {
    if (!index.species.has(genus)) return [];
    const crossed = typed[i + 1] === "x", at = i + (crossed ? 2 : 1), species = typed[at];
    if (!species) return [];
    const heads = [`${genus} ${species}`, `${genus} ×${species}`, `${genus} x ${species}`], isRank = /^(?:var|ssp|subsp|f)$/.test(typed[at + 1] ?? ""), kind = typed[at + (isRank ? 2 : 1)];
    const longer = kind ? heads.flatMap((h) => [`${h} ${kind}`, `${h} var. ${kind}`, `${h} subsp. ${kind}`, `${h} ssp. ${kind}`, `${h} f. ${kind}`]).flatMap(named) : [];
    const found = longer.length ? longer : heads.flatMap(named);
    return found.length ? [[...new Set(found)]] : [];
  });
}
/** The plant's full Latin name, as printed. */
const printsLatin = (title: string, plant: Taxon, index: NameIndex): boolean => latinMeans(title, index).some((plants) => plants.length === 1 && plants[0].usda_symbol === plant.usda_symbol);

/** Every name in my data by its letters alone, so "Carex-luzulina", "gold en bush" and "snowbell, Japanese" are found too. */
const lettersOf = (name: string): string => { const w = plainLetters(name.replace(/['’]s(?!\p{L})/giu, "s")).replace(/[×✕]/g, " x ").split(/[^\p{L}]+/u).filter(Boolean); return [...w.slice(0, -1), single(w.at(-1) ?? "")].join(""); };
const spelled = new WeakMap<NameIndex, Map<string, Set<Taxon>>>();
function byLetters(index: NameIndex): Map<string, Set<Taxon>> {
  let all = spelled.get(index);
  if (all) return all;
  spelled.set(index, (all = new Map()));
  const add = (name: string, t: Taxon) => { const key = lettersOf(name); if (key) all.set(key, (all.get(key) ?? new Set()).add(t)); };
  for (const [key, hits] of index.byKey) for (const h of hits) {
    add(key, h.taxon);
    const w = key.split(" ");
    if (w.length > 1 && h.kind === "common") add(`${w.at(-1)} ${w.slice(0, -1).join(" ")}`, h.taxon);
  }
  return all;
}
const MAX_NAME_WORDS = 6;
/**
 * Does the title print a whole name that only other plants have? "Japanese snowbell" is no slip of the pen for "Japanese snowball", and it is another plant beside a
 * Latin name too. A name inside the plant's own longer name ("northern sedge" in "low northern sedge") says nothing, and neither does a plain word or a group's word.
 */
function printsOther(title: string, plant: Taxon, index: NameIndex): boolean {
  const all = byLetters(index), { genera } = nameWords(index), words = plainLetters(title.replace(/['’]s(?!\p{L})/giu, "s")).replace(/[×✕]/g, " x ").split(/[^\p{L}]+/u).filter(Boolean);
  const isKin = (t: Taxon) => t.usda_symbol === plant.usda_symbol || t.accepted_name.startsWith(`${plant.accepted_name} `) || plant.accepted_name.startsWith(`${t.accepted_name} `);
  const own = new Set([plant.accepted_name, ...plant.synonyms, ...plant.common_names].flatMap(wordsOf)), its: [number, number][] = [], others: [number, number][] = [];
  for (let from = 0; from < words.length; from++) for (let n = 1; n <= MAX_NAME_WORDS && from + n <= words.length; n++) {
    const hits = all.get(lettersOf(words.slice(from, from + n).join(" ")));
    if (!hits) continue;
    if ([...hits].some(isKin)) its.push([from, from + n]);
    else if (n > 1 || (!ORDINARY.has(single(words[from])) && !own.has(single(words[from])) && !NO_NAME.test(words[from]) && !SHOP_WORDS.test(words[from]) && !SIZE_WORD.test(words[from]) && !(genera.get(single(words[from]))?.has(plant.accepted_name.split(" ")[0].toLowerCase()) ?? false))) others.push([from, from + n]);
  }
  return others.some(([a, b]) => !its.some(([c, d]) => c <= a && b <= d));
}

interface Spread { words: string[]; plants: Set<Taxon> }
/** Ordinary other spellings of one word: "leaved", "leafed" and "leaves" are "leaf", "flowered" is "flower", and so on for the parts of a plant. */
const PART_OF_PLANT = /(flower|fruit|seed|stem|petal|head|root|spine|thorn|lobe|berri|heart|point|tooth|twig|bark)e?[ds]+$/;
const oneSpelling = (w: string): string => single(w).replace(/lea(?:fed|ved|ve|v|f)(?=i?$)/, "leaf").replace(/ied$/, "i").replace(PART_OF_PLANT, "$1").replace(/^grey/, "gray").replace(/^saint$/, "st").replace(/^(north|south|east|west)ern$/, "$1").replace(/y/g, "i");
const COUNTS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
/** The words of a name or a title one by one, each as one plant and in one spelling. "3 leaf" is "three leaf". With `asTyped` they keep their endings, for a word that is cut in two ("Ea stern"). */
const eachWord = (text: string, asTyped = false): string[] => plainLetters(text).split(/[^\p{L}\d]+/u).flatMap((w) => w.match(/\p{L}+|\d+/gu) ?? []).map((w) => (/\d/.test(w) ? COUNTS[Number(w)] ?? "" : asTyped ? w : oneSpelling(w))).filter(Boolean);
/** A number for each letter, so that words with the same letters in any order add up to the same sum. The sums stay whole: 60 letters of 45 bits. */
const LETTER = Array.from({ length: 26 }, (_, i) => { let x = i + 1; for (let k = 0; k < 6; k++) x = (x * 48271 + 11) % 2147483647; return x * 4096 + ((x * 16807) % 2147483647) % 4096; });
const sumOf = (w: string): number => { let sum = 0; for (let i = 0; i < w.length; i++) sum += LETTER[w.charCodeAt(i) - 97] ?? 7919 * w.charCodeAt(i); return sum; };
const spreadKept = new WeakMap<NameIndex, Map<number, Spread[]>>();
/** Every everyday name by the sum of its letters. */
function bySum(index: NameIndex): Map<number, Spread[]> {
  let all = spreadKept.get(index);
  if (all) return all;
  spreadKept.set(index, (all = new Map()));
  const names = new Map<string, Spread>();
  const add = (name: string, t: Taxon) => { for (const words of [eachWord(name), eachWord(name, true)]) { const key = words.sort().join(" "); if (key) names.set(key, { words, plants: (names.get(key)?.plants ?? new Set<Taxon>()).add(t) }); } };
  for (const t of index.bySymbol.values()) for (const name of t.common_names) add(name, t);
  for (const [name, hits] of index.byKey) for (const h of hits) if (h.kind === "common") add(name, h.taxon);
  for (const one of names.values()) { const sum = sumOf(one.words.join("")); all.set(sum, [...(all.get(sum) ?? []), one]); }
  return all;
}
/** Can these title words and the words of this name be laid out as one and the same run of letters? The spaces may stand anywhere, and the words in any order. */
function sameRun(typed: string[], name: string[]): boolean {
  const without = (list: string[], i: number) => [...list.slice(0, i), ...list.slice(i + 1)];
  /** `rest`: the letters one side is ahead by. `ahead`: the title is. */
  const lay = (a: string[], b: string[], rest: string, ahead: boolean): boolean => {
    if (!rest) return !a.length ? !b.length : lay(a.slice(1), b, a[0], true) || a.slice(1).some((w, i) => lay(without(a, i + 1), b, w, true));
    const other = ahead ? b : a;
    return other.some((w, i) => (rest.startsWith(w) ? next(i, rest.slice(w.length), ahead) : w.startsWith(rest) && next(i, w.slice(rest.length), !ahead)));
    function next(i: number, left: string, still: boolean): boolean { return ahead ? lay(a, without(b, i), left, still) : lay(without(a, i), b, left, still); }
  };
  return lay(typed, name, "", true);
}
/** "3 gal" is a size, and no part of a name. */
const HOW_BIG = /\d+(?:[.,/]\d+)?[\s-]*(?:trade )?(?:gal|gallons?|qt|quarts?|pint|inch|inches|in|ft|feet|cm|packs?|count|ct)(?!\p{L})/giu;
/** A name of more words than this isn't looked for, and a title with more words than this gets no sure answer: too many ways to put them together. */
const MAX_PIECES = 7, MAX_TITLE_WORDS = 20;
/**
 * Are all the letters of an everyday name that only other plants have somewhere in the title, in whole words? "Lobelia plant 'Great Blue'" is great blue lobelia, whatever
 * stands between the words, and so is one with its words joined ("Fig 'Indianlaurel'"), cut in two ("Pickerelweed 'Heart Shaped'") or in another spelling ("Round-Leaved").
 * A name that is a piece of the plant's own longer name says nothing.
 */
function holdsOther(title: string, plant: Taxon, index: NameIndex): boolean {
  const line = title.replace(HOW_BIG, " ; "), all = bySum(index);
  const isKin = (t: Taxon) => t.usda_symbol === plant.usda_symbol || t.accepted_name.startsWith(`${plant.accepted_name} `) || plant.accepted_name.startsWith(`${t.accepted_name} `);
  return [eachWord(line), eachWord(line, true)].some((words) => {
    if (words.length > MAX_TITLE_WORDS) return true;
    const sums = words.map(sumOf), its: number[][] = [], others: number[][] = [];
    const look = (from: number, at: number[], sum: number): void => {
      for (let i = from; i < words.length; i++) {
        const now = [...at, i], total = sum + sums[i];
        for (const s of all.get(total) ?? []) if (sameRun(now.map((j) => words[j]), s.words)) {
          if ([...s.plants].some(isKin)) its.push(now);
          else if (now.length > 1 || s.words.length > 1) others.push(now); // one word that is one word in the name too is looked at in titleAgainst
        }
        if (now.length < MAX_PIECES) look(i + 1, now, total);
      }
    };
    look(0, [], 0);
    return others.some((at) => !its.some((own) => at.every((i) => own.includes(i))));
  });
}

/** "Snowbell" is a word for other plants than the snowballs, so it is no slip of the pen for "snowball". */
function namesOtherGroup(word: string, plant: Taxon, index: NameIndex): boolean {
  const groups = nameWords(index).genera.get(single(word));
  return groups !== undefined && ![plant.accepted_name, ...plant.synonyms].some((n) => groups.has(n.split(" ")[0].toLowerCase()));
}

/** What stops a sure answer: something in the title speaks against the plant, or the title isn't a plain listing of it. */
export const againstAnswer = (title: string, plant: Taxon, index: NameIndex, listed: Listed): Against | null =>
  titleAgainst(title, plant, index, listed) ?? (printsOther(title, plant, index) ? "other_everyday_name" : !isPlainListing(title, plant, PLANT_PICTURE, printsLatin(title, plant, index), (w) => namesOtherGroup(w, plant, index)) ? "not_a_plain_listing" : holdsOther(title, plant, index) ? "other_everyday_name" : null);
