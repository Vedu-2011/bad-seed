// Splits the chats in two at random, the same way every time for one seed: half to build with, half sealed until the code is frozen.
// node scripts/helper-eval/split.mjs <chats.json> <out folder> <seed>
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
const [file, out, seed] = process.argv.slice(2);
const chats = JSON.parse(fs.readFileSync(file, "utf8"));
const order = (c) => createHash("sha256").update(`${seed}|${c.id}`).digest("hex");
const mixed = [...chats].sort((a, b) => (order(a) < order(b) ? -1 : 1));
const half = Math.floor(chats.length / 2);
const byId = (a, b) => a.id - b.id;
for (const [name, set] of [["build", mixed.slice(0, half)], ["sealed", mixed.slice(half)]]) {
  const text = JSON.stringify(set.sort(byId), null, 1) + "\n";
  fs.writeFileSync(path.join(out, `${name}.json`), text);
  console.log(name, set.length, createHash("sha256").update(text).digest("hex"));
}
