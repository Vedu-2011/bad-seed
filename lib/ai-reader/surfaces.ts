/** Where the AI title reader may be used. A place is switched on only after it passes the keep rule in scripts/benchmark/sealed-ai/README.md. */
export const AI_ON = { paste: false, extension: false } as const satisfies Record<string, boolean>;
export type Surface = keyof typeof AI_ON;

/** AI_READER_LOCAL=on shows the reader on my own computer for tests and attack rounds. A hosted copy never listens to it. */
const localTest = (): boolean => process.env.AI_READER_LOCAL === "on" && !process.env.VERCEL && !process.env.NETLIFY;
export const aiOn = (surface: Surface): boolean => AI_ON[surface] || localTest();
