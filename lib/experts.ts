/**
 * Expert advice shown on /method ("What experts told me, and what I changed").
 * Source of truth: docs/experts/EXPERTS.md and ~/Hackathons/_coord/experts/LEDGER.md.
 * Rules: name and quote someone ONLY with written permission; otherwise describe by role and paraphrase.
 * Never word any of this as an endorsement. tests/experts.test.ts checks quotes against EXPERTS.md.
 */
import { HUEBNER_QUOTE, HUEBNER_STUDY } from "./swap-notes";

export interface ExpertNote {
  id: string;
  /** Name + title only with quote permission; otherwise a role description. */
  who: string;
  role: string;
  /** When they told me (their email date). */
  date: string;
  /** Exact words, only with permission. */
  quote?: string;
  /** My paraphrase. */
  said?: string;
  changed: string;
  link?: { label: string; url: string };
}

export const EXPERTS: readonly ExpertNote[] = [
  {
    id: "huebner",
    who: "Dr. Cynthia Huebner",
    role: "Research Botanist, USDA Forest Service (Northern Research Station). I asked her where and when to plant a native swap after cutting down a tree of heaven. Email, Dec 21, 2026.",
    date: "2026-12-21",
    quote: HUEBNER_QUOTE,
    said: "She told me the tree's effect on the soil fades once it is gone, and how fast depends on rain, soil type and the microbes in the soil. She said more research is needed.",
    changed: "a tree of heaven result now has a note under its native swaps: take the dead wood off the spot, let chipped wood sit somewhere else before you use it as mulch, and know that the timing is still being studied. Her words are in the note, on the site and in the extension.",
    link: HUEBNER_STUDY,
  },
  {
    id: "ufifas",
    who: "A plant-invasion researcher at the University of Florida",
    role: "Works on UF/IFAS's Assessment of Non-native Plants. I didn't ask to quote this researcher, so this is my summary, by role only. Email, Dec 22, 2026.",
    date: "2026-12-22",
    said: "A named variety only counts as safer if it is less likely to spread than its plant, so it can't turn back into the plant or cross with it. It also has to be easy to tell apart: a variety that looks almost the same as its plant is a red flag. Most varieties UF has released are fully sterile and easy to tell apart.",
    changed: "a named variety, like burning bush ‘Fireball’, now gets the same answer as its plant. The only way out is an official assessment showing the variety is sterile and easy to tell apart, and that only counts in the state that made it. The Florida nandina varieties I checked don't pass, so they get their plant's answer, with a link to UF's page.",
    link: { label: "UF/IFAS's nandina variety assessments", url: "https://assessment.ifas.ufl.edu/assessments/?query=nandina" },
  },
  {
    id: "chan",
    who: "Dr. Samuel Chan",
    role: "Invasive species specialist, Oregon State University Sea Grant. Email, Dec 20, 2026.",
    date: "2026-12-20",
    said: "Dr. Chan told me lists “are only fully effective as part of a layered biosecurity defense.” A list can't catch bugs, snails or weed seeds riding along in a pot.",
    changed: "every clean result now says a list check is not a guarantee, and links the U.S. Fish and Wildlife Service's hitchhiker planning (HACCP) and California's invasive species list.",
  },
];
