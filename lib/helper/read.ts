/** Reads what a person typed: the state they name and the plants they name. Plain words, no AI. */
import { STATE_NAMES } from "@/lib/states";
import { listItems, normalizeKey, type NameCheck } from "@/lib/clean";
import { allPlants, namesInSentence, singulars } from "@/lib/typed";
import { kindWords } from "./check";

/** Short names people type, and big cities that sit in only one state worth guessing. Portland and Springfield are left out on purpose. */
const ALSO: Record<string, string> = {
  calif: "CA", cali: "CA", "norcal": "CA", "socal": "CA", "bay area": "CA", "los angeles": "CA", "san diego": "CA", "san francisco": "CA", "san jose": "CA", sacramento: "CA", fremont: "CA",
  "d.c.": "DC", dc: "DC", "washington dc": "DC", "washington, dc": "DC", "washington, d.c.": "DC", "washington d.c.": "DC", nyc: "NY", brooklyn: "NY", "long island": "NY", jersey: "NJ", philly: "PA", philadelphia: "PA", pittsburgh: "PA",
  austin: "TX", houston: "TX", dallas: "TX", "san antonio": "TX", seattle: "WA", tacoma: "WA", spokane: "WA", eugene: "OR", chicago: "IL", boston: "MA", denver: "CO", phoenix: "AZ", tucson: "AZ",
  "las vegas": "NV", miami: "FL", tampa: "FL", orlando: "FL", atlanta: "GA", charlotte: "NC", raleigh: "NC", nashville: "TN", memphis: "TN", detroit: "MI", minneapolis: "MN", milwaukee: "WI",
  baltimore: "MD", "salt lake city": "UT", boise: "ID", honolulu: "HI", anchorage: "AK", "new orleans": "LA", cleveland: "OH", cincinnati: "OH", omaha: "NE", tulsa: "OK", albuquerque: "NM",
  knoxville: "TN", chattanooga: "TN", "fort collins": "CO", "colorado springs": "CO", "fort worth": "TX", "el paso": "TX", "st louis": "MO", "st. louis": "MO", "des moines": "IA", "grand rapids": "MI", "ann arbor": "MI",
  asheville: "NC", tallahassee: "FL", "baton rouge": "LA", "little rock": "AR", louisville: "KY", indianapolis: "IN", "st paul": "MN", "st. paul": "MN", syracuse: "NY", "sioux falls": "SD", missoula: "MT", bozeman: "MT", wichita: "KS",
  topeka: "KS", juneau: "AK", fairbanks: "AK", hartford: "CT", frankfort: "KY", annapolis: "MD", lansing: "MI", "jefferson city": "MO", "carson city": "NV", reno: "NV", trenton: "NJ", "santa fe": "NM",
  bismarck: "ND", fargo: "ND", harrisburg: "PA", providence: "RI", montpelier: "VT", olympia: "WA", jacksonville: "FL", "fort lauderdale": "FL", toledo: "OH", akron: "OH", scottsdale: "AZ", flagstaff: "AZ",
  greensboro: "NC", "chapel hill": "NC", duluth: "MN", maui: "HI", oahu: "HI", hilo: "HI", billings: "MT", "staten island": "NY", bronx: "NY",
  minn: "MN", wisc: "WI",
};
const NAMES: [string, string][] = [...Object.entries(STATE_NAMES).map(([c, n]): [string, string] => [n.toLowerCase(), c]), ...Object.entries(ALSO)]
  .sort((a, b) => b[0].length - a[0].length);
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const NAME_RE = new RegExp(`(?<![\\p{L}\\p{N}])(?:${NAMES.map(([n]) => esc(n)).join("|")})(?![\\p{L}\\p{N}])`, "giu");
const CODE_OF = new Map(NAMES);
/** Codes that are also everyday words, so they only count after "in" or a comma, or as the whole message. */
const WORDY = new Set("AL CO DE HI ID IN LA MA ME MI MO MS MT OH OK OR PA".split(" "));

