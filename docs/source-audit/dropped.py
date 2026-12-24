"""Rows that are in the raw import (lists.json) but have no row in the app's data (bundle.json), list by list.
Reads both, writes dropped.json. Run from the repo root: python3 -I docs/source-audit/dropped.py"""
import json, os, re, collections
L = json.load(open(os.path.expanduser("~/Hackathons/_data/cracklehacks/lists/out/lists.json")))
B = json.load(open("public-data/live/bundle.json"))["entries"]
norm = lambda s: re.sub(r"[^a-z0-9]", "", (s or "").lower())
have = collections.defaultdict(set)
for e in B: have[(e["state"], e["list_name"])].add(norm(e["listed_as"]))
out = collections.defaultdict(list); nolist = collections.Counter()
for r in L:
    k = (r["state"], r["list_name"])
    if k not in have: nolist[k] += 1; continue
    names = {norm(r.get("source_entry")), norm(r.get("scientific_name"))} - {""}
    if not names & have[k] and not any(n in h or h in n for n in names for h in have[k] if h and len(h) > 6 and len(n) > 6):
        out[k].append(r)
print("import rows", len(L), "app rows", len(B), "| no app row:", sum(map(len, out.values())), "in", len(out), "lists | list names not in app:", dict(nolist))
for k, v in sorted(out.items()): print(*k, len(v), "|", "; ".join((r.get("scientific_name") or r.get("source_entry") or "?")[:45] for r in v))
json.dump([{"state": k[0], "list_name": k[1], "legal_effect": r["legal_effect"], "scientific_name": r.get("scientific_name"), "source_entry": r.get("source_entry")} for k, v in sorted(out.items()) for r in v], open("docs/source-audit/dropped.json", "w"), indent=1, ensure_ascii=False)
