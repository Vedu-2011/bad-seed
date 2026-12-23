import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { DEMO_PLANTS } from "../lib/demo-shop";

describe("demo shop pictures and extension icons", () => {
  it("every plant has a picture that exists and a credit that says where it came from", () => {
    for (const p of DEMO_PLANTS) {
      expect(fs.existsSync(`public${p.img}`), p.img).toBe(true);
      expect(p.credit).toMatch(/public domain|drawn for this site/);
    }
  });
  it("the toolbar icons named in the manifest exist", () => {
    const m = JSON.parse(fs.readFileSync("extension/manifest.json", "utf8"));
    expect(Object.keys(m.icons)).toEqual(["16", "48", "128"]);
    for (const f of [...Object.values(m.icons), ...Object.values(m.action.default_icon)]) expect(fs.existsSync(`extension/${f}`)).toBe(true);
  });
});