/** "Washington Street Nursery" is a street, and "my neighbor georgia" is a person. */
/** "Washington Nursery", "Georgia's Garden Center", "the Oregon Trail Nursery": a shop's name. "An Oregon nursery" and "a nursery in Oregon" are the state. */
const SHOPS = "(?:nursery(?! (?:rows?|bed|stock)(?!\\p{L}))|garden (?:center|centre|shop|store|supply|market)|plant (?:shop|store|co|company)|plants(?= (?:inc|co|llc))|landscape supply|seed (?:co|company)|feed (?:store|and seed)|flower shop)(?!\\p{L})";
const PLACES = Object.values(STATE_NAMES).join("|");
const NOT_A_NAME = "(?!(?:is|are|and|or|at|in|near|by|from|law|list|ban|bans|the|a|an|my|to|for|of|on|sells?|sold|selling|says?|said|does|do|can|has|have|if|but|so|with|native|natives|local|every|any|which|that|who|where|when)(?!\\p{L}))";
const BEFORE_IT = "(?<!(?<!\\p{L})(?:an?|any|every|each|another|some|which|what|my|our|your|in|for|to|across|around|not|is|are|of) )(?<!\\p{L})";
const LOOSE_SHOPS = "(?:gardens|greenhouses?|farms?|market|growers|florist|hardware|landscaping)(?!\\p{L})";
const SHOP_NAME = `(?<!(?<!\\p{L})(?:allowed|legal|illegal|banned|ok|okay|fine|common|prohibited|restricted|grow|grown) at )(?<=(?<!\\p{L})(?:at|from|called|named) (?:the )?)(?:${PLACES})(?:'s|\u2019s)? ${LOOSE_SHOPS}|${BEFORE_IT}(?:${PLACES})(?:'s|\u2019s)? (?:${NOT_A_NAME}\\p{L}+ ){0,2}${SHOPS}`;
/** "Texas farms" and "Ohio gardens" are farms and gardens in that state. With capitals, "Washington Farms" and "from Georgia Pine Farm" are names. */
const NAMED_SHOP = new RegExp(`${BEFORE_IT.replace(/(?<![\\{\w])[a-z](?=[a-z?|)])/g, (c) => `[${c.toUpperCase()}${c}]`)}(?:${PLACES})(?:'s|\u2019s)? (?:${NOT_A_NAME}\\p{Lu}\\p{L}+ ){0,2}(?:Gardens|Greenhouses?|Farms?|Market|Growers|Florist|Hardware|Landscaping)(?!\\p{L})|(?<=(?<!\\p{L})(?:at|from|called|named) (?:the )?)(?:${PLACES})(?:'s|\u2019s)? (?=(?:\\p{Lu}\\p{L}+ ){0,3}(?:Nursery|Garden|Farm|Greenhouse)(?!ing))`, "gu");
const NOT_THE_STATE = new RegExp(`${SHOP_NAME}|baja california|(?<=(?<!\\p{L})\\d{1,6} )(?:ne|NE|Ne)(?= (?:\\d|\\p{Lu}))|(?<![\\p{L}\\p{N}])(?:${Object.values(STATE_NAMES).join("|")}) (?:st|street|ave|avenue|rd|road|blvd|boulevard|dr|drive|ln|lane|way|hwy|highway|parkway|pkwy|plaza|square)(?![\\p{L}\\p{N}])|(?<=(?<!\\p{L})(?:ships?|shipped|shipping|sent|sourced) from (?:our |an? |the |their )?)(?:${Object.values(STATE_NAMES).join("|")})(?!\\p{L})|(?<=(?<!\\p{L})(?:from|our|by) (?:an? |the |our |this )?)(?:${Object.values(STATE_NAMES).join("|")})(?= (?:nurser|grower|farm|seller|greenhouse|warehouse))|(?<=(?<!\\p{L})(?:neighbou?r|friend|aunt|auntie|sister|cousin|wife|daughter|mom|grandma|miss|mrs\\.?|ms\\.?|named|called) )(?:georgia|virginia)(?!\\p{L})`, "giu");

