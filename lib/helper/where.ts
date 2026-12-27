/** Which place a message is about, when it isn't where they live: a trip, a relative's yard, or a plant that came from another state. */
import { stateName } from "@/lib/states";
import { elsewhere } from "./everyday";
import { nameCheck } from "./facts";
import { othersPlants } from "./plan";
import { statesIn } from "./read";
import type { Turn } from "./types";

const straight = (s: string) => s.replace(/[\u2018\u2019]/g, "'");
const HERE = /\b(?:here|back home|at home|my (?:own )?(?:yard|garden|place|house|state|lawn|patio|porch)|our (?:own )?(?:yard|garden|place|house|state|lawn|patio|porch))\b/i;
/** The plant or the person came from there, and the question is about where they are now. */
const CAME_FROM = [
  /\bused to (?:live|garden|be|work)\b|\b(?:grew up|was born|were born|lived)\b[^.!?]*\b(?:here|now|my (?:yard|garden|place|state))\b/i,
  /\b(?:gave|give|giving|sent|send|sending|sends|brought|bring|bringing|brings|mailed|mailing|shipped|shipping|handed) (?:me|us)\b|\b(?:bringing|sending|mailing|shipping)\b|\ba (?:gift|present) from\b|\bfor (?:me|us) from\b/i,
];
const GOT_THERE = /\b(?:i|we)(?:'ve| have)? (?:just |also )?(?:bought|got|found|ordered|picked up|grabbed|dug up|dug|took|saw|brought|collected|purchased)\b/i;
const NO_MOVE = /\b(?:i|we)(?:'m| am|'re| are)? (?:now |just )?(?:live|living|moved to|moving to)\b/i;

/** "My aunt in Texas gave me ivy, can I plant it" is about my own yard, so Texas comes out of the message. */
export function ownYard(message: string): string {
  const m = straight(message);
  if (statesIn(m).length !== 1 || NO_MOVE.test(m)) return message;
  const mine = HERE.test(m);
  if (!(CAME_FROM.some((re) => re.test(m)) || (GOT_THERE.test(m) && (mine || /\b(?:can|could|should|may) (?:i|we) (?:plant|grow|keep|bring|put|have)\b/i.test(m))) || (mine && /\bfrom\b/i.test(m) && !/\bhere in\b/i.test(m)) || /\b(?:back|at) home\b/i.test(m))) return message;
  return m.replace(/ ?\b(?:back |over |down |up |out )?(?:in|from|at|visiting) ([a-z.]+)( [a-z.]+)?/gi, (all: string, one: string, two = "") =>
    /\bvisiting\b/i.test(all) && !mine ? all : statesIn(`in ${one}`).length ? two : statesIn(`in ${one}${two}`).length ? "" : all).trim();
}

const PEOPLE = /\b(?:mom|mum|mother|dad|father|parents|aunt(?:ie)?|uncle|sister|brother|son|daughter|cousin|friend|buddy|grand\w+|neighbou?r|boss|coworker|roommate|in-?laws?|wife|husband|partner|teacher|nephew|niece|family)s?\b/i;
const THERE = /\b(?:there|that state)\b(?! (?:is|are|was|were|any|a|an)\b)/i;
const SHE = /\b(?:she|he|her|him|his|hers)\b|\b(?:can|could|would|will|do|should|may|if) they (?:plant|grow|buy|keep|have|put|get|be ok)\b|\btheir (?:yard|garden|place|house|state)\b|\bfor them\b/i;
/** "My mom lives in Oregon", then "can she plant it": the state it's still about, or "". */
export function stillThere(message: string, past: Turn[], home: string): string {
  const m = straight(message);
  if (!home || message.includes("\n") || statesIn(m).length || HERE.test(m) || !(THERE.test(m) || SHE.test(m))) return "";
  const you = past.filter((t) => t.role === "you").slice(-4).reverse().map((t) => straight(t.text));
  const said = you.find((t) => statesIn(t, nameCheck()).length > 0);
  if (!said) return "";
  const [to, more] = statesIn(said, nameCheck());
  if (more || to === home || !(elsewhere(said) || othersPlants(said))) return "";
  return THERE.test(m) || PEOPLE.test(said) ? stateName(to) : "";
}
