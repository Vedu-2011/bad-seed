// After the score, readers of the code and the app found wrong answers from a printed scientific name, so I took that exception out. This compares the two on the same 200 titles:
// node scripts/benchmark/confirm-first/after.mjs. It is not a score. It shows one thing: the change can only turn an answer into a question.
// It stops if any answer is new, or if any plant named first or any question changed. Only counts are printed and saved (after.json).
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { REPO, git, sha256 } from "../live-reader-fix/names.mjs";
import { readJson } from "../live-reader-fix/pool.mjs";
import { HERE } from "./draw.mjs";
import { PRIVATE } from "./pool.mjs";

if (git(["status", "--porcelain", "--", "lib", "public-data"])) throw new Error("Commit the reader first");
const set = fs.readFileSync(path.join(PRIVATE, "set.json"));
if (sha256(set) !== readJson(path.join(HERE, "manifest.json")).private_files_sha256["set.json"]) throw new Error("The sealed titles changed");
const titles = JSON.parse(set).map((r) => r.title), before = readJson(path.join(PRIVATE, "answers.json"));
const now = execFileSync("node", [path.join(HERE, "readings.mjs")], { cwd: REPO, input: titles.join("\n") + "\n", encoding: "utf8", maxBuffer: 1024 ** 3 }).split("\n").filter(Boolean).map((l) => JSON.parse(l));
if (now.length !== titles.length || now.some((r, i) => r.input !== titles[i] || before[i].input !== titles[i])) throw new Error("The answers don't line up with the titles");

const first = (r) => r.direct[0] ?? r.cards[0]?.shown[0] ?? null;
// A title with a comma can make two cards. When an answer turned into a question, the question about that same plant is the card to look at.
const turned = (o, n) => (o.direct.length && !n.direct.length && n.cards.find((c) => c.kind === "ask" && c.shown[0] === o.direct[0])) || null;
const card = (o, n) => turned(o, n) ?? n.cards[0];
const scored = readJson(path.join(HERE, "result.json"));
const out = { scored_at_commit: scored.commit, reader_commit: git(["log", "-1", "--format=%h", "--", "lib"]).trim() };
for (const k of ["paste", "extension"]) {
  const pairs = now.map((r, i) => [before[i][k], r[k]]), count = (of) => pairs.filter(of).length;
  out[k] = {
    titles: titles.length,
    answered_at_once: { in_the_score: count(([o]) => o.direct.length), now: count(([, n]) => n.direct.length) },
    asked: { in_the_score: scored.scores[k].asked.titles, now: count(([o, n]) => !n.direct.length && card(o, n)?.kind === "ask") },
    cant_tell: { in_the_score: scored.scores[k].cant_tell.titles, now: count(([o, n]) => !n.direct.length && card(o, n)?.kind !== "ask") },
    answers_that_are_new: count(([o, n]) => n.direct.some((p) => !o.direct.includes(p))),
    first_plant_changed: count(([o, n]) => first(o) !== (n.direct[0] ?? card(o, n)?.shown[0] ?? null)),
    questions_changed: count(([o, n]) => !o.direct.length && JSON.stringify(o.cards) !== JSON.stringify(n.cards)),
  };
  if (out[k].answers_that_are_new || out[k].first_plant_changed || out[k].questions_changed) throw new Error(`${k}: more changed than answers turning into questions: ${JSON.stringify(out[k])}`);
}
fs.writeFileSync(path.join(HERE, "after.json"), JSON.stringify(out, null, 1) + "\n");
console.log(JSON.stringify(out, null, 1));