/** Every state a message names, in order. A plant name that holds a state ("Oregon grape", "Virginia creeper") doesn't count. */
export function statesIn(text: string, check?: NameCheck): string[] {
  // The rose grower and the pear aren't cities. Kansas City is in two states.
  let left = text.replace(/david austin|cleveland(?=\s+(?:select|pears?|flowering|callery)\b)|kansas city/gi, (m) => "_".repeat(m.length)).replace(NAMED_SHOP, (m) => "_".repeat(m.length)).replace(NOT_THE_STATE, (m) => "_".repeat(m.length));
  if (check) {
    for (const plant of namesInSentence(text, check)) {
      if (plant.includes(" ") && !CODE_OF.has(plant.toLowerCase())) left = left.replace(new RegExp(esc(plant).replace(/ /g, "\\s+"), "gi"), (m) => "_".repeat(m.length));
    }
  }
  const found: { at: number; code: string }[] = [];
  /** The few letters in front of a word. A look at the whole message for every word would take seconds on a long one. */
  const just = (at: number) => left.slice(Math.max(0, at - 40), at);
  // "California lilac" and "2 California poppies" are plants. "In California poppies are" is a state.
  const plantName = (at: number, end: number): boolean => {
    const next = /^ ([a-z]{3,})/i.exec(left.slice(end, end + 40))?.[1].toLowerCase();
    if (check && next && !/\b(?:in|to|for|from) $/i.test(just(at)) && [next, ...singulars(next)].some((w) => kindWords().has(w))) return true;
    // "Pueraria montana": a Latin name can end in a state's name.
    const front = /([a-z]{3,}) $/i.exec(just(at))?.[1];
    return !!check?.exact && !!front && !!check.exact(`${front} ${left.slice(at, end)}`);
  };
  left = left.replace(NAME_RE, (m, at: number) => { if (plantName(at, at + m.length)) return "_".repeat(m.length); found.push({ at, code: CODE_OF.get(m.toLowerCase())! }); return "_".repeat(m.length); });
  const shouting = text === text.toUpperCase() && text.trim().length > 3;
  const onlyTwo = text.replace(/[^A-Za-z]/g, "").length === 2;
  for (const m of left.matchAll(/(?<![\p{L}\p{N}'’])([A-Za-z]{2})(?![\p{L}\p{N}'’])/gu)) {
    const code = m[1].toUpperCase();
    if (!STATE_NAMES[code]) continue;
    // "Pon la rosa": in another language a small "la", "de" or "me" is a word.
    if (m[1] !== code && !onlyTwo && isForeign(text)) continue;
    const placed = /(?:\bin|,)\s*$/i.test(just(m.index));
    const typedCaps = m[1] === code && !shouting;
    // "ok" and "hi" alone are words, "OK" and "ct" alone are states.
    const alone = onlyTwo && (!EVERYDAY.has(m[1]) || m[1] === code);
    if (alone || (placed && (typedCaps || !WORDY.has(code))) || (!WORDY.has(code) && typedCaps)) found.push({ at: m.index, code });
  }
  return [...new Set(found.sort((a, b) => a.at - b.at).map((f) => f.code))];
}

/** The common signs of a message in another language: its alphabet, or a few everyday words. */
export const isForeign = (m: string): boolean => /[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]{2}/u.test(m) || /[¿¡ơưđạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữự]/i.test(m)
  || /\b(?:hola|puedo|planta|plantar|quiero|agrega|agregar|mi lista|la lista|borra|borrar|quita|quitar|elimina|eliminar|gracias|por favor|esta prohibid[oa]|bonjour|puis-je|est-ce|merci|ich|kann|darf|posso|proibid[oa]|obrigad[oa]|ciao|grazie|plus de|ma liste|meine? liste|ajoute[rz]?|enl[eè]ve[rz]?|supprime[rz]?|entferne|tira (?:la|el|las|los)|vietat[oa]|pwede|bawal)\b/i.test(m);
export const isSpanish = (m: string): boolean => /[¿¡ñ]|\b(?:hola|puedo|plantar|quiero|agrega|agregar|mi lista|la lista|borra|borrar|quita|quitar|elimina|eliminar|gracias|por favor|prohibid[oa])\b/i.test(m);

/** Moving "from Oregon to Idaho" is a question about Idaho. */
export function whereTo(text: string, states: string[]): string[] {
  if (states.length < 2) return states;
  // "In Ohio we had burning bush, now in Oregon we have a red maple"
  const now = states.filter((c) => NAMES.some(([n, code]) => code === c && new RegExp(`\\bnow,? (?:(?:i'?m|i am|we'?re|we are|i live|we live|living) )?in ${esc(n)}(?!\\p{L})`, "iu").test(text)));
  if (now.length === 1) return now;
  if (!/\bfrom\b/i.test(text)) return states;
  const to = states.filter((c) => NAMES.some(([n, code]) => code === c && new RegExp(`\\b(?:to|into)\\s+${esc(n)}(?!\\p{L})`, "iu").test(text)) || new RegExp(`\\b(?:to|into)\\s+${c}\\b`, "i").test(text));
  return to.length === 1 ? to : states;
}

