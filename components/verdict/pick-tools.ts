"use client";
import type { PickTools } from "./pick-data";

export const LOADING = "Getting my plant names…";
export const CHECK_FAILED = "I couldn't check that name, so I still can't tell. Try its scientific name.";
export const LOAD_FAILED = "My plant names didn't load. Check your connection and try again.";

/** One download for every name box on the page. A failed one is forgotten, so the next try starts over. */
let tools: Promise<PickTools> | null = null;
export function loadTools(): Promise<PickTools> {
  tools ??= import("./pick-data").then((m) => m.fetchTools()).catch((e: unknown) => { tools = null; throw e; });
  return tools;
}
