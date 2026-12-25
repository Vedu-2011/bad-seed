/** Where the AI title reader may be used. A place is switched on only after it passes the keep rule in scripts/benchmark/sealed-ai/README.md. */
export const AI_ON = { paste: false, extension: false } as const satisfies Record<string, boolean>;
export type Surface = keyof typeof AI_ON;
export const aiOn = (surface: Surface): boolean => AI_ON[surface];