/** Two-letter codes that are plain English words almost every time. */
const EVERYDAY = new Set(["in", "or", "me", "hi", "ok", "oh"]);
/** How many letters are missing, extra, wrong or swapped between two words, counted up to 3. */
export function typos(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3;
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return Math.min(3, d[a.length][b.length]);
}
/** Whether the person really named this state: its name, a small misspelling of it, or its code in any case ("ct", "virgina"). The AI only proposes one. */
export function namedState(text: string, code: string, check?: NameCheck): boolean {
  return Object.hasOwn(STATE_NAMES, code) && nearState(text, code, statesIn(text, check), wordsOf(text));
}
const wordsOf = (text: string): string[] => text.toLowerCase().match(/\p{L}+/gu) ?? [];
const EXACT = new Set(Object.values(STATE_NAMES).map((n) => n.toLowerCase().replace(/ /g, "")));
/** The same, for a caller that asks about many states and has read the message once already. */
function nearState(text: string, code: string, known: string[], words: string[]): boolean {
  if (known.includes(code)) return true;
  const low = code.toLowerCase();
  // "Borra mi lista": a word in Spanish, not Michigan.
  if (/^(?:mi|la|de|al|ma)$/.test(low) && !text.includes(code) && isForeign(text)) return false;
  // "for me" isn't Maine and ", ok" isn't Oklahoma. "in me" and "Portland, OR" are.
  if (EVERYDAY.has(low) ? new RegExp(`\\bin\\s+(?:${low}|${code})\\s*(?:[,.?!)]|$|\\n|\\band\\b)`).test(text) || new RegExp(`,\\s*${code}\\b`).test(text) : words.includes(low)) return true;
  const name = STATE_NAMES[code].toLowerCase().split(" ");
  const target = name.join("");
  return words.some((_, i) => [name.length, name.length - 1].some((n) => {
    if (n < 1 || words[i][0] !== target[0]) return false;
    const w = words.slice(i, i + n).join("");
    return !NEAR_STATE.has(w) && w.length > 3 && !EXACT.has(w) && typos(w, target) <= (target.length > 6 ? 2 : 1);
  }));
}

