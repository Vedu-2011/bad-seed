/**
 * What the AI may say in its own words when a sentence holds no claim I can prove: an offer, a question, a pointer to the card, a next step, or
 * "I don't know". Anything else ("Nobody checks for ivy.", "The list is old.") is dropped, even when each word in it is harmless.
 * Lines come in with every plant written as §0§.
 */
const P = "§\\d+§(?:'s)?";
const PLANTS = `(?:the |your |either |both )?${P}(?:(?:,? and |,? or |, |/)(?:the |your )?${P})*`;
const LEAD = new RegExp(`^(?:(?:(?:for|in place of|instead of|to replace) (?:(?:the|your|those|these|that|this|a|an) )?(?:${PLANTS}|(?:listed |other |last |first )?(?:ones?|two|three|four|plants?|rest))|(?:if|once|when|since) (?:your \\w+|you|it|that|they|there)(?:'re|'d|'ll|'s)?\\b[^.,]{0,70}(?:,[^.,]{0,40}){0,2}|(?:for|in) (?:now|that|this|it|STATE)|instead|after that|meanwhile|otherwise|understood),|(?:then|also|and|so|or|please|next|first),?) `, "i");

const CARD = "(?:cards?|buttons?|draft|note|report|letter|links?|list card|source links?|menu)";
const SHAPES: RegExp[] = [
  // What I can and can't do, and what I just did (the "did it really happen" check runs before this).
  /^i(?:'d| would)? (?:can|could|can't|cannot|couldn't|don't|do not|didn't|haven't|won't|wouldn't)\b/,
  /^i(?:'ll| will) (?:check|answer|look|add|swap|put|take|write|draft|keep|make|find|tell|need|show|redo|recheck|leave)\b/,
  /^i(?:'d| would) (?:pick|try|swap|start|leave|look|check|need|skip|suggest|go with|like|love|choose)\b/,
  /^i(?:'ve| have)? (?:just |also |already )?(?:checked|rechecked|swapped|put|added|took|taken|removed|kept|left|switched|replaced|changed|wrote|written|drafted|made|found|read|started|filled|dropped|cleaned|updated)\b(?! (?:with|at your|your yard|your garden))/,
  /^i (?:only|just) (?:check|know|have|read|cover|answer|help)\b/, /^i(?:'m| am) (?:not sure|ai|a chat|an ai|here to|happy to|sorry|built|made)\b/, /^i need\b/,
  /^(?:sorry|thanks|thank you|happy to|glad to|hi|hello|hey|welcome|got it|no problem)\b[^§]*$/,
  // Next steps.
  /^(?:please )?(?:pick|choose|tap|click|press|copy|edit|open|see|read|look at|use|type|try|check|add|fill in|follow)\b(?! (?:it|them|that|this|these|those|§\d+§)(?: (?:in|at|for|as|on) (?:your|the) (?:yard|garden|pot|plan)|[.!]?$))(?!.*\b(?:address|number|password|email|name and|card number)\b(?! (?:from|on) the))/,
  /^(?:please )?check (?:it|them|that|each|the|its|their|your|with)\b/, /^(?:please )?(?:tell|ask|give|send|show) me\b(?!.*\b(?:address|number|password|email|phone)\b)/, /^(?:please )?paste (?:your |the |a |in )?(?:plant |shopping )?(?:list|names?|plants?)\b/,
  /^(?:please )?(?:ask|call|contact|check with|talk to|visit) (?:your|the|a|an|STATE'?s?)\b[^,;]{0,60}\b(?:office|extension|agency|department|botanist|link|page)\b/i,
  /^(?:please )?(?:don't|do not) (?:buy|plant|sell|grow|order|get|add)\b/, /^(?:please )?(?:leave|skip|avoid) (?:(?:the|your|a|an|both|those|that) )?(?:§\d+§|it|them|that|one)(?:.*\b(?:behind|out|off|there)\b|[.!]?$)/,
  new RegExp(`^(?:please )?(?:try|pick|use|consider|look at|go with|swap in|plant) (?:a |an |the |native )*${PLANTS}`, "i"),
  // Pointers at what is on the screen, and my own limits.
  new RegExp(`^(?:the|your|my|each|every|both|this|that|its|their)? ?(?:[a-z]+ )?${CARD}(?: (?:below|above|here|on the card|for (?:it|them|each|§\\d+§)))? (?:has|have|show|shows|list|lists|say|says|explain|explains|give|gives|is|are|let|lets|open|opens|below|can|will|name|names|link|links|cover|covers|include|includes|tell|tells)\\b`, "i"),
  /^(?:here'?s?|here are|here is|below (?:is|are)|there (?:is|are) (?:a|the|some|more) (?:card|cards|button|buttons|link|links|source))\b/,
  /^(?:my|the|these|those|this|some|which) (?:data|lists?|rules|site|check|chat|names?)(?: i (?:check|have|read))?(?: for \w+)? (?:can't|cannot|don't|doesn't|does not|do not|may|might|could|change|isn't|aren't)\b/,
  /^(?:it|that|this|they|these|which)(?:'s| is| are)? (?:doesn't|does not|don't|can't|may|might|could)\b/, /^(?:that|this|it) (?:only )?means?\b/,
  /^(?:your|the|a|an)?(?: STATE'?s?)? ?(?:local|state|county|nearest|state's)\b[^,;]{0,40}\b(?:office|extension|agency|department)\b[^,;]* (?:can|could|may|might|will|would|is the|are the|has|have|knows?)\b/i,
  new RegExp(`^(?:the |a |some |both |either |two |three )?(?:other |good )?native (?:swaps?|options?|plants?|picks?|ones?)\\b`, "i"),
  new RegExp(`^${PLANTS} (?:can|could|would|will|may|might) (?:take|go|work|be|fill|replace|stand|mean|cover)\\b`, "i"), new RegExp(`^${PLANTS} (?:is|are|went|goes|go) (?:in|the|a|an|one|two|three|native|another)\\b(?: (?:native|other|good))*(?: (?:for|in|to|swaps?|options?|picks?|name|names|kind|kinds|place|same|listed))\\b`, "i"),
  /^(?:to|before|after) \w+/, /^not (?:sure|every|all|from what i)\b/, /^i (?:have no|still|also (?:can|don't|can't))\b/,
  /^(?:the|my|state|these) lists (?:are different|differ)\b/, /^you can (?:also |always |still )?(?:edit|copy|open|see|read|tell|ask|pick|choose|type|paste|check|send|change|start|click|tap|find|look)\b/,
  /^(?:it's|it is|they're|that's|the \w+ is) ready\b/, /^your (?:plant |new )?list (?:is|has|now)\b/, /^(?:the )?same answer\b/, /^"[^"]+" (?:isn't|is not|can|could|may|might|is a name)\b/,
  /^(?:a|the|each|that|any)(?: '?[\w ]+'?)? (?:variety|cultivar|kind|one) (?:gets|get) (?:the|that) same answer\b/,
  new RegExp(`^${PLANTS} (?:is|are) (?:checked as|(?:also |just )?(?:another|a|one|the) (?:other )?names? (?:for|of)|the same plant)\\b`, "i"), new RegExp(`^${PLANTS} (?:still )?needs? (?:a |the |its |their )?(?:full|latin|exact)\\b`, "i"),
  /^your (?:local )?extension office (?:does|can)\b/, /^no ai reads\b/, /^listed ones i know\b/, /^my pick is\b/, /^there (?:is|are) (?:two|three|several|more than one) (?:kinds?|plants?|names?)\b/, /^both states? (?:is|are) checked\b/, /^it matched\b/, /^you (?:may|might|could) (?:also )?(?:want|like|need|try|have a different)\b/,
  new RegExp(`^${PLANTS},? (?:each )?(?:has|have|covers?) (?:several|many|two|three|more than one)\\b`, "i"), new RegExp(`^${PLANTS} (?:didn't|doesn't|don't) match\\b`, "i"),
  new RegExp(`^${PLANTS} (?:is|are) ${PLANTS}[.!]?$`, "i"),
];
const ASKS = /^(?:want|which|what|would|could|can|do|did|does|is|are|should|shall|where|who|how|when|or|and|have|has|anything|any|need|ready|like|looking)\b[^?]*\?$/i;
/** Turns a true start into a false one, or claims something about people nobody checked. */
const NEVER = /\b(?:nobody|no one|no-one|everyone|everybody|anyone (?:checks|minds|cares)|most (?:people|yards|shops|states)|every (?:state|yard|shop)|all states|no states?)\b|\b(?:cover|apply|count|matter|include)s?\b[^.;]{0,20}\b(?:yards?|gardens?|homes?|people|pots?)\b|\b(?:links?|lists?|cards?|sources?|sites?|page) (?:is|are) (?:wrong|old|broken|bad|out|off|not right)\b/i;

export function knownShape(line: string): boolean {
  if (NEVER.test(line)) return false;
  let s = line.trim();
  for (let i = 0; i < 3 && LEAD.test(s); i++) s = s.replace(LEAD, "");
  return ASKS.test(s) || SHAPES.some((r) => r.test(s) || r.test(s.charAt(0).toLowerCase() + s.slice(1)));
}

/** In a sentence with a proved claim, these change what it says: "was on the list last year", "only wild ivy is on the list". */
const TWIST = /\b(?:last (?:year|month|week|time)|years? ago|used to|no longer|any ?more|off the|came off|taken off|removed|out of date|outdated|old list|in (?:a )?(?:pots?|containers?)|indoors?|inside|skip (?:the|that|this) (?:list|rule|check)|only (?:wild|big|small|for|when|if|in|outside|near|on(?![^.;]{0,60}\blists?\b))|for (?:shops|sellers|stores|farms|wild)|(?:was|were) (?:on|listed)|works?|(?:doesn't|don't|not|never) look for|sells?|yes|worth (?:keep|grow|plant|buy)\w*)\b/i;
export const twisted = (line: string): boolean => NEVER.test(line) || TWIST.test(line.replace(/\b(?:took|taken?|put|swapped|kept|left)\b[^,.;]*\b(?:off the list|out)\b/gi, ""));
