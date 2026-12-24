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

/**
 * Dr. Cynthia Huebner's email, Dec 21 2026 (quote approved Dec 22 2026), and her study (read again Dec 23 2026).
 * The label says only what the study measured: soil taken after 18 months under the wood, three native perennials in greenhouse pots, and
 * "lower germination and biomass production for two of the native species". Mulch made the effect smaller. Nothing was tested outdoors or past 18 months.
 */
export const HUEBNER_QUOTE = "The wood from the tree(s) could be mulched and moved to a spot where the compounds can be allowed to leach out and then used as mulch for the planting area.";
export const HUEBNER_STUDY = {
  label: "Her study: in greenhouse pots, soil from under tree of heaven wood that had rotted for 18 months lowered sprouting and growth for 2 of 3 native plants (Invasive Plant Science and Management, 2025)",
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
