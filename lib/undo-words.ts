/** The ways to say "undo". The chat's server and the page's own code both read them here, so they never disagree. */
const START = /^(?:(?:actually|ok(?:ay)?|wait|no|nah|hey|hi|oh|oops|whoops|sorry|never ?mind|nvm|hmm+|um+|uh|please|pls|can you|could you|can we|let'?s|i changed my mind|changed my mind|on second thought|you know what|and|but|now|just|so|yeah|yes|well|my bad|my mistake|that was a mistake)\b[\s,.!-]*)+/;
const END = /[\s,]+(?:please|pls|thanks|thank you|after all|then|now|for now|if you can|ok(?:ay)?|actually|i changed my mind|(?:on|onto|to|in|into) (?:my|the) list)$/;
/** The ask itself, without "actually", "please" and full stops around it. */
export function coreOf(m: string): string {
  let t = m.replace(/[\s.!]+$/, "").replace(START, "");
  while (END.test(t)) t = t.replace(END, "");
  return t.trim();
}

export const THAT = "(?:that|it|this|those|them|everything|all of (?:it|that)|what you (?:just )?did|(?:(?:all|both) )?(?:of )?(?:the |my |your |those )?(?:last |whole |previous )?(?:change|changes|swap|swaps|edit|edits|step|one|thing))";
const UNDO = [
  new RegExp(`^(?:undo|un-?do|revert|reverse|roll ?back|cancel|unswap|un-swap)(?: ${THAT})?$`),
  /^(?:go|(?:change|put|switch|swap|set|bring|take|turn|roll|get) (?:it|that|those|everything|(?:my|the) list|things|(?:them|those)(?: both| all)?|(?:both|all)(?: of (?:it|them|those))?)) back(?: (?:to )?(?:how|the way|what|like|where) .{2,40}| to .{0,20}\b(?:before|had|was|were|first|original|old|normal)\b.{0,20})?$/,
  // "Give me my list" only asks to see it. It has to say "back" or "the old one".
  /^(?:i |we )?(?:want|give me|need|get me|get|use) (?:my |the )?(?:(?:old|original|previous) (?:list|one|version)|(?:first|last) (?:list|version))(?: back)?$/,
  /^(?:i |we )?(?:want|give me|need|get me|get) (?:back (?:my|the) list|(?:my|the) list back)$/,
  /^(?:bring back|restore|put back|go back to) (?:my |the )?(?:(?:old|original|first|previous|last) )?(?:list|one|version)$/,
  /^(?:swap|switch|change|put|go) (?:it |them |that )?back$/,
  /^(?:i |we )(?:want|need|liked?) (?:it|that|them|those|everything|(?:the|my) list) (?:back|the way it was|how it was|like it was|like before)(?: (?:to|how|the way|like) .{2,30})?$/,
  /^(?:restore|bring back|put back) (?:it|that|them|everything|(?:my|the) list)$/,
  /^my list (?:is|has|got|went) (?:all )?(?:gone|empty|disappeared|vanished|deleted|lost|missing)[\s,.!]*(?:(?:and )?(?:i want|please|can you|could you|now)? ?(?:get|bring|put|give me|want) (?:it|that|my list) back)?$/,
  /^(?:that(?:'s| is| was)|it was) not what i (?:wanted|meant|asked for)$/,
];
/** True when the ask itself (see coreOf) is an undo. */
export const isUndo = (core: string): boolean => UNDO.some((re) => re.test(core));
/** "Oops" says it too, but only right after I changed something. */
export const isOops = (m: string): boolean => /^(?:(?:oh no|oh|no|oops|whoops|wait|sorry|uh oh|ah|hey|actually|dang|darn|shoot)\b[\s,.!]*)*(?:(?:oops|whoops|uh oh|(?:that|it|this) was (?:a|an|my) (?:mistake|accident)|my (?:mistake|bad)|(?:wrong|i (?:hit|pressed|clicked|tapped|typed) the wrong) (?:one|button|thing|plant)|i (?:did not|didn'?t) (?:mean|want) (?:to(?: do (?:that|it|this))?|that|it|this)(?: to happen)?|by accident)[\s,.!]*)+(?:sorry|please)?[\s.!]*$/.test(m);
/** The same, for a message as they typed it. */
export const asksUndo = (message: string): boolean => message.length <= 200 && !message.includes("\n") && isUndo(coreOf(message.toLowerCase().replace(/[\u2018\u2019`]/g, "'").replace(/\s+/g, " ").trim()));