/** Real words that are a letter or two off a state. */
const NEAR_STATE = new Set("main mains mane mine maize marine florist florists floral florid fluoride colored colorant virgin virginal vermin vermouth indian indicate indigo texan washing worming warming montage mountain manzanita george gorgeous delay".split(" "));
const NOT_STATES = new RegExp(`\\b(?:${[...NEAR_STATE].join("|")})\\b`, "gi");
/** For the plain rules, which have no AI to read a loose "sold in pa" or "virgina" for them. */
export function looseStates(text: string, check?: NameCheck): string[] {
  const sure = statesIn(text, check);
  // "ohio and pa": a code right after another state, joined to it.
  if (sure.length) {
    const more = [...text.matchAll(/(?:\band|\bor|&|\/|,)\s*([a-z]{2})(?![\p{L}'’])/giu)].map((m) => m[1]).filter((c) => !EVERYDAY.has(c.toLowerCase()) && Object.hasOwn(STATE_NAMES, c.toUpperCase()));
    return [...new Set([...sure, ...more.map((c) => c.toUpperCase())])];
  }
  const left = text.replace(NOT_STATES, " ").replace(NOT_THE_STATE, " ").replace(/\d+(?:st|nd|rd|th)\b/gi, " ");
  const known = statesIn(left, check);
  const words = wordsOf(left);
  return Object.keys(STATE_NAMES).filter((c) => {
    const low = c.toLowerCase();
    // "Mi", "la" and "de" are words in Spanish.
    if (/^(?:mi|la|de|me|al|ma)$/.test(low) && isForeign(text)) return false;
    // "ct", "nj" and "tx" are nothing else in English.
    if (!WORDY.has(c) && new RegExp(`(?<![\\p{L}\\p{N}'])${low}(?![\\p{L}'])`, "u").test(left)) return true;
    // "Is it ok in oh?" asks about Ohio.
    if (low === "oh" && /\bin\s+oh\s*[?.!]*\s*$/i.test(left)) return true;
    if (!EVERYDAY.has(low) && new RegExp(`(?:\\bin|\\bfor|,)\\s+${low}\\s*(?:[,.?!]|$|and\\b)`, "i").test(left)) return true;
    return !new RegExp(`(?<!\\p{L})${low}(?!\\p{L})`, "iu").test(left) && nearState(left, c, known, words);
  }).slice(0, 2);
}

/** True when a message is only a state: the answer to "which state are you in?". After I asked, "or" and "me" are answers too. */
export function onlyAState(text: string, check?: NameCheck, asked = false): string | null {
  const bare = text.trim().replace(/^(?:i'?m |im |i live |i am |we'?re |it'?s )?(?:in |from )?/i, "").replace(/[.!?\s]+$/, "");
  if (EVERYDAY.has(bare)) return asked && !/^(?:ok|hi)$/.test(bare) ? bare.toUpperCase() : null;
  if (/^[\p{L} ]{2,16}$/u.test(bare)) {
    const near = Object.keys(STATE_NAMES).filter((c) => bare.toLowerCase() === c.toLowerCase() || (bare.length > 4 && namedState(bare, c, check)));
    if (near.length === 1) return near[0];
  }
  const states = statesIn(text, check);
  if (states.length !== 1) return null;
  const rest = text.replace(NAME_RE, " ").replace(/\b(?:i'?m|im|i|am|live|we|are|in|from|its|it'?s|the|state|of|my|is|please|sorry|oh)\b/gi, " ").replace(/[^\p{L}]/gu, "");
  return rest.length <= 2 ? states[0] : null;
}

/** Words in front of a plant that belong to the sentence, not the name. */
const LEAD = /^(?:(?:and|or|also|maybe|some|a|an|the|my|our|plus|have|got|get|want|wanted|buy|buying|plant|planting|add|adding|thinking|about|of|with|like|is|are|can|i|im|i'm|to|then|remove|swap|check|do|does|what|whats|what's|take|out|put|in|few|couple|two|three|for|on|me|new|more|lots|visiting|neighbors?|neighbor's)\s+)+/i;
/** The plants a message names. A pasted list gives every line; a sentence gives the names the data knows, longest first. */
export function plantsIn(typed: string, check: NameCheck): string[] {
  // "var." is part of a Latin name, not the end of a sentence.
  const text = typed.replace(/\b(var|subsp|ssp|spp|cv)\. ?/gi, "$1 ");
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length > 1) return listItems(text, LIMIT_LINES, check).map((i) => i.text).filter((t) => !statesOnly(t));
  const whole = allPlants(text, check);
  if (whole.length > 0) return whole;
  const found: string[] = [];
  for (const part of text.split(/[,;:?!.()]+|\s+(?:the |a )?(?:same|different|diff)(?: (?:plant|thing|one|species))? (?:as|from|than|like)\s+|\s+(?:and|or|vs|versus|to|with)\s+/i)) {
    const names = namesInSentence(part, check);
    // "callery pears" is Callery pear, not every pear.
    const tail = (n: number) => part.trim().replace(/[^\p{L}\p{N}'’ -]/gu, "").split(/\s+/).slice(-n).join(" ");
    const longer = names.length === 1 && !names[0].includes(" ") ? [3, 2].flatMap((n) => singulars(tail(n))).find((s) => s.includes(" ") && s.toLowerCase().endsWith(singulars(names[0]).at(-1)?.toLowerCase() ?? names[0].toLowerCase()) && check.exact?.(s)) : undefined;
    if (longer) { found.push(longer); continue; }
    if (names.length > 0) { found.push(...names); continue; }
    const bare = part.trim().replace(LEAD, "").replace(/\s+(?:please|pls|too|instead|there|here|ok|okay|legal|illegal|banned|allowed)$/i, "").trim();
    // "roses", "ivies": the plural of a name the data has.
    const last = bare.split(/\s+/).slice(-2).join(" ");
    const one = [bare, last].flatMap(singulars).find((s) => check.exact?.(s));
    if (one) found.push(one);
  }
  const keys = found.map(normalizeKey);
  return found.filter((f, i) => keys.indexOf(keys[i]) === i && !STATE_WORD.has(normalizeKey(f)));
}
/** More than the list can keep, so the answer can say how many were left off. */
const LIMIT_LINES = 400;
const STATE_WORD = new Set(NAMES.map(([n]) => n));
const statesOnly = (t: string) => STATE_WORD.has(t.trim().toLowerCase());
