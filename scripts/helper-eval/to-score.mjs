// Turns runs into plain text for a scorer who must not know which system wrote which reply.
// The "AI is off" note is left out, because it would give one of them away.
// node to-score.mjs <out folder> <seed> <parts> <name>=<run.json> ...
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const [out, seed, partsArg, ...runs] = process.argv.slice(2);
const parts = Number(partsArg);
const all = runs.map((r) => { const at = r.indexOf("="); return { name: r.slice(0, at), chats: JSON.parse(readFileSync(r.slice(at + 1), "utf8")) }; });
const rank = (s) => createHash("sha256").update(`${seed}|${s}`).digest("hex");
const card = (b) => {
  if (b.kind === "verdicts") return b.rows.map((r) => [`[plant card] ${r.plant} (${r.latin}), ${r.state}: ${r.chip.words}. ${r.reason}`, ...r.limits, r.quote ? `${r.quote.lead} "${r.quote.text}"` : "", r.source ? `Source: ${r.source.label}, ${r.source.date}, link` : "", r.picks?.length ? `Buttons: ${r.picks.map((p) => p.label).join(" | ")}` : ""].filter(Boolean).join(" ")).concat(b.note ? [`[note on the card] ${b.note}`] : []).join("\n");
  if (b.kind === "list") return `[list card, ${b.state}, with Copy and Open full check buttons] ${b.lines.map((l) => `${l.text}${l.was ? ` (in place of ${l.was})` : ""}: ${l.chip?.words ?? ""}`).join("; ")}${b.out.length ? `. Taken out: ${b.out.join(", ")}` : ""}${b.note ? `. ${b.note}` : ""}`;
  if (b.kind === "swaps") return `[native swaps card for ${b.plant}, ${b.state}] ${b.picks.map((p) => `${p.label} (${p.latin})`).join("; ")}${b.note ? `. ${b.note.title}: ${b.note.text} (${b.note.who})` : ""}`;
  if (b.kind === "states") return `[states card for ${b.plant}] ${b.groups.map((g) => `${g.chip.words}: ${g.states.join(", ")}`).join(" / ")}`;
  if (b.kind === "natives") return `[native plants card, ${b.state}: ${b.what}] ${b.picks.map((p) => `${p.label} (${p.latin})`).join("; ")}`;
  if (b.kind === "pickState") return "[a menu of states]";
  if (b.kind === "draft") return `[draft they can edit, "${b.label}"${b.office ? `, office: ${b.office.name}, link` : ""}] ${b.subject ? `Subject: ${b.subject}. ` : ""}${b.body}`;
  if (b.kind === "next") return `[buttons] ${b.picks.map((p) => p.label).join(" | ")}`;
  return `[links] ${b.links.map((l) => l.label).join(" | ")}`;
};
const ids = all[0].chats.map((c) => c.id);
const key = {}, text = Array.from({ length: parts }, () => []);
ids.forEach((id, n) => {
  const order = [...all].sort((a, b) => (rank(id + a.name) < rank(id + b.name) ? -1 : 1));
  key[id] = Object.fromEntries(order.map((r, i) => ["ABCDEF"[i], r.name]));
  const first = all[0].chats.find((c) => c.id === id);
  const said = [`################ CHAT ${id}  (page open: ${first.page}${first.start?.state ? `; state already picked: ${first.start.state}` : ""}${first.start?.list?.length ? `; plants already on their list: ${first.start.list.join(", ")}` : ""})`];
  order.forEach((r, i) => {
    said.push(`==== ${id}${all.length > 1 ? "ABCDEF"[i] : ""}`);
    r.chats.find((c) => c.id === id).steps.forEach((s, q) => said.push(`Q${q + 1} VISITOR: ${s.visitor}`, `Q${q + 1} CHAT: ${s.reply}`, ...s.cards.map(card)));
  });
  text[n % parts].push(said.join("\n"));
});
mkdirSync(out, { recursive: true });
text.forEach((t, i) => writeFileSync(`${out}/part-${i + 1}.txt`, t.join("\n\n")));
writeFileSync(`${out}-key.json`, JSON.stringify(key));
