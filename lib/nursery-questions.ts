/**
 * Shown under a "Not on your state's lists" answer, on the site and on the extension card: not listed doesn't mean safe, and seven
 * questions to ask before buying. Justin M. Valliere suggested the questions for plants sold in nurseries (email, Dec 26 2026; he said
 * yes to quotes on Dec 27 2026). They are a close paraphrase in the same order (docs/experts/EXPERTS.md). The app doesn't answer them.
 */
export const VALLIERE = {
  who: "Justin M. Valliere, PhD",
  title: "Assistant Professor of Cooperative Extension, Invasive Weed & Restoration Ecology, University of California, Davis",
} as const;

export const NOT_LISTED_TITLE = "Not listed doesn't mean safe";
export const NOT_LISTED_NOTE = "Lists miss some plants that spread. I can't answer these questions for you, but they're worth asking the nursery.";
export const QUESTIONS_LABEL = "7 questions to ask before you buy";
/** Credit only. He checked a few species in the app on Dec 28 2026, not each answer, so it also says what this is not. */
export const questionsCredit = (state: string) =>
  `${VALLIERE.who}, ${VALLIERE.title}, suggested these questions to me for plants sold in nurseries.${state === "CA" ? "" : " He asked the seed question about California."} He tried Bad Seed on Dec 28, 2026 and checked a few species, but this answer is the app's, not his.`;

/** He asked about California's growing conditions. Everywhere else the question is about the reader's own state. */
export const nurseryQuestions = (state: string): readonly string[] => [
  "How widely available is it, and how commonly is it planted?",
  "Is it planted near natural areas where it could escape?",
  "Can it survive and reproduce without irrigation or other care?",
  `Does it produce viable seeds under ${state === "CA" ? "California's" : "your state's"} growing conditions?`,
  "Does it produce fruits that birds or other animals might eat, spreading its seeds?",
  "Can it establish from discarded garden waste?",
  "Are there already observations of it growing outside of cultivation?",
];
