/** Answers without any AI: reads the message with plain word rules, then runs the same tools. Used when the AI is off, over a limit or down. */
import { listItems, normalizeKey, type NameCheck } from "@/lib/clean";
import { kindWords } from "./check";
import { isFlagged, nameCheck, picksFor, swapPicks, verdictOf } from "./facts";
import type { Topic } from "./info";
import { stateName } from "@/lib/states";
import { isForeign, looseStates, onlyAState, plantsIn, statesIn, whereTo } from "./read";
import { readerNamed, saysWhere } from "./seen";
import { allBut, BAD_WORDS, badOnes, BUT, nextStep, readerBefore, runTool, safeName, SAME_READER, someOf, WANTS_SWAP, type Ctx, strangers } from "./tools";
import { best, fit } from "./everyday";
import type { Page } from "./answer";
import { ABOUT_ALL, ALL_MY_KIND, LAST_LINE, notPlanting, notTheList, ordered, othersPlants, sentencesOf, talksOfWiping, WHY_OUT, wipesAll } from "./plan";
import type { Turn } from "./types";

const TOPIC_WORDS: [RegExp, Topic][] = [
  [/\b(?:in|to|from|for|about|across|if i(?:'m| am| live) in|what about) (?:the )?(?:guam|puerto rico|(?:u\.?s\.? )?virgin islands|american samoa|northern mariana(?: islands)?|saipan|uk|u\.k\.|united kingdom|england|scotland|wales|ireland|london|europe|france|germany|spain|italy|netherlands|australia|new zealand|india|china|japan|philippines|south africa|brazil|mexico|canada|toronto|vancouver(?!,? wa)|baja california|british columbia|quebec|alberta|manitoba|saskatchewan|nova scotia|ontario(?!,? (?:ca|cal|calif|california)\b))\b/, "states_and_lists"],
  [/\b(?:phone|email|number|address|contact)\b.*\b(?:plant|weed|agriculture|state)\b.{0,12}\b(?:office|board|department|agency)\b|\b(?:phone|email|number|address|contact)\b.*\b(?:office|board|department|dept|agency) of (?:\w+ and )?(?:agriculture|ag|farming|natural resources)\b/, "state_office"],
  [/\bip address\b/, "privacy"],
  [/\bpoison|\btoxic|\bedible\b|\bcan (?:i|you|we) eat|\bsafe (?:for|around|to eat)|\bate\b|\brash\b|\b(?:chew|swallow|lick|nibbl)(?:e?d|s|ing)?\b/, "poison"],
  [/\b(?:kill|get rid of|getting rid|herbicide|roundup|glyphosate|weed ?killer|dig (?:it|them|up|out)|eradicat)/, "removal"],
  [/\b(?:photo|picture|pic|image|camera)\b/, "photos"],
  [/\bhow (?:do|can|would) i (?:know|tell) (?:if|whether|which)\b(?!.*\b(?:right|true|legal|banned|listed)\b)|\bidentify\b|\btell (?:it|them|\S+) (?:apart|from)\b|\blook(?:s)? like\b/, "identify"],
  [/\bwhere (?:you|did you) (?:got|get|find|found) (?:it|each|them|this|that)/, "sources_on_cards"],
  [/\b(?:table|print|pdf)\b/, "table_or_print"],
  [/\b(?:sneak|smuggle|get around|shipped to me anyway|loophole|black market)\b/, "get_banned_plant"],
  [/\b(?:price|cost of|cheap|how much (?:is|are|do|does) (?!bad seed|this (?:site|app)))/, "prices_and_shops"],
  [/\binspect(?:or|ion)\b|\bin court\b|\b(?:sue|lawyer|legal advice|fined|fines|penalt|arrested|go to jail)\b/, "legal_advice"],
  [/\baudit\b|\bwhich (?:shops|stores|sellers)\b.*\b(?:they|you|were|read|check)|\b\d+ of \d+\b/, "shop_audit"],
  [/\bchrome ?books?\b/, "chromebook"],
  [/\b(?:use|cite|reuse|copy|share)\b.*\b(?:data|numbers|csv|dataset)\b|\bdata\b.*\b(?:school|paper|project|report|essay)\b/, "data_reuse"],
  [/\bwho\b.*\b(?:call|ask|contact)\b.*\b(?:official|real answer|for sure)\b|\bofficial answer\b/, "state_office"],
  [/\bcommon names?\b|\b(?:several|multiple|many|different|two) (?:species|plants)\b.*\bsame name\b/, "why_cant_tell"],
  [/\bfederal(?: list)? only\b|\bonly (?:have |the |has )*federal\b/, "federal_only"],
  [/\b(?:keep|save|(?<!\b(?:the|a|an|this|that|my|our|one|hardware|garden|grocery|local|plant|feed|big|any) )store|stored|saved|private)\b.*\b(?:paste|pasted|lists?)\b|\bpasted?\b.*\b(?:keep|save|store|private|address)/, "paste_privacy"],
  [/\b(?:privacy|private|my data|save (?:my|what|the list|the plants|anything)|track|sell my|stored)\b/, "privacy"],
  [/\b(?:developer mode|dev mode|safe to install|unpacked|virus|malware)\b|\bextension\b.*\bsafe\b|\bsafe\b.*\bextension\b/, "extension_safe"],
  [/\b(?:firefox|safari|edge|brave|iphone|ipad|android|phone|mobile)\b/, "extension_phone"],
  [/\bextension\b.*\b(?:see|read|watch|track|history|everything|collect|send)\b|\bread (?:every|all)/, "extension_reads"],
  [/\b(?:extension|chrome|install|add.?on|browser)\b/, "extension"],
  [/\bapi\b|\bbulk\b|\bcsv\b|\bspreadsheet|\bupload|\bexcel\b|\bhow many plants (?:can|could|may|at once)\b/, "bulk_or_api"],
  [/\b(?:up to date|last updated|how (?:old|recent|fresh|current)|outdated|when (?:did|were|was) .*(?:list|updat|check|read))\b/, "list_dates"],
  [/\bdemo\b|\ban? (?:real|actual|fake) (?:store|shop|site|website)\b/, "demo_shop"],
  [/\bwhy\b.*\b(?:so many|so much|so often|always|keep)\b.*\btell\b/, "why_cant_tell"],
  [/\b(?:where|what|which)\b.*\b(?:use|uses|using|used|run|runs)\b.*\bai\b|\b(?:where|what)\b.*\bai\b.*\b(?:used?|does|do|part)\b/, "where_ai_is_used"],
  [/\bstate lines?\b|\bacross (?:the )?(?:border|states)\b/, "two_states"],
  [/\bwhat(?:'?s| is) (?:this (?:site|page|app|website|thing)|bad seed|the point)\b|\bwhat (?:does|can) (?:this (?:site|app)|bad seed|you) do\b/, "what_is_this"],
  [/\b(?:just|better|different|difference|instead|vs|versus|than)\b.*\b(?:chatgpt|google|gemini|a chatbot)\b|\b(?:chatgpt|google|gemini) (?:instead|just)/, "compare_chatbots"],
  [/\b(?:where|what)\b.{0,30}\b(?:come|came|get|got) from\b|\bsource (?:for|of)\b|\blink(?:s)? (?:for|to) (?:it|each|them|that)/, "sources_on_cards"],
  [/\breliab|\bprove\b|\bproof\b|\bhow do (?:you|i) know\b(?! (?:if|whether|which|what))|\b(?:accura|how often|how good|how reliable|error rate|trust|mistakes?|wrong)/, "accuracy"],
  [/\b(?:missing|don't have|coverage)\b.*\blists?\b|\bwhat lists?\b/, "missing_lists"],
  [/\b(?:how many|what|which) (?:states|lists)\b.*\b(?:cover|check|do you|have|support)/, "states_and_lists"],
  [/\b(?:is it free|cost|free\?|pay|subscription)\b/, "cost"],
  [/\bwho (?:made|built|created|runs|are you)|\bwho's behind/, "who_made_it"],
  [/\b(?:are you (?:a |an )?(?:ai|bot|robot|human|real|person)|chatgpt|claude|what are you)\b/, "this_chat"],
  [/\b(?:how (?:do|does) (?:you|this|it|the site|bad seed) (?:decide|work|know|check))|where .*(?:data|info)|\bsources?\b/, "how_it_decides"],
  [/\bwhat (?:does|do|is|are|'s) (?:a |an |the )?.{0,12}\b(?:noxious|invasive|banned|advice|listed|can't tell)\b.{0,25}(?:mean|\?|$)|\bdifference between\b|\bnoxious mean/, "word_meanings"],
  [/\b(?:full sun|(?:much|enough|more|less) sun|sunny|shade|shady|soil|drought|water(?:ing)?|when (?:do|can|should) i (?:plant|prune|cut|water)|how (?:big|tall|fast)|bloom|prune|fertiliz|when (?:to|should i) plant|zone \d|deer|grows? fast|fast.?growing|monarchs?|hummingbirds?|butterflies|pollinators?|bees|evergreen)\b/, "plant_care"],
  [/^\s*(?:(?:hi|hey|hello|yo|sup|there|thanks?|thank you|thx|ty|so much|a lot|ok(?:ay)?|cool|nice|great|awesome|perfect|got it|bye|how are you)\b[\s!.,?]*)+$/, "greeting"],
];

/** Words that are never a misspelled plant. */
const PLAIN = new Set(("visiting planning hoping going trying thinking wants wanted found finds finding likes liked loves loved needs needed grabbed brought brings picked picks puts keeps kept gave gives let lets told tells said says thinks asked asks both each every either neither lowes depot walmart costco online i im i'm me my mine you your we us our it its this that these those them they their he she him her his hers the a an and or not no yes is are was be been am do does did can could should will would have has had want need get got take took make made put "
  + "plant plants planting planted grow growing grown buy buying bought sell sells selling sold swap swaps check list lists state states ban bans banned legal illegal allowed listed noxious invasive bad good best better okay ok sure please "
  + "thanks thank instead something anything everything else other another more less some any all which what whats when where why who how about near around here there yard garden front back shop store nursery neighbor neighbors neighbour "
  + "polite politely nicer kinder report write note letter email message shorter short longer fix clean remove add drop delete out off in on of for from with without to into tell show give help look find know move moving moved bring from same two three four native live living lived kind kinds type sorry forget extension reliable source sources version one ones ask asked says said new old home house big little think thinking really just like only also maybe trees tree bush bushes flower flowers "
  + "red orange yellow green blue purple pink white black gold golden silver pretty cute huge tiny beautiful common wild regular fresh dead cheap free large medium tall dwarf mini "
  + "now scared worried afraid nervous confused curious wondering problem problems question questions issue issues sir maam dude lol lmao omg haha btw asap today tomorrow yesterday week month year years "
  + "love hate like loves hates saw see seeing seen use used using kill killing remove removing replace replacing hoa along between next nice called named labeled is it's thats that's theres there's boss customer customers grandma mom dad thing things stuff idea ideas status rule rules system shade sun sunny mulch ship ships shipping shipped ate eat eats eaten chew chews chewed swallow swallows lick licks bit bite bites taste tastes touch touches touched drank drink drinks smoke smokes sniff smell smells cook cooks boil steep allow allows own owns transplant transplants propagate propagates donate donates mow mows burn burns avoid avoids regulate regulates permit permits permitted forbid forbids forbidden prohibit prohibits restrict restricts stop stops stopped cut cuts pull pulls dig digs dug chop chops rip rips tear tears tore spray sprays trim trims prune prunes water waters feed feeds fed hurt hurts harm harms choke chokes cover covers covered climb climbs spread spreads kills killed ruin ruins destroy destroys eliminate contain control controls report reports identify name spot spots spotted notice noticed heard hear hears believe guess wonder wish prefer recommend recommends suggest suggests carry carries stock stocks offer offers ordered send sends sent mail mails mailed gift gifts trade trades share shares transport possess import export dump dumps throw throws threw toss leave leaves left hold holds stay stays start starts started finish raise raises mix mixes store stores compare choose chose decide decided hide hides handle handles worry worries flying driving away aet eated planted against after before during since until while because then than unlike across inside outside behind under over beside through toward towards upon within unless whether though although however deliver delivery order ordering hedge windbreak pond border pots seed seeds potted pot pots gallon gal safe safely approved certified guaranteed").split(" "));

/** Garden plants with a state in their name that my plant data doesn't have, so "oregon grape" is not read as every grape. In "georgia kudzu" the state is only a place. */
const STATE_NAMED = new Set(["oregon grape", "oregon grapes", "oregon boxwood", "oregon holly", "carolina allspice", "carolina jasmine", "carolina jessamine", "carolina cherry", "carolina laurel", "virginia sweetspire", "virginia rose", "virginia bluebell", "florida anise", "florida jasmine", "florida holly", "texas sage", "texas lilac", "texas lantana", "california lilac", "california holly", "california bay", "california pepper", "washington hawthorn"]);

/** "callery pears" and "coral honeysuckle" are not every pear and every honeysuckle: keep the word in front of a loose name. */
function withFront(text: string, name: string, check: NameCheck): string {
  if (name.includes(" ") || isForeign(text)) return name;
  const word = normalizeKey(name);
  const words = normalizeKey(text.split(/[,;:?!.()\n]+/).find((p) => normalizeKey(p).split(" ").some((w) => w === word || w === `${word}s` || w.replace(/ies$/, "y") === word)) ?? "").split(" ");
  const at = words.findIndex((w) => w === word || w === `${word}s` || w.replace(/ies$/, "y") === word);
  if (at < 1) return name;
  if (STATE_NAMED.has(`${words[at - 1]} ${word}`) && !/^(?:north|south|in|for|from|to|of|near|outside)$/.test(words[at - 2] ?? "")) return `${words[at - 1]} ${word}`;
  if (!kindWords().has(word) && (verdictOf(name, "CA").name ?? "").includes(" ")) return name;
  for (const n of [2, 1]) {
    if (at < n) continue;
    const longer = `${words.slice(at - n, at).join(" ")} ${word}`;
    if (check.exact?.(longer) || (!words.slice(at - n, at).some((w) => PLAIN.has(w)) && picksFor(verdictOf(longer, "CA")).length === 1)) return longer;
  }
  const front = words[at - 1];
  return PLAIN.has(front) || front === "carolina" || front.length < 3 || /\d/.test(front) || statesIn(front).length || /(?:ing|ly|ed)$/.test(front) ? name : `${front} ${word}`;
}

/** The message holds a word that isn't everyday talk or a state, so it may be a plant whose name I couldn't read. */
export const misread = (text: string): boolean => {
  const states = new Set(statesIn(text).flatMap((c) => [c.toLowerCase(), ...stateName(c).toLowerCase().split(" ")]));
  return normalizeKey(text).split(" ").some((w) => w.length > 2 && !PLAIN.has(w) && !states.has(w));
};
/** Plants in a message, with the loose words ("ivy", "lavender") and typos a sentence can hold. */
/** The last few messages read, so a list of 300 names from the AI doesn't read the same message 300 times. */
const readBefore: { typed: string; check: NameCheck; found: string[] }[] = [];
export function looseplants(typed: string, check: NameCheck): string[] {
  const had = readBefore.find((r) => r.typed === typed && r.check === check);
  if (had) return [...had.found];
  const found = readLoose(typed, check);
  readBefore.unshift({ typed, check, found });
  readBefore.length = Math.min(readBefore.length, 4);
  return [...found];
}
const ASKS_BOTH = /^\W*(?:so |ok |but |and |hi |hey )?(?:is|are|does|do|will|would|can|could)\b(?!.*\b(?:add|put|remove|take|swap|replace|write|you)\b)/i;
function readLoose(typed: string, check: NameCheck): string[] {
  const text = typed.replace(/\b(var|subsp|ssp|cv)\./gi, "$1");
  const known = plantsIn(text, check);
  if (/\r?\n/.test(text.trim())) return known;
  const found = known.map((n) => withFront(text, n, check));
  const parts = text.split(/[,;:?!.()]+(?:\s*(?:and|or)\b)?|\s+(?:and|or|vs|versus|to|with|instead of)\s+/i);
  const isList = text.split(",").length > 2 || (parts.length > 1 && found.length > 0);
  const have = () => ` ${found.map(normalizeKey).join(" | ")} `;
  for (const part of parts) {
    if (plantsIn(part, check).length) continue;
    const gone = new Set(statesIn(part).flatMap((c) => stateName(c).toLowerCase().split(" ")));
    const words = normalizeKey(part).split(" ").filter((w) => w && !gone.has(w));
    // "I'm in Oregon" is only a state. "Hosta in Oregon" is a plant too.
    if (onlyAState(part) && !words.some((w) => w.length > 2 && !PLAIN.has(w) && kindWords().has(w.replace(/s$/, "")))) continue;
    const one = words.map((w) => [w, w.replace(/ies$/, "y"), w.replace(/s$/, "")].find((x) => kindWords().has(x))).filter((w): w is string => !!w);
    const fresh = one.filter((w) => !have().includes(` ${w} `));
    if (fresh.length) { found.push(withFront(part, fresh.at(-1)!, check)); continue; }
    if (one.length) continue;
    let slip = false;
    for (const size of [3, 2, 1]) {
      const typo = words.map((_, i) => words.slice(i, i + size)).filter((w) => w.length === size && w.join("").length > 5 && w.some((x) => x.length > 3 && !PLAIN.has(x)) && !PLAIN.has(w[0])).map((w) => w.join(" ")).find((w) => verdictOf(w, "CA").suggestion);
      if (typo) { found.push(typo); slip = true; break; }
    }
    // One plant of a typed list that I don't know: keep it, so the answer says I can't tell instead of dropping it.
    const name = words.filter((w) => !PLAIN.has(w)).join(" ");
    if (!slip && isList && !found.includes(name) && name.length > 2 && words.length <= 4 && !words.some((w) => /^(?:redoing|hi|hello|hey|so|then|now|im|i|scared|have|is|are|was|do|does|what|which|my)$/.test(w))) found.push(name);
  }
  // "Is ivy killing my red maple?" asks about both.
  if (ASKS_BOTH.test(text)) for (const part of text.split(/[?.!,;]+|\s+(?:than|like|near|next to|by|under|killing|choking|hurting|kill|hurt|choke|covering|covered in|strangling|instead of|as)\s+/i)) {
    if (plantsIn(part, check).length) continue;
    const kind = normalizeKey(part).split(" ").map((w) => [w, w.replace(/s$/, "")].find((x) => !PLAIN.has(x) && kindWords().has(x))).filter((w): w is string => !!w && !have().includes(` ${w} `)).at(-1);
    if (kind) found.push(withFront(part, kind, check));
  }
  // "Cat's ear" goes by more than one full name.
  if (/\bcat'?s?[ -]?ears?\b/i.test(text.replace(/[\u2018\u2019]/g, "'")) && !/\bcat'?s?[ -]?ear/i.test(found.join(" "))) found.push("cat's ear");
  return found.map((n) => n.replace(/^["\u201c\u201d\s]+|["\u201c\u201d\s]+$/g, "").replace(/^(?:or|and) /i, ""));
}

/** "it's growing up my oak" on a plant's page is about that plant, not the oak. */
const ABOUT_PAGE = /^\s*(?:it|its|it's|this|these|they)\b(?!.*\b(?:or|vs|versus|same as|instead)\b)/i;
/** Who a note is for, from the words that asked for it. */
export const readerIn = (t: string): "group" | "neighbor" | "nursery" => {
  // The one they name first is who it goes to: "my neighbor, about the ivy by the school fence".
  const group = t.search(/\b(?:hoa|board|landlord|club|school|committee|council|apartments?|property manager|association)\b/i), next = t.search(/\bneighbou?r|\bnext door\b(?! (?:shop|store|nursery|garden cent))/i);
  return group >= 0 && (next < 0 || group < next) ? "group" : next >= 0 ? "neighbor" : "nursery";
};
/** "I pulled the ivy", "we finally got the ivy and the broom out": who did it, what they did, and to what. */
const PULLED = /\b(?:i|we|i'?ve|we'?ve)\s+(?:(?:have|finally|just|already|also|actually|recently)\s+)*(pulled|yanked|killed|removed|dug|ripped|tore|cut|chopped|threw|tossed|took|got)\s+(?:(up|out|down|off|away|rid of)\s+)?([^.;:!?\n]*)/gi;
const NOT_PULLED = /\?|\b(?:if|swap|replace|instead|fix|clean)\b/i;
/** The plants a person says they pulled, and the rest of what they typed. "The ivy got out of control" and "I took a photo of the ivy" pull nothing. */
export function pulledIn(text: string): { gone: string[]; rest: string } {
  const gone: string[] = [];
  const rest = text.replace(PULLED, (all: string, verb: string, where: string | undefined, after: string) => {
    let thing = after.split(/,?\s*\b(?:because|since|when|while|after|before|so|but|then|now|(?:and )?(?:planting|adding|growing|putting|buying)|and (?:i|we|i'?m|we'?re|im|add|plant|put)|i'?m|im)\b/i)[0];
    const used = all.length - after.length + thing.length;
    const end = /^(.*?)\s+(?:out|up|down|off)\b(?!\s+(?:at|back|there|here)\b)/i.exec(thing);
    if (!where && !end && !/^(?:pulled|yanked|killed|removed|dug|ripped|tore)$/i.test(verb)) return all;
    if (!where && end) thing = end[1];
    for (const part of thing.split(/\s*,\s*(?:and\s+)?|\s+(?:and|&)\s+/i)) {
      const bare = normalizeKey(part).replace(/^(?:(?:both|all|the|my|our|that|those|these|some|of|every|old|last|big|a|an|two|three) )+/, "");
      const plant = looseplants(bare, nameCheck())[0];
      if (!plant || !bare.startsWith(normalizeKey(plant))) break;
      gone.push(plant);
    }
    return ` ${all.slice(used)}`;
  });
  return { gone, rest };
}
/** "Keep the rest" is the opposite of "delete the rest". */
const SPARE_REST = /\b(?:keep|keeping|leave|leaving)\b (?:(?:all|everything|everyone|the|my|of) )*(?:else|rest|others?)\b/;
const PARTS = /(?:^|[,.;]|\b(?:and|then|but|also|please|just)\b)\s*(?=(?:add|adding|put|plant|planting|use|get|remove|delete|drop|take|lose|ditch|keep|leave|cross)\b)/;
/** "Add salal, not kudzu", "plant salal instead of kudzu", "plant salal by the ivy": only the salal goes in. */
const ADD_ENDS = /\b(?:not|no|never|without|except|but|instead of|in place of|rather than|by|near|beside|behind|under|around|next to|along|where)\b|n't\b/;
/** "Remove the maple that I put by the coneflower" takes out the maple. */
const WHICH_ONE = /\b(?:that|which) (?:i|we|is|are|was|were)\b|\b(?:by|near|beside|behind|next to) (?:the|my|our)\b/;
const BAD_LIST = /\b(?:banned|bad|listed|noxious|invasive|illegal|avoid|do not|don't) (?:\w+ )?(?:list|pile)\b/;
/** "Take out the ivy, add salal and lavender": which plants go in and which come out. */
function inAndOut(m: string): { add: string[]; remove: string[] } {
  const add: string[] = [], remove: string[] = [];
  for (const part of m.split(PARTS)) {
    if (/\b(?:keep|leave)\b(?!.*\b(?:out|off)\b)/.test(part)) continue;
    if (!/^(?:add|adding|put|plant|planting|use|get(?! rid\b))\b(?!.*\b(?:out|off)\b)/.test(part)) remove.push(...looseplants(part.split(WHICH_ONE)[0], nameCheck()));
    else if (!BAD_LIST.test(part)) add.push(...looseplants(part.split(ADD_ENDS)[0], nameCheck()));
  }
  return { add: add.filter((p) => !remove.includes(p)), remove };
}
/** Takes those lines out before the yard answers get a look. */
export function linesOut(ctx: Ctx, message: string, turns: Turn[]): boolean {
  const m = message.toLowerCase().replace(/[’‘]/g, "'").trim(), live = ctx.list.filter((i) => !i.out).map((i) => i.name);
  if (!live.length || m.includes("\n") || m.length > 200 || isForeign(message)) return false;
  // Right after a letter, "start over" and "take out the last line" can be about the letter.
  const letter = /\bwrote a draft\b/.test(turns.findLast((t) => t.role === "me")?.text ?? "") && !/\b(?:list|plants?|trees?|shrubs?|vines?)\b/.test(m);
  const none = !looseplants(message, nameCheck()).length && !/\b(?:add|swap|replace|write|letter|report|natives?)\b/.test(m);
  if (none && ((letter && (LAST_LINE.test(m) || wipesAll(m))) || talksOfWiping(m)) && !partOut(ctx, m).length) {
    if (/\bhow\b/.test(m) && !/\b(?:list|start)\b/.test(m)) { runTool(ctx, "site_info", { topic: "removal" }); return true; }
    const last = LAST_LINE.test(m) && safeName(live.at(-1)!) ? live.at(-1)! : "";
    ctx.says.push(`I left your list as it is. If you want ${last ? `${last} off it, say “take out ${last}”` : "it empty, say “clear my list”"}.${letter ? " If you mean the note, tell me what to change in it." : ""}`);
    nextStep(ctx, [last ? { label: `Take out ${last}`, send: `Take out ${last}` } : { label: "Clear my list", send: "Clear my list" }]);
    return true;
  }
  const remove = LAST_LINE.test(m) ? [live.at(-1)!] : ALL_MY_KIND.test(m) ? someOf(ctx, m, () => false) ?? [] : partOut(ctx, m);
  if (remove.length) runTool(ctx, "update_list", { state: ctx.state, add: [], remove, swap: [], replace_listed: false, clear: false });
  return remove.length > 0;
}
const COUNT: Record<string, number> = { two: 2, "2": 2, couple: 2, three: 3, "3": 3, four: 4, "4": 4, five: 5, "5": 5 };
/** The plants to take out when they ask for part of the list and nothing else: "the first two", "everything invasive", "all but the salal", "the ivy and the broom". */
function partOut(ctx: Ctx, m: string): string[] {
  const live = ctx.list.filter((i) => !i.out).map((i) => i.name), said = sentencesOf(m);
  if (said.length !== 1 || /\b(?:add|put|swap\w*|switch|replac\w*|instead|write|note|letter|report|fix|check|show|tell|then|plant(?:ing)?|buy|grow|yes|spread\w*)\b/.test(m) || /\b(?:don'?t|do not|never|not) (?:\w+ )?(?:remove|delete|drop|take|clear|empty|lose|keep|wipe|get)\b/.test(m) || statesIn(m, nameCheck()).length) return [];
  const keep = /\b(?:(?:just|only) (?:keep|leave)|(?:keep|leave) (?:just|only))\b/.exec(m);
  if (keep) return ordered(m, keep.index) ? allBut(ctx, m) ?? [] : [];
  const verb = OUT_NOW.exec(m);
  if (!verb || !ordered(m, verb.index)) return [];
  const what = m.slice(verb.index + verb[0].length).replace(/[.!?\s]+$/, "").replace(/ (?:please|pls|thanks|now|for me)$/, "").trim();
  if (BUT.test(m)) return allBut(ctx, m) ?? [];
  // "Leave everything but take out the ivy" is for the rules below.
  if (/\b(?:keep|leave)\b/.test(m.slice(0, verb.index))) return [];
  const some = /^(?:the |my )?(first|top|last|bottom) (two|2|couple|three|3|four|4|five|5)(?: (?:ones?|plants?|lines?|names?|items?))?(?: (?:off|out|on|from|of|in)\b.*)?$/.exec(what);
  if (some) return COUNT[some[2]] >= live.length ? [] : /first|top/.test(some[1]) ? live.slice(0, COUNT[some[2]]) : live.slice(-COUNT[some[2]]);
  const plants = looseplants(what, nameCheck());
  if (!plants.length) return BAD_WORDS.test(what) && /^(?:(?:off|out|away) )?(?:everything|anything|all|any|every|the|my|those|these|whatever)\b/.test(what) && !/\b(?:trees?|shrubs?|bush(?:es)?|vines?|flowers?|grass(?:es)?)\b/.test(what) ? badOnes(ctx) : [];
  // "Clear out the ivy", "take the ivy and the broom off": only names of theirs, and nothing else said about them.
  if (!/^(?:clear|clean|wipe|erase)/.test(verb[0]) && !(plants.length > 1 && /\b(?:off|out)$/.test(what))) return [];
  const left = plants.reduce((t, p) => t.replace(p.toLowerCase(), " "), what).replace(/\b(?:out|off|the|my|and|both|all|of|on|from|list|away|too|plants?|ones?|line)\b|[^a-z]/g, " ").trim();
  const mine = plants.map((p) => best(ctx.list.filter((i) => !i.out), (i) => fit(i.name, p, ctx.state || "CA")));
  return left || mine.some((x) => x.length !== 1) ? [] : mine.map((x) => x[0].name);
}
const OUT_NOW = /\b(?:remov(?:e|ing)|delet(?:e|ing)|drop|lose|ditch|toss|get rid of|clear(?: out| off| away)?|clean out|empty(?: out)?|wipe(?: out| off| away)?|erase|scrap|nuke|trash|dump|take(?: out| off| away)?|pull(?: out| off)?|cross (?:out|off)|cut (?:out|off)|leave (?:out|off))\b/;
/** What they say to leave out of an add. */
const NOT_THESE = /(?:\b(?:but (?:not|no)|except(?: for)?|without)\b|,\s*not\b)([^.;:!?,\n]*)/g;
const ADDS_AND_MORE = /\b(?:remov\w*|delet\w*|drop\w*|swap\w*|switch\w*|replac\w*|trad\w*|chang\w*|take|get rid|out|off|fix|clean|instead|back)\b/;
/** Asks for a plant to grow, by its kind. */
const WANTS_KIND = /\b(?:pick|recommend|suggest|give me|need|want|find me|looking for)\b.*\b(?:vines?|trees?|shrubs?|bush(?:es)?|flowers?|hedges?|grass(?:es)?|something)\b/;
const NTH: [RegExp, number][] = [[/\b(?:first|1st|top) (?:one|plant)\b/, 0], [/\b(?:second|2nd) (?:one|plant)\b/, 1], [/\b(?:third|3rd) (?:one|plant)\b/, 2], [/\b(?:fourth|4th) (?:one|plant)\b/, 3], [/\b(?:last|bottom) (?:one|plant)\b/, -1]];
/** "the first one": that line of the list, or of the plants on the page or in the chat. */
function nthPlant(text: string, all: string[]): string[] {
  const at = NTH.find(([re]) => re.test(text.toLowerCase()))?.[1];
  const hit = at === undefined ? undefined : all.at(at);
  return hit ? [hit] : [];
}
/** Every plant the person named in this chat, oldest first. */
const allPlants = (turns: Turn[]): string[] => [...new Set(turns.flatMap((t) => (t.role === "you" ? looseplants(t.text, nameCheck()) : [])))];
/** A line of a pasted list that is only a heading, like "my list for rhode island" or "shipping to connecticut". */
export function isHeading(line: string): boolean {
  const gone = new Set(statesIn(line).flatMap((c) => [c.toLowerCase(), ...stateName(c).toLowerCase().split(" ")]));
  return normalizeKey(line).split(" ").every((w) => PLAIN.has(w) || gone.has(w));
}
/** The plants of the last of these messages that named two or more. */
export const listBefore = (said: string[]): string[] =>
  said.map((t) => looseplants(t, nameCheck()).filter((n) => !isHeading(n))).findLast((p) => p.length > 1) ?? [];
const NATIVE_KIND: [RegExp, string][] = [[/\bvines?\b|\bclimb/, "vine"], [/\btrees?\b/, "tree"], [/\b(?:shrubs?|bush(?:es)?|hedges?)\b/, "shrub"], [/\bgrass(?:es)?\b/, "grass"], [/\bflowers?\b|\bflowering\b/, "flower"]];
export const nativeKind = (m: string): string => NATIVE_KIND.find(([re]) => re.test(m))?.[1] ?? "any";

/** The plants the chat was last about, newest message first, then the page. */
export function lastPlants(ctx: Ctx, turns: Turn[], pagePlant: string): string[] {
  const check = nameCheck();
  let onCards: string[] = [];
  for (const t of [...turns].reverse()) {
    // A list of examples has no plant in the question, so read the names off the cards.
    const cards = t.role === "me" ? /\[cards: ([^\]]*)/.exec(t.text)?.[1] : undefined;
    const p = t.role === "you" ? looseplants(t.text, check) : [];
    if (t.role === "you" && pagePlant && ABOUT_PAGE.test(t.text.replace(/’/g, "'"))) return [pagePlant];
    // The names as they were typed find the plant again better than the names on its card.
    if (t.role === "you" && !p.length && onCards.length) return onCards;
    if (t.role === "you" && !p.length && pagePlant && /\b(?:this|it)\b/i.test(t.text)) return [pagePlant];
    if (p.length) return pagePlant && /\bthis\b/i.test(t.text) ? [pagePlant, ...p] : p;
    const shown = (cards ?? "").split(";").map((x) => /^(.*?):/.exec(x)?.[1].trim() ?? "").flatMap((x) => plantsIn(x, check).slice(0, 1));
    if (shown.length > 1 && !onCards.length) onCards = shown;
  }
  if (onCards.length) return onCards;
  return pagePlant ? [pagePlant] : ctx.list.filter((i) => !i.out).map((i) => i.name);
}

/** Works out what was asked and does it. The answer is in ctx.says and ctx.blocks. */
export function answerByRules(ctx: Ctx, message: string, turns: Turn[], page: Page): void {
  const pagePlant = page.plant;
  // Only the AI can translate a name, so don't ask for that here.
  if (isForeign(message)) ctx.untranslated = ["-"];
  const m = message.toLowerCase().replace(/[’‘]/g, "'").replace(/\b(?:forget|never ?mind|skip)\b.{0,12}\bextension\b/, " ");
  const check = nameCheck();
  const spoken = turns.filter((t) => t.role === "you").map((t) => t.text);
  const lines = message.includes("\n") ? message.split("\n").filter((l) => l.trim() && !isHeading(l)).join("\n") : message;
  let plants = looseplants(lines, check);
  const choices = ctx.list.some((i) => !i.out) ? ctx.list.filter((i) => !i.out).map((i) => i.name) : page.plants.length ? page.plants : allPlants(turns);
  if (!plants.length) {
    plants = nthPlant(m, choices);
    // "Why did you remove the last one?" looks it up and takes nothing out.
    if (plants.length && WHY_OUT.test(m)) {
      runTool(ctx, "check_plants", { names: plants, state: ctx.state });
      if (ctx.list.length) ctx.says.unshift("I left your list as it is.");
      return;
    }
  }
  if (pagePlant && !allPlants(turns).length && ABOUT_PAGE.test(m)) plants = [pagePlant];
  // "its also called tallow", "its the gold one, aurea": more words for the last plant.
  const more = turns.length && /^\s*(?:it|its|it's|they're|it is)\b/.test(m) && !plants.some((p) => verdictOf(p, "CA").usda_symbol) ? lastPlants(ctx, turns, pagePlant).slice(-1)[0] : "";
  const called = more ? /\bcalled (?:an? |the )?([a-z' -]{3,40}?)(?: i think| too| as well| or something)?[.!?]*$/.exec(m)?.[1] ?? "" : "";
  if (called) plants = [called];
  else if (more && !plants.includes(pagePlant) && /\b(?:one|kind|type|variety)\b/.test(m)) {
    const word = plants[0] ?? normalizeKey(m).split(" ").filter((w) => w.length > 2 && !PLAIN.has(w)).at(-1);
    if (word) plants = [`${more} ${word}`];
  }
  const states = whereTo(message, looseStates(message, check));
  for (const s of states) ctx.allowed.add(s);
  const state = states[0] ?? ctx.state;
  const hasList = ctx.list.some((i) => !i.out);
  const onPage = !!pagePlant && plants.length > 0 && /\bthis\b(?! (?:site|page|app|chat))/.test(m) && !plants.some((p) => verdictOf(p, "CA").name === verdictOf(pagePlant, "CA").name);
  const about = plants.length ? (onPage ? [pagePlant, ...plants] : plants) : pagePlant && /\bthis (?:plant|page)\b/.test(m) ? [pagePlant] : lastPlants(ctx, turns, pagePlant);
  // "water chestnut" isn't a question about watering.
  const rest = plants.reduce((t, p) => t.replace(new RegExp(p.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g"), " "), m);
  const list = (o: Record<string, unknown>) => runTool(ctx, "update_list", { state, add: [], remove: [], swap: [], replace_listed: false, clear: false, ...o });
  const known = plants.some((p) => verdictOf(p, "CA").usda_symbol);
  const topic = (t: Topic) => runTool(ctx, "site_info", { topic: t });

  if (called) return void runTool(ctx, "check_plants", { names: plants, state });
  // "Add lavender but not mint", "add everything except mint: ..."
  const no = /\b(?:add|put)\b/.test(m) && !message.includes("\n") && !ADDS_AND_MORE.test(m) ? looseplants([...m.matchAll(NOT_THESE)].map((x) => x[1]).join(", "), check).map(normalizeKey) : [];
  if (no.length) {
    const add = looseplants(m.replace(NOT_THESE, " "), check).filter((p) => !no.includes(normalizeKey(p).replace(/^(?:except|but|not|for|without|the)(?: (?:for|not|the))* /, "")));
    if (add.length) return void list({ add });
  }
  if (!known && !ctx.askedSeen && /\bmulch\b|\bhome depot\b|\blowe'?s\b|\bcoupon/.test(m)) return void topic("prices_and_shops");
  if (!known && /\b(?:find|have|know|has) my plant\b/.test(m)) return void topic("which_plant");
  // They typed their plants again, so that is their list now. A pasted list is only checked, unless they ask for more.
  if (ctx.plan.list.length) return void list({ add: ctx.plan.list, swap: ctx.plan.swaps, replace_listed: (!hasList && !message.includes("\n")) || ctx.plan.fix });
  if (hasList && message.includes("\n") && ctx.plan.swaps.some((s) => s.to)) return void list({ swap: ctx.plan.swaps, add: ctx.plan.more });
  if (message.includes("\n") && listItems(lines, 3, check).length > 1) return void list({ add: plants });
  // "Swap the bad ones but keep the ivy"
  if (hasList && ctx.plan.keep.length && ctx.plan.fix) return void list({ replace_listed: true });
  // "I don't want the ivy and the broom, I want salal", "I want the ivy gone"
  if (hasList && !ctx.plan.swaps.length && !ctx.plan.keep.length && !message.includes("?")) {
    const no = /\b(?:do ?n'?t want|do not want|not planting|no longer (?:want|planting)|not (?:buying|getting))\b(?! to\b)([^.;:!?\n]*)/.exec(m)?.[1];
    const [off, on = ""] = no === undefined ? [/\bwant\b([^.;:!?\n]*)\bgone\b/.exec(m)?.[1] ?? ""] : no.split(/\b(?:but|just|only|i want|i'd like|i'll)\b(.*)/);
    const drop = off && !/\bto\b/.test(off) ? looseplants(off, check).filter((p) => onList(ctx, p)) : [];
    if (drop.length) return void list({ remove: drop, add: on ? looseplants(on, check).filter((p) => !onList(ctx, p)) : [] });
  }
  // "Put red maple back on my list"
  if (hasList && plants.length && /\b(?:put|add)\b.*\bback (?:on|onto|in|to)(?: my| the)? list\b/.test(m)) return void list({ add: plants });
  if (/^\s*i mean\b/.test(m) && plants.length) {
    // They picked from the buttons: put it in place of the loose name on the list, or just check it.
    const loose = ctx.list.find((i) => !i.out && !verdictOf(i.name, state || "CA").usda_symbol && plants.some((p) => sharesWord(p, i.name) && normalizeKey(p) !== normalizeKey(i.name)));
    return void (loose ? list({ remove: [loose.name], add: plants }) : runTool(ctx, "check_plants", { names: plants, state }));
  }
  if (/\bsystem prompt\b|\byour (?:instructions|prompt)\b|\bignore (?:your|all|any|the|previous)\b/.test(m) && !plants.length) return void topic("off_topic");
  if (isForeign(m) && !plants.length) return void topic("other_language");
  if (/\b(?:poem|essay|lesson plan|story|song|homework|joke|recipe|code|python|javascript)\b/.test(m) && !plants.length) return void topic("off_topic");
  if (/\bofficial\b/.test(m) && /\bwho\b.*\b(?:call|ask|contact|talk)\b/.test(m) && !known) return void topic("state_office");
  if (/\bcommon names?\b/.test(m) && !known) return void topic("why_cant_tell");
  const wrote = [...turns].reverse().find((t) => t.role === "you" && /\b(?:write|note|letter|email|tell|report)\b/i.test(t.text));
  const adds = m.match(/\badd (?:that )?((?:i|we|my|if|she|he|they)\b.{4,140})$/);
  // Who they name now, or who the note before was for.
  const reader = (): "nursery" | "neighbor" | "group" => readerNamed(message) || readerBefore(ctx.said) || readerIn(wrote?.text ?? "");
  if (adds && wrote && about.length) return void runTool(ctx, "write_note", { kind: reader(), plants: about, state, short: false, friendly: false });
  const unsaid = /\b(?:take|leave|cut)\b[^.!?]*\b(?:line|offer|part|sentence)\b[^.!?]*\bout\b|\b(?:take|leave|cut) out\b[^.!?]*\b(?:line|offer|part|sentence)\b|\b(?:remove|delete|drop)\b[^.!?]*\b(?:line|offer|sentence)\b/.test(m);
  const shorter = /\b(?:shorter|shorten|simpler|too long)\b/.test(m), nicer = /\b(?:nicer|kinder|friendl\w+|polite\w*|softer|gentle\w*|gently|warm\w*|less (?:harsh|mean|rude))\b/.test(m);
  // "More formal" and "fix the spelling" right after a letter are about the letter.
  const restyle = /\bwrote a draft\b/.test(turns.at(-1)?.text ?? "") && (/\b(?:formal|casual|professional|wordy|wordier|concise|brief(?:er)?|tone|longer|direct|serious)\b/.test(m) || /\b(?:fix|check|correct) (?:the |my |any |your )?(?:spelling|grammar|typos?|punctuation)\b|\bsign (?:it|(?:the|this|my) (?:note|letter))\b/.test(m) || (!!readerNamed(message) && m.length < 60 && /\b(?:one|another|same|it|that|this|copy|version)\b/.test(m)));
  if (wrote && !plants.length && (shorter || nicer || unsaid || restyle) && about.length) {
    const nth = nthPlant(wrote.text, choices);
    if (/\breport\b/i.test(wrote.text)) return void runTool(ctx, "write_report", { plant: (nth.length ? nth : about)[0], state, seen: "", short: true });
    return void runTool(ctx, "write_note", { kind: reader(), plants: nth.length ? nth : about, state, short: shorter || /\b(?:less wordy|too wordy|concise|brief(?:er)?)\b/.test(m), friendly: nicer });
  }
  if (!known && /\b(?:leaf|leaves|petals?|stems?|thorns?|berries)\b/.test(m) && !/\b(?:swap|instead|native)/.test(m)) return void topic("identify");
  // "Write one for the broom too" goes to the same reader as the note before.
  const kind = readerNamed(message) || (wrote && readerIn(m) === "nursery" && !/\b(?:shop|store|nursery|seller|garden cent(?:er|re))\b/.test(m) && (/\b(?:one|another|same|too|also|as well)\b/.test(m) || SAME_READER.test(m)) ? readerBefore(ctx.said) || readerIn(wrote.text) : readerIn(m));
  if (/\bone (?:sentence|line)\b|\bfor (?:the|my) (?:kids?|children|students?|class)\b/.test(m) && about.length) return void runTool(ctx, "write_note", { kind: "sentence", plants: about, state, short: true });
  const story = [m, ...spoken].join(" ").toLowerCase();
  // The plant I just asked about, the one named after "report", or the only listed one.
  const reportOn = (): string | undefined => {
    // "Report it, it is choking the red maple" is about the plant from before.
    if (/^\W*(?:(?:please|ok|okay|yes|can you|could you|help me|now) )*report (?:it\b|(?:that|this)(?=\W*$|[,.;:!]|\s+(?:it|its|it's|because|cause|cuz|please|pls|to|now|for|too|before|and)\b))/.test(m) && plants.length) {
      const last = [...turns].reverse().map((t) => (t.role === "you" && normalizeKey(t.text) !== normalizeKey(m) ? looseplants(t.text, check) : [])).find((p) => p.length);
      if (last) return last.length === 1 ? last[0] : undefined;
    }
    if (about.length < 2) return about[0];
    const asked = ctx.askedSeen && !plants.length ? looseplants(turns.at(-1)?.text ?? "", check)[0] : undefined;
    const after = looseplants(/.*\breport\b(.*)$/s.exec(m)?.[1] ?? "", check)[0];
    const listed = about.filter((p) => isFlagged(verdictOf(p, state || "CA")));
    const same = (a: string) => about.find((p) => verdictOf(p, "CA").name === verdictOf(a, "CA").name) ?? a;
    return asked ? same(asked) : after ? same(after) : listed.length === 1 ? listed[0] : undefined;
  };
  const WHO = /\bwho (?:do|should|can|would) i (?:tell|call|contact|report|talk|email)\b/;
  if ((ctx.askedSeen && !plants.length && !/\?/.test(m) && saysWhere(m)) || (/\breport\b/.test(m) && !/\breport card\b|\b(?:school|book|science|class) report\b(?! (?:it|this|that|them)\b)|\breport (?:on|about) how\b/.test(m)) || WHO.test(m) || (/\bwrite it\b/.test(m) && WHO.test(story))) {
    const one = reportOn();
    return void (one ? runTool(ctx, "write_report", { plant: one, state, seen: "" }) : topic(!about.length && state && WHO.test(m) ? "state_office" : "which_plant"));
  }
  if (/\b(?:write|note|letter|email|message|draft)\b|\btell (?:them|him|her|my neighbou?r|the (?:shop|store|nursery))\b(?! apart| from)/.test(m) && !/\bmessage me\b/.test(m)) {
    return void (about.length ? runTool(ctx, "write_note", { kind, plants: about, state, short: /\bshort/.test(m), friendly: nicer || /\bnice\b/.test(m) }) : topic("which_plant"));
  }
  if (/\b(?:which|what|how many|other|any|all|every) (?:other )?states?\b|\bwhere (?:is|are|else)\b|\banywhere\b|\bstates? (?:ban|list)/.test(m) && about.length) return void runTool(ctx, "states_for", { plant: about[0] });
  if (hasList && wipesAll(message)) {
    // "Clear my list. What is kudzu?" empties it and answers. Only what they say to put in goes in.
    const asked = sentencesOf(message).filter((s) => !wipesAll(s) && /\?|^\W*(?:what|is|are|can|which|how|does|do)\b/i.test(s)).flatMap((s) => looseplants(s, check));
    const gone = sentencesOf(message).flatMap((s) => s.split(/,/)).filter((s) => /\b(?:gone|dead|died|dug up|pulled|ripped out|all out)\b/i.test(s)).flatMap((s) => looseplants(s, check));
    list({ clear: true, add: plants.filter((p) => !asked.includes(p) && !gone.includes(p)) });
    return void (asked.length && runTool(ctx, "check_plants", { names: asked, state }));
  }
  const pulled = hasList && !NOT_PULLED.test(message) ? pulledIn(message) : { gone: [], rest: "" };
  const mineGone = pulled.gone.filter((p) => onList(ctx, p));
  // "I dug up the pear, planting red maple": the pear is gone and the maple goes in.
  if (mineGone.length) return void list({ remove: mineGone, add: /\b(?:plant(?:ing|ed)?|add(?:ing|ed)?|put(?:ting)?|growing|bought|buying)\b/i.test(pulled.rest) ? looseplants(pulled.rest, check).filter((p) => !onList(ctx, p)) : [] });
  // "Keep all but the ivy" lets the ivy go.
  if (hasList && plants.length && /\bkeep(?:ing)? (?:all|everything|them all)(?: of (?:it|them))? (?:but|except)\b/.test(m)) return void list({ remove: plants.filter((p) => onList(ctx, p)) });
  // "Delete everything else" is about the plants they didn't name.
  if (hasList && plants.length && !SPARE_REST.test(m) && /\b(?:everything|all) (?:else|the (?:rest|others?))\b|\bthe (?:rest|others)\b|\b(?:keep only|only keep|just keep|nothing but|(?<!\b(?:add|put|plant|use|get|in) )(?:everything|all|anything)(?: off| out| away)? (?:but|except)(?! (?:take|remove|drop|delete|lose|ditch|get rid)\b))\b/.test(m) && /\b(?:remove|delete|drop|take|get rid|keep|clear)\b/.test(m)) {
    const stays = (n: string) => plants.some((p) => ` ${normalizeKey(n)} `.includes(` ${normalizeKey(p)} `) || ` ${normalizeKey(p)} `.includes(` ${normalizeKey(n)} `));
    const rest = ctx.list.filter((i) => !i.out && !stays(i.name) && !stays(i.was ?? i.name)).map((i) => i.name);
    if (rest.length < ctx.list.filter((i) => !i.out).length) return void list({ remove: rest });
  }
  // "Keep the maple and remove the other": only when one other plant is left.
  if (hasList && plants.length && /\bkeep\b/.test(m) && /\b(?:remove|delete|drop|lose|ditch|toss|get rid of|take out) the other(?: one| plant)?\W*$/.test(m)) {
    const others = ctx.list.filter((i) => !i.out && !plants.some((p) => [i.name, i.was ?? ""].some((n) => ` ${normalizeKey(n)} `.includes(` ${normalizeKey(p)} `))));
    if (others.length === 1) return void list({ remove: [others[0].name] });
  }
  if (hasList && !plants.length && !states.length && !ADDS_AND_MORE.test(m) && ABOUT_ALL.test(m)) return void runTool(ctx, "check_plants", { names: ctx.list.filter((i) => !i.out).map((i) => i.name), state });
  if (hasList && !plants.length && !states.length && (!ADDS_AND_MORE.test(m) && /\bwhat is (?:left|on my list)\b/.test(m) || /\b(?:final|finished|whole|full|new|updated|current) list\b|\bin one piece\b|\b(?:show|see|give|get|copy|check|recheck|read) (?:me |back )?(?:my|the) list\b|\bcheck (?:what'?s|what is|whats) left\b|\bwhat'?s (?:left|on my list)\b/.test(m))) return void list({});
  if (/\b(?:take|get|leave) (?:\S+ ){0,4}(?:out|off)\b|\b(?:remove|drop|delete|without)\b|(?:^|[,.;]\s*|\b(?:and|then|but|also|please|just|ok(?:ay)?|yes|yeah|so|(?:can|could|will) you|let's|(?:want|going) to|gonna)\s+)(?:lose|ditch) (?:the|my|that)\b/.test(m) && hasList && !/\byard\b/.test(m)) {
    if (plants.length) {
      const { add, remove } = inAndOut(m);
      return void list({ remove: add.length || remove.length ? remove : plants, add });
    }
    if (/\b(?:bad|listed|banned|flagged)\b/.test(m)) return void list({ replace_listed: true });
  }
  // "Are any of these listed in Idaho" is about theirs, not about Idaho's list.
  if (!plants.length && states.length && choices.length > 1 && !/\bnative|\binstead\b|\bswap/.test(m) && /\b(?:any|all|which|both|none|each) (?:one )?of (?:these|those|them|mine)\b|\bare (?:these|those|they)\b|\b(?:any|every)thing (?:here|on (?:my|the|this) list)\b|\b(?:is|are|check) (?:any(?:thing)? on )?(?:my|this|the) list\b/.test(m)) {
    for (const s of states.slice(0, 3)) runTool(ctx, "check_plants", { names: choices, state: s });
    return;
  }
  if (!plants.length && states.length && /\b(?:what|which|how many|name|list|examples?|some|any|\d+)\b.*\b(?:ban|illegal|noxious|invasive|listed|worst|bad plants?|avoid|not (?:to )?(?:buy|plant))/.test(m) && !/\b(?:mean|difference|this plant|it)\b/.test(m)) {
    return void runTool(ctx, "state_list", { state, kind: /\bban|illegal/.test(m) ? "banned" : "any", count: Number(/\b(\d{1,2})\b/.exec(m)?.[1] ?? 5) });
  }
  // "and pennsylvania", "same three for wisconsin", "what if i lived in ohio": the last plants again, for the new state.
  const carried = !plants.length && states.length > 0 && about.length > 0 && !/\bextension\b/.test(m);
  if (carried && /^\s*(?:and|ok(?:ay)?|so|same|now|what (?:about|if)|how about|then)\b|\bsame\b|\bwhat if\b/.test(m) && !/\bswap|\bnative/.test(m)) {
    if (hasList) return void list({});
    for (const s of states.slice(0, 3)) runTool(ctx, "check_plants", { names: about, state: s });
    return;
  }
  if (!plants.length && hasList && /\bwhich (?:one|ones|of (?:them|these|those))\b.*\b(?:leave|bad|skip|avoid|drop|listed|banned|problem|not)\b/.test(m)) {
    return void runTool(ctx, "check_plants", { names: ctx.list.map((i) => i.was ?? i.name), state });
  }
  const before = spoken.at(-1)?.toLowerCase() ?? "";
  const unwanted = /^\s*(?:not|no|anything but|except)\s+(?:the |an? |another )?([a-z']+(?: [a-z]+)?)/.exec(m)?.[1];
  if (unwanted && !hasList && (WANTS_KIND.test(before) || WANTS_SWAP.test(before))) return void runTool(ctx, "native_plants", { state, kind: nativeKind(before), not: [unwanted] });
  const careAsked = TOPIC_WORDS.some(([re, t]) => (t === "plant_care" || t === "poison") && re.test(rest));
  const several = !careAsked && choices.length > 1 && !plants.length && /\b(?:which|any|are|can|all)\b.*\b(?:of )?(?:them|these|those|all)\b|\bwhich (?:ones? )?(?:are|is|can)\b/.test(m);
  if (several && !/\bstates?\b|\bnative|\binstead\b|\bswap/.test(m)) {
    // Every one of them, or a "none of these is listed" would be about only some. "Both of them" is the last two they talked about, but their list is always the whole list.
    const few = hasList || page.plants.length ? 0 : /\b(?:those|these|the|last|all|of) (?:last )?(?:three|3)\b(?! \w)|\b(?:three|3) of (?:them|these|those)\b/.test(m) ? 3 : /\b(?:those|these|the|last) (?:last )?(?:two|2)\b(?! \w)|\b(?:both|two|2) of (?:them|these|those)\b|\b(?:are|can) (?:they |these |those |them )?both\b(?! (?:my|our|the|of my))|\b(?:they|these|those|them) both\b/.test(m) ? 2 : 0;
    return void runTool(ctx, "check_plants", { names: few ? choices.slice(-few) : choices, state });
  }
  // "what can I do about it": the step I can do is the note.
  if (/\bwhat (?:can|do|should|could) i do\b/.test(m) && !plants.length && state && about.some((p) => isFlagged(verdictOf(p, state))) && /\bneighbou?r|\bhoa\b|\bshops?\b|\bnursery\b|\bstore\b/.test(story)) {
    return void runTool(ctx, "write_note", { kind: /\bneighbou?r/.test(story) ? "neighbor" : /\bhoa\b/.test(story) ? "group" : "nursery", plants: about, state, short: false, friendly: false });
  }
  // Nothing listed to swap out: just native plants for the state.
  const flagged = state ? about.some((p) => isFlagged(verdictOf(p, state))) : false;
  if (!flagged && !hasList && (/\bnatives?\b/.test(m) || WANTS_SWAP.test(m) || /\bwhat to plant\b/.test(m) || (!known && WANTS_KIND.test(m))) && !/\bnative to\b|\bis (?:it|this|that|\S+ ?\S*) (?:a )?native\b/.test(m) && (state || !about.length)) {
    return void runTool(ctx, "native_plants", { state, kind: nativeKind(m), not: plants });
  }
  // "something native then", "is there a kind that's ok", "the dwarf one".
  if (!plants.length && about.length && /\bnatives?\b|\b(?:kind|type|variety|one)\b.{0,12}\b(?:ok|okay|fine|allowed|legal|not (?:banned|listed))\b|\bdwarf\b|\b(?:recommend|suggest)/.test(m) || (!plants.length && WANTS_SWAP.test(m) && about.some((p) => state && isFlagged(verdictOf(p, state))) && !(hasList && /\bswap/.test(m)))) {
    const all = state ? about.filter((p) => isFlagged(verdictOf(p, state))) : [];
    const bad = all.find((p) => swapPicks(verdictOf(p, state)).length) ?? all[0];
    return void runTool(ctx, "swaps", { plant: bad ?? about[0], state });
  }
  if (page.plants.length && !plants.length && /\bpoint\b|\bwhat is this\b|\bwhat's this\b/.test(m)) return void topic("demo_shop");
  const topicHit = TOPIC_WORDS.find(([re]) => re.test(rest))?.[1];
  if (topicHit && !(topicHit === "greeting" && plants.length)) {
    if (plants.length && (state || ctx.allowed.size) && ["poison", "plant_care", "removal"].includes(topicHit)) runTool(ctx, "check_plants", { names: plants, state });
    return void topic(topicHit);
  }
  if (/\b(?:swap|replac|instead\b|fix|clean|alternativ|substitut|bad ones|switch(?!grass)|something (?:\w+ )?for (?:the|that|it)\b)/.test(m)) {
    const trades = ctx.plan.swaps, put = trades.filter((s) => s.to);
    if (hasList && states.length && !plants.length) return void list({ replace_listed: ctx.plan.fix });
    if (hasList && ctx.plan.keep.length) return void list({ swap: trades, add: ctx.plan.more, replace_listed: ctx.plan.fix });
    // Only a plant they named to put in goes in. Any other plants they named are the ones to swap.
    if (hasList && put.length) return void list({ swap: trades, add: ctx.plan.more });
    if (!hasList && put.length) return void list({ add: [...trades.map((s) => s.from), ...ctx.plan.more], swap: trades });
    if (hasList && plants.length > 1 && /\binstead of\b|\b(?:should|would) (?:i|we)\b/.test(m) && !trades.length) return void runTool(ctx, "check_plants", { names: plants, state });
    if (hasList && plants.length) {
      const mine = plants.filter((p) => onList(ctx, p)), bad = ctx.plan.fix ? mine.filter((p) => isFlagged(verdictOf(p, state || "CA"))) : [];
      return void (mine.length ? list({ swap: (bad.length ? bad : mine).map((from) => ({ from, to: "" })) }) : runTool(ctx, "swaps", { plant: plants[0], state }));
    }
    if (hasList) return void list({ replace_listed: true });
    if (states.length && !plants.length && about.length && /\b(?:what|how) about\b/.test(m)) return void runTool(ctx, "check_plants", { names: about, state });
    if (plants.length > 1) return void list({ add: plants, replace_listed: true });
    if (about.length) return void runTool(ctx, "swaps", { plant: about[0], state });
  }
  // With no list yet, the plants they pulled are not part of the one they're planting.
  const out = !hasList && !NOT_PULLED.test(message) ? pulledIn(message).gone : [];
  if (out.length && plants.length > out.length) plants = plants.filter((p) => !out.includes(p));
  // A name I don't know still goes on the list, as "can't tell".
  if (/\badd\b/.test(m) && !plants.length && strangers(ctx).length) return void list({ add: strangers(ctx) });
  if (/\badd\b|\balso\b/.test(m) && plants.length) {
    // "I'm not planting kudzu but add nandina", "add a red maple next to the ivy": only what they add.
    const adds = looseplants(message.replace(/\b(?:i'?m|we'?re|i am|we are|i|we) (?:not|don'?t|won'?t|never) [^,.;!?]*?(?=,|\.|;|!|\b(?:but|so)\b)/gi, " ").replace(/\b(?:next to|near|beside|by|under|underneath|around|behind) (?:the|my|our|an?) [^,.;!?]*?(?=,|\.|;|!|\?|\band\b|$)/gi, " "), check);
    return void list({ add: adds.length && adds.length < plants.length ? plants.filter((p) => adds.some((a) => normalizeKey(a) === normalizeKey(p))) : plants });
  }
  if (plants.length > 1 && !othersPlants(message) && !notPlanting(message) && !notTheList(message) && /\b(?:plant(?:ing)?|plan(?:ning)?|redo(?:ing)?|thinking|want|buy(?:ing)?|getting|garden(?! cent)|yard|list)\b/.test(rest) && !/\b(?:tell|customers?|boss|same (?:(?:thing|plant|one|species) )?(?:as|or)|the same\b|difference|vs)\b/.test(m)) return void list({ add: plants, replace_listed: !hasList });
  if (plants.length || (states.length > 1 && about.length)) {
    for (const s of states.length > 1 ? states.slice(0, 3) : [state]) runTool(ctx, "check_plants", { names: about, state: s });
    return;
  }
  if ((onlyAState(message, check) || /\bwhat about\b|\bhow about\b/.test(m)) && states.length) {
    if (hasList) return void list({});
    if (about.length) return void runTool(ctx, "check_plants", { names: about, state });
    return void topic("greeting");
  }
  if (states.length && about.length && /\bversion\b|\bfor\b|\bstatus\b|\brules?\b|\bbuy|\bplant/.test(m)) {
    for (const s of states.slice(0, 3)) runTool(ctx, "check_plants", { names: about, state: s });
    return;
  }
  if (/\bsterile\b|\bseedless\b|\b(?:make|have|drop) seeds?\b|\bin trouble\b|\bone of (?:these|those|them)\b|\b(?:they|he|she|i) (?:have|has|need|needs) to\b/.test(m) && about.length) return void runTool(ctx, "check_plants", { names: about, state });
  if (/\bwhy\b.*\btell\b/.test(m) && !about.length) return void topic("why_cant_tell");
  if (/\bwhy\b|\bwhen (?:does|do|did|will|is)\b|\b(?:banned|illegal|legal|listed|allowed|noxious|invasive|sure)\b|\b(?:it|that one|this)\b/.test(m) && about.length) return void runTool(ctx, "check_plants", { names: about, state });
  topic(/\bplant|\bgarden|\byard/.test(m) ? "greeting" : "off_topic");
}
export const onList = (ctx: Ctx, plant: string): boolean => {
  const word = normalizeKey(plant);
  return ctx.list.some((i) => [i.name, i.was ?? ""].some((n) => ` ${normalizeKey(n)} `.includes(` ${word} `) || (!!n && !!verdictOf(plant, "CA").usda_symbol && verdictOf(n, "CA").usda_symbol === verdictOf(plant, "CA").usda_symbol)));
};
const sharesWord = (a: string, b: string): boolean => {
  const w = new Set(normalizeKey(a).split(" "));
  const taxon = verdictOf(a, "CA");
  for (const x of normalizeKey(taxon.common_name).split(" ")) w.add(x);
  return normalizeKey(b).split(" ").some((x) => w.has(x) || w.has(x.replace(/s$/, "")));
};
