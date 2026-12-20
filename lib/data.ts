import fs from "node:fs";
import path from "node:path";
import { DataBundle } from "./schema";

/** CK_DATA=live reads public-data/live/bundle.json (real lists). Anything else reads the SAMPLE bundle. */
export function loadBundle(): DataBundle {
  const want = process.env.CK_DATA === "sample" ? "sample" : "live"; // live (real lists) when present
  const file = path.join(process.cwd(), "public-data", want, "bundle.json");
  const chosen = fs.existsSync(file) ? file : path.join(process.cwd(), "public-data", "sample", "bundle.json");
  return DataBundle.parse(JSON.parse(fs.readFileSync(chosen, "utf8")));
}

export const STATES: Record<string, string> = { CA: "California", OR: "Oregon", WA: "Washington" };
