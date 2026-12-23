/**
 * Bad Seed video: turns the target line lengths in narration.json into one timeline (seconds) for record.mjs.
 *   node video/plan.mjs      → writes ~/Hackathons/_data/cracklehacks/video/plan.json and prints the shot times
 * Each scene = pre pad + its lines (gap between lines) + post pad. Line start times are relative to the scene start.
 * compose.py builds the same timeline itself (and stretches it to Vedhanth's real voice lengths when given --voice).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export const DATA = join(homedir(), "Hackathons/_data/cracklehacks/video");
const narr = JSON.parse(readFileSync(new URL("./narration.json", import.meta.url), "utf8"));
const { gap: GAP, pads: PADS } = narr.timing;

let t = 0;
const scenes = narr.scenes.map((s) => {
  const [pre, post] = PADS[s.id];
  let at = pre;
  const lines = s.lines.map((l) => {
    const line = { n: l.n, start: +at.toFixed(3), dur: l.sec, cap: l.cap };
    at += l.sec + GAP;
    return line;
  });
  const length = +(at - GAP + post).toFixed(3);
  const scene = { id: s.id, shot: s.shot, start: +t.toFixed(3), length, lines };
  t += length;
  return scene;
});

const plan = { total: +t.toFixed(3), gap: GAP, scenes };
writeFileSync(join(DATA, "plan.json"), JSON.stringify(plan, null, 1));
const mmss = (x) => `${Math.floor(x / 60)}:${(x % 60).toFixed(1).padStart(4, "0")}`;
for (const s of scenes) console.log(`${mmss(s.start)}  ${s.id.padEnd(12)} ${s.length.toFixed(2)}s  ${s.shot}`);
console.log(`total ${mmss(plan.total)} (${plan.total}s)`);
