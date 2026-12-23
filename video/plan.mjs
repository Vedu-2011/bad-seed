/**
 * Bad Seed video: turns the voice lengths into one timeline (seconds) that record.mjs, the cards and compose.py all share.
 *   node video/plan.mjs      → writes ~/Hackathons/_data/cracklehacks/video/plan.json and prints the shot times
 * Each scene = pre pad + its lines (GAP between lines) + post pad. Line start times are relative to the scene start.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export const DATA = join(homedir(), "Hackathons/_data/cracklehacks/video");
const narr = JSON.parse(readFileSync(new URL("./narration.json", import.meta.url), "utf8"));
const dur = JSON.parse(readFileSync(join(DATA, "voice/durations.json"), "utf8"));

const GAP = 0.3;
// screen time before the first line and after the last line of each scene
const PADS = {
  "s1-number": [0.6, 0.5], "s2-flag": [0.8, 0.6], "s3-state": [0.4, 1.0], "s4-advice": [0.8, 0.8],
  "s5-fix": [0.6, 1.0], "s6-report": [0.4, 1.0], "s7-canttell": [0.8, 1.0], "s8-proof": [0.5, 1.2],
  "s9-audit": [0.6, 0.8], "s10-proof2": [0.5, 0.8], "s11-end": [0.4, 2.6],
};

let t = 0;
const scenes = narr.scenes.map((s) => {
  const [pre, post] = PADS[s.id];
  let at = pre;
  const lines = s.lines.map((l, i) => {
    const d = dur[`${s.id}-${i}`];
    if (d == null) throw new Error(`no voice for ${s.id}-${i}; run voice.py`);
    const line = { key: `${s.id}-${i}`, start: +at.toFixed(3), dur: d, cap: l.cap };
    at += d + GAP;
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
