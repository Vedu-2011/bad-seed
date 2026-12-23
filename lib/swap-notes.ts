/**
 * Planting notes shown with a plant's native swaps. Each comes from an expert who allowed quoting by name and title
 * (docs/experts/EXPERTS.md); the quote is her exact words, and the study link was opened before it was cited.
 */
export interface SwapNote {
  title: string;
  /** What to do, in plain words. */
  steps: string;
  quote: string;
  who: string;
  study: { label: string; url: string };
}

/** Dr. Cynthia Huebner's email, Dec 21 2026 (quote approved Dec 22 2026), and her study (opened Dec 22 2026). */
export const HUEBNER_QUOTE = "The wood from the tree(s) could be mulched and moved to a spot where the compounds can be allowed to leach out and then used as mulch for the planting area.";
export const HUEBNER_STUDY = {
  label: "Her study: soil under decomposing tree of heaven wood held back seedlings for at least 18 months (Invasive Plant Science and Management, 2025)",
  url: "https://doi.org/10.1017/inp.2025.10034",
} as const;

const TREE_OF_HEAVEN: SwapNote = {
  title: "After you cut down a tree of heaven",
  steps: "Take the dead wood off the spot before you plant. You can chip it, let it sit somewhere else for a while, then use it as mulch. The tree's effect on the soil fades once it is gone. How fast depends on rain, soil and soil microbes, and that is still being studied.",
  quote: HUEBNER_QUOTE,
  who: "Dr. Cynthia Huebner, Research Botanist, USDA Forest Service (Northern Research Station), in an email to me",
  study: HUEBNER_STUDY,
};

const SWAP_NOTES: Record<string, SwapNote> = { AIAL: TREE_OF_HEAVEN };

export const swapNoteFor = (symbol: string | null | undefined): SwapNote | null => (symbol ? SWAP_NOTES[symbol] ?? null : null);
