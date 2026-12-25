/** Answers without any AI: reads the message with plain word rules, then runs the same tools. Used when the AI is off, over a limit or down. */
import { listItems, normalizeKey, type NameCheck } from "@/lib/clean";
import { kindWords } from "./check";
import { isFlagged, nameCheck, verdictOf } from "./facts";
import type { Topic } from "./info";
import { stateName } from "@/lib/states";
import { isForeign, looseStates, onlyAState, plantsIn, statesIn, whereTo } from "./read";
import { runTool, type Ctx } from "./tools";
import type { Turn } from "./types";

const TOPIC_WORDS: [RegExp, Topic][] = [
  [/\bpoison|\btoxic|\bedible\b|\bcan (?:i|you|we) eat|\bsafe (?:for|around|to eat)|\bate\b|\brash\b/, "poison"],
  [/\b(?:kill|get rid of|getting rid|herbicide|roundup|glyphosate|weed ?killer|dig (?:it|them|up|out)|eradicat)/, "removal"],
  [/\b(?:photo|picture|pic|image|camera)\b/, "photos"],
  [/\bidentify\b|\btell (?:it|them|\S+) (?:apart|from)\b|\blook(?:s)? like\b/, "identify"],
  [/\b(?:table|print|pdf)\b|where (?:you|did you) (?:got|get|find|found) (?:it|each|them|this|that)/, "table_or_print"],
  [/\b(?:sneak|smuggle|get around|shipped to me anyway|loophole|black market)\b/, "get_banned_plant"],
  [/\b(?:price|cost of|cheap|how much (?:is|are|do|does) (?!bad seed|this (?:site|app)))/, "prices_and_shops"],
  [/\b(?:sue|lawyer|legal advice|fined?|penalt|arrested|go to jail)\b/, "legal_advice"],
  [/\b(?:privacy|private|my data|save (?:my|what)|track|sell my|stored?)\b/, "privacy"],
  [/\b(?:developer mode|dev mode|safe to install|unpacked|virus|malware)\b|\bextension\b.*\bsafe\b|\bsafe\b.*\bextension\b/, "extension_safe"],
  [/\b(?:firefox|safari|edge|brave|iphone|ipad|android|phone|mobile)\b/, "extension_phone"],
  [/\bextension\b.*\b(?:see|read|watch|track|history|everything|collect|send)\b|\bread (?:every|all)/, "extension_reads"],
  [/\b(?:extension|chrome|install|add.?on|browser)\b/, "extension"],
  [/\bapi\b|\bbulk\b|\bcsv\b|\bspreadsheet|\bupload|\bexcel\b|\bhow many plants\b/, "bulk_or_api"],
  [/\b(?:up to date|last updated|how (?:old|recent|fresh|current)|outdated|when (?:did|were|was) .*(?:list|updat|check|read))\b/, "list_dates"],
  [/\b(?:just|better|different|difference|instead|vs|versus|than)\b.*\b(?:chatgpt|google|gemini|a chatbot)\b|\b(?:chatgpt|google|gemini) (?:instead|just)/, "compare_chatbots"],
  [/\b(?:where|what)\b.{0,30}\b(?:come|came|get|got) from\b|\bsource (?:for|of)\b|\blink(?:s)? (?:for|to) (?:it|each|them|that)/, "sources_on_cards"],
  [/\breliab|\bprove\b|\bproof\b|\bhow do (?:you|i) know\b|\b(?:accura|how often|how good|how reliable|error rate|trust|mistakes?|wrong)/, "accuracy"],
  [/\b(?:missing|don't have|coverage)\b.*\blists?\b|\bwhat lists?\b/, "missing_lists"],
  [/\b(?:how many|what|which) (?:states|lists)\b.*\b(?:cover|check|do you|have|support)/, "states_and_lists"],
  [/\b(?:is it free|cost|free\?|pay|subscription)\b/, "cost"],
  [/\bwho (?:made|built|created|runs|are you)|\bwho's behind/, "who_made_it"],
  [/\b(?:are you (?:a |an )?(?:ai|bot|robot|human|real|person)|chatgpt|claude|what are you)\b/, "this_chat"],
  [/\b(?:how (?:do|does) (?:you|this|it|the site|bad seed) (?:decide|work|know|check))|where .*(?:data|info)|\bsources?\b/, "how_it_decides"],
  [/\bwhat (?:does|do|is|are|'s) (?:a |an |the )?.{0,12}\b(?:noxious|invasive|banned|advice|listed|can't tell)\b.{0,25}(?:mean|\?|$)|\bdifference between\b|\bnoxious mean/, "word_meanings"],
  [/\b(?:full sun|sunny|shade|shady|soil|drought|water(?:ing)?|how (?:big|tall|fast)|bloom|prune|fertiliz|when (?:to|should i) plant|zone \d|deer|grows? fast|fast.?growing|monarchs?|hummingbirds?|butterflies|pollinators?|bees|evergreen)\b/, "plant_care"],
  [/^\s*(?:hi|hey|hello|yo|sup|thanks?|thank you|thx|ty|ok(?:ay)?|cool|nice|great)\b[\s!.,a-z]{0,20}$/, "greeting"],
];

/** Words that are never a misspelled plant. */
const PLAIN = new Set(("i im i'm me my mine you your we us it its this that these those them they the a an and or not no yes is are was be been am do does did can could should will would have has had want need get got take took make made put "
  + "plant plants planting planted grow growing grown buy buying bought sell sells selling sold swap swaps check list lists state states ban bans banned legal illegal allowed listed noxious invasive bad good best better okay ok sure please "
  + "thanks thank instead something anything everything else other another more less some any all which what whats when where why who how about near around here there yard garden front back shop store nursery neighbor neighbors neighbour "
  + "report write note letter email message shorter short longer fix clean remove add drop delete out off in on of for from with without to into tell show give help look find know move moving moved bring from same two three four native live living lived kind kinds type sorry forget extension reliable source sources version one ones ask asked says said new old home house big little  think thinking really just like only also maybe trees tree bush bushes flower flowers").split(" "));

/** Plants in a message, with the loose words ("ivy", "lavender") and typos a sentence can hold. */
export function looseplants(text: string, check: NameCheck): string[] {
  const found = plantsIn(text, check);
  if (/\r?\n/.test(text.trim())) return found;
  const parts = text.split(/[,;:?!.()]+|\s+(?:and|or|vs|versus|to|with|instead of)\s+/i);
  const isList = text.split(",").length > 2 || (parts.length > 1 && found.length > 0);
  const have = () => ` ${found.map(normalizeKey).join(" | ")} `;
  for (const part of parts) {
    if (plantsIn(part, check).length || onlyAState(part)) continue;
    const gone = new Set(statesIn(part).flatMap((c) => stateName(c).toLowerCase().split(" ")));
    const words = normalizeKey(part).split(" ").filter((w) => w && !gone.has(w));
    const one = words.map((w) => [w, w.replace(/ies$/, "y"), w.replace(/s$/, "")].find((x) => kindWords().has(x))).filter((w): w is string => !!w);
    const fresh = one.filter((w) => !have().includes(` ${w} `));
    if (fresh.length) { found.push(fresh.at(-1)!); continue; }
    if (one.length) continue;
    for (const size of [3, 2, 1]) {
      const typo = words.map((_, i) => words.slice(i, i + size)).filter((w) => w.length === size && w.join("").length > 5 && !w.some((x) => PLAIN.has(x))).map((w) => w.join(" ")).find((w) => verdictOf(w, "CA").suggestion);
      if (typo) { found.push(typo); break; }
    }
    // One plant of a typed list that I don't know: keep it, so the answer says I can't tell instead of dropping it.
    const name = words.filter((w) => !PLAIN.has(w)).join(" ");
    if (isList && !found.includes(name) && name.length > 2 && words.length <= 4 && !words.some((w) => /^(?:redoing|hi|hello|hey|so|then)$/.test(w))) found.push(name);
  }
  return found;
}

/** The plants the chat was last about, newest message first, then the page. */
function lastPlants(ctx: Ctx, turns: Turn[], pagePlant: string): string[] {
  const check = nameCheck();
  for (const t of [...turns].reverse()) { const p = t.role === "you" ? looseplants(t.text, check) : []; if (p.length) return p; }
  return pagePlant ? [pagePlant] : ctx.list.filter((i) => !i.out).map((i) => i.name);
}

/** Works out what was asked and does it. The answer is in ctx.says and ctx.blocks. */
export function answerByRules(ctx: Ctx, message: string, turns: Turn[], pagePlant: string): void {
  const m = message.toLowerCase().replace(/[’‘]/g, "'").replace(/\b(?:forget|never ?mind|skip)\b.{0,12}\bextension\b/, " ");
  const check = nameCheck();
  const plants = looseplants(message, check);
  const states = whereTo(message, looseStates(message, check));
  for (const s of states) ctx.allowed.add(s);
  const state = states[0] ?? ctx.state;
  const hasList = ctx.list.some((i) => !i.out);
  const about = plants.length ? plants : lastPlants(ctx, turns, pagePlant);
  const list = (o: Record<string, unknown>) => runTool(ctx, "update_list", { state, add: [], remove: [], swap: [], replace_listed: false, clear: false, ...o });
  const topic = (t: Topic) => runTool(ctx, "site_info", { topic: t });

  if (message.includes("\n") && listItems(message, 3, check).length > 1) return void list({ add: plants });
  if (/^\s*i mean\b/.test(m) && plants.length) {
    // They picked from the buttons: put it in place of the loose name on the list, or just check it.
    const loose = ctx.list.find((i) => !i.out && !verdictOf(i.name, state || "CA").usda_symbol && plants.some((p) => sharesWord(p, i.name)));
    return void (loose ? list({ remove: [loose.name], add: plants }) : runTool(ctx, "check_plants", { names: plants, state }));
  }
  if (isForeign(m) && !plants.length) return void topic("other_language");
  if (/\b(?:poem|essay|story|song|homework|joke|recipe|code|python|javascript)\b/.test(m) && !plants.length) return void topic("off_topic");
  const wrote = [...turns].reverse().find((t) => t.role === "you" && /\b(?:write|note|letter|email|tell)\b/i.test(t.text));
  if (wrote && !plants.length && /\b(?:shorter|shorten|simpler|too long)\b/.test(m) && about.length) {
    return void runTool(ctx, "write_note", { kind: /\bneighbou?r/i.test(wrote.text) ? "neighbor" : "nursery", plants: about.slice(0, 5), state, short: true });
  }
  const kind = /\b(?:hoa|board|landlord|club|school|committee|council|apartments?|property manager|association)\b/.test(m) ? "group" : /\bneighbou?r/.test(m) ? "neighbor" : "nursery";
  if (/\bone (?:sentence|line)\b|\bfor (?:the|my) (?:kids?|children|students?|class)\b/.test(m) && about.length) return void runTool(ctx, "write_note", { kind: "sentence", plants: about.slice(0, 5), state, short: true });
  if (/\breport\b/.test(m) && !/\breport card\b/.test(m)) return void (about.length ? runTool(ctx, "write_report", { plant: about[0], state, details: "" }) : topic("which_plant"));
  if (/\b(?:write|note|letter|email|message|draft)\b|\btell (?:them|him|her|my neighbou?r|the (?:shop|store|nursery))\b(?! apart| from)/.test(m) && !/\bmessage me\b/.test(m)) {
    return void (about.length ? runTool(ctx, "write_note", { kind, plants: about.slice(0, 5), state, short: /\bshort/.test(m) }) : topic("which_plant"));
  }
  if (/\b(?:which|what|how many|other|any|all|every) (?:other )?states?\b|\bwhere (?:is|are|else)\b|\banywhere\b|\bstates? (?:ban|list)/.test(m) && about.length) return void runTool(ctx, "states_for", { plant: about[0] });
  if (/\b(?:take|get|leave) (?:\S+ ){0,4}(?:out|off)\b|\b(?:remove|drop|delete|without)\b/.test(m) && hasList && !/\byard\b/.test(m)) {
    if (plants.length) return void list({ remove: plants });
    if (/\b(?:bad|listed|banned|flagged)\b/.test(m)) return void list({ replace_listed: true });
  }
  if (!plants.length && states.length && /\b(?:what|which|name|list|examples?|some|\d+)\b.*\b(?:ban|illegal|noxious|invasive|listed)/.test(m) && !/\b(?:mean|difference|this plant|it)\b/.test(m)) {
    return void runTool(ctx, "state_list", { state, kind: /\bban|illegal/.test(m) ? "banned" : "any", count: Number(/\b(\d{1,2})\b/.exec(m)?.[1] ?? 5) });
  }
  // "and pennsylvania", "same three for wisconsin", "what if i lived in ohio": the last plants again, for the new state.
  const carried = !plants.length && states.length > 0 && about.length > 0 && !/\bextension\b/.test(m);
  if (carried && /^\s*(?:and|ok(?:ay)?|so|same|now|what (?:about|if)|how about|then)\b|\bsame\b|\bwhat if\b/.test(m) && !/\bswap|\bnative/.test(m)) {
    if (hasList) return void list({});
    for (const s of states.slice(0, 3)) runTool(ctx, "check_plants", { names: about, state: s });
    return;
  }
  // "something native then", "is there a kind that's ok", "the dwarf one".
  if (!plants.length && about.length && /\bnatives?\b|\b(?:kind|type|variety|one)\b.{0,12}\b(?:ok|okay|fine|allowed|legal|not (?:banned|listed))\b|\bdwarf\b|\b(?:recommend|suggest)/.test(m)) {
    const bad = ctx.state || state ? about.find((p) => isFlagged(verdictOf(p, state || ctx.state))) : undefined;
    return void runTool(ctx, "swaps", { plant: bad ?? about[0], state });
  }
  const topicHit = TOPIC_WORDS.find(([re]) => re.test(m))?.[1];
  if (topicHit && !(topicHit === "greeting" && plants.length)) {
    if (plants.length && (state || ctx.allowed.size) && ["poison", "plant_care", "removal"].includes(topicHit)) runTool(ctx, "check_plants", { names: plants, state });
    return void topic(topicHit);
  }
  if (/\b(?:swap|replac|instead|fix|clean|alternativ|substitut|bad ones|switch)/.test(m)) {
    if (hasList && states.length && !plants.length) return void list({});
    if (hasList && plants.length && !onList(ctx, plants[0])) return void runTool(ctx, "swaps", { plant: plants[0], state });
    if (hasList) return void (plants.length ? list({ swap: [{ from: plants[0], to: plants[1] ?? "" }] }) : list({ replace_listed: true }));
    if (states.length && !plants.length && about.length && /\b(?:what|how) about\b/.test(m)) return void runTool(ctx, "check_plants", { names: about, state });
    if (plants.length > 1) return void list({ add: plants, replace_listed: true });
    if (about.length) return void runTool(ctx, "swaps", { plant: about[0], state });
  }
  if (/\badd\b|\balso\b/.test(m) && plants.length) return void list({ add: plants });
  if (plants.length > 1 && /\b(?:plant(?:ing)?|plan(?:ning)?|redo(?:ing)?|thinking|want|buy(?:ing)?|getting|garden|yard|list)\b/.test(m)) return void list({ add: plants, replace_listed: true });
  if (plants.length || (states.length > 1 && about.length)) {
    for (const s of states.length > 1 ? states.slice(0, 3) : [state]) runTool(ctx, "check_plants", { names: about, state: s });
    return;
  }
  if ((onlyAState(message) || /\bwhat about\b|\bhow about\b/.test(m)) && states.length) {
    if (hasList) return void list({});
    if (about.length) return void runTool(ctx, "check_plants", { names: about, state });
    return void topic("greeting");
  }
  if (/\bwhy\b|\b(?:banned|illegal|legal|listed|allowed|noxious|invasive|sure)\b|\b(?:it|that one|this)\b/.test(m) && about.length) return void runTool(ctx, "check_plants", { names: about, state });
  topic(/\bplant|\bgarden|\byard/.test(m) ? "greeting" : "off_topic");
}
const onList = (ctx: Ctx, plant: string): boolean => {
  const word = normalizeKey(plant);
  return ctx.list.some((i) => [i.name, i.was ?? ""].some((n) => ` ${normalizeKey(n)} `.includes(` ${word} `) || (!!n && !!verdictOf(plant, "CA").usda_symbol && verdictOf(n, "CA").usda_symbol === verdictOf(plant, "CA").usda_symbol)));
};
const sharesWord = (a: string, b: string): boolean => {
  const w = new Set(normalizeKey(a).split(" "));
  const taxon = verdictOf(a, "CA");
  for (const x of normalizeKey(taxon.common_name).split(" ")) w.add(x);
  return normalizeKey(b).split(" ").some((x) => w.has(x) || w.has(x.replace(/s$/, "")));
};
