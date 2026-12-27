/** Where the AI title reader may be used. A place is switched on only after it passes the keep rule in scripts/benchmark/sealed-ai/README.md. */
export const AI_ON = { paste: false, extension: false } as const satisfies Record<string, boolean>;
export type Surface = keyof typeof AI_ON;

type Env = Record<string, string | undefined>;
const hosted = (env: Env): boolean => Boolean(env.VERCEL || env.NETLIFY || env.NETLIFY_BLOBS_CONTEXT);
/** AI_READER_LOCAL=on shows the reader on my own computer for tests and attack rounds. A hosted copy never listens to it. */
export const localTest = (env: Env): boolean => env.AI_READER_LOCAL === "on" && !hosted(env);
export const aiOn = (surface: Surface): boolean => AI_ON[surface] || localTest(process.env);
