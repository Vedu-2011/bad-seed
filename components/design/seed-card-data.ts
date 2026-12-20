/** Shared by the extension card (DOM builder) and the site preview (React). One place for kinds, shapes and words. */
import type { VerdictResult } from "../../lib/schema";

export type CardKind = "ok" | "law" | "advice" | "unsure" | "nostate";

/** Verdict ladder (lib/schema.ts VerdictResult) to card kind. */
export function kindFor(result: VerdictResult): CardKind {
  switch (result) {
    case "Illegal here": return "law";
    case "On invasive list here": return "advice";
    case "Not on any list here": return "ok";
    default: return "unsure";
  }
}

/** Icon shapes. Meaning never rides on color alone: each kind has its own outline. 24x24 viewBox. */
export const ICON_SHAPES: Record<CardKind, { fill: string[]; stroke: string[] }> = {
  ok: { fill: [], stroke: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z"] },
  law: { fill: ["M8.2 2h7.6L22 8.2v7.6L15.8 22H8.2L2 15.8V8.2z"], stroke: ["M12 7v6.5", "M12 16.6v.9"] },
  advice: { fill: ["M4 20C3.5 10 9 4 21 3.5c.5 11-5.5 16.5-17 16.5z"], stroke: ["M4 20l9-9", "M13 6.5v3.8"] },
  unsure: { fill: [], stroke: ["M12 2.5L21.5 12 12 21.5 2.5 12z", "M9.7 9.6a2.4 2.4 0 1 1 3.4 2.2c-.7.4-1.1.8-1.1 1.7", "M12 16.4v.6"] },
  nostate: { fill: [], stroke: ["M12 21s-6.5-5.5-6.5-10.5a6.5 6.5 0 0 1 13 0C18.5 15.5 12 21 12 21z", "M9 10.5h6"] },
};

/** Words that sit beside the icon when the caller does not pass its own. Real verdict words come from lib/copy.ts. */
export const KIND_FALLBACK_HEADLINE: Record<CardKind, string> = {
  ok: "Not on any list I check",
  law: "On a law list here",
  advice: "On an invasive list (advice, not a law)",
  unsure: "Can't tell",
  nostate: "Pick your state first",
};

export interface SeedCardProps {
  kind: CardKind;
  /** The plant name as read from the page. */
  plant?: string;
  headline?: string;
  reason?: string;
  /** One line per list that names the plant. */
  notes?: string[];
  sample?: boolean;
  onClose?: () => void;
}
