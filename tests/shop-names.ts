import fs from "node:fs";
import type { ShopNames } from "../lib/shopnames";

/** The everyday names the app reads shop titles with, so every test on the live data runs the reader people get. */
export const shop: ShopNames = JSON.parse(fs.readFileSync("public-data/live/shop_names.json", "utf8"));
