"""Draws the audit sample: 5 random rows per list (all rows if a list has fewer), fixed seed 20261223.
Run from the repo root: python3 docs/source-audit/sample.py > docs/source-audit/sample.json   (reads the data, never writes it)"""
import json, random, sys
SEED = 20261223
b = json.load(open("public-data/live/bundle.json"))
name = {t["usda_symbol"]: t["accepted_name"] for t in b["taxa"]}
com = {t["usda_symbol"]: t["common_names"][:3] for t in b["taxa"]}
groups = {}
for e in b["entries"]:
    groups.setdefault((e["state"], e["list_name"]), []).append(e)
out = []
for n, (k, rows) in enumerate(sorted(groups.items()), 1):
    rows = sorted(rows, key=lambda e: (e["usda_symbol"], e["listed_as"], e["source_url"]))
    pick = random.Random(f"{SEED}|{k[0]}|{k[1]}").sample(rows, min(5, len(rows)))
    out.append({"n": n, "state": k[0], "list_name": k[1], "rows_in_data": len(rows), "as_of": sorted({r["as_of"] for r in rows}),
                "read_on": sorted({r["read_on"] for r in rows}), "legal_effect": sorted({r["legal_effect"] for r in rows}),
                "urls": sorted({r["source_url"] for r in rows}),
                "sample": [{**{x: r[x] for x in r if x not in ("state", "list_name", "as_of", "read_on")},
                            "usda_name": name.get(r["usda_symbol"]), "usda_common": com.get(r["usda_symbol"])} for r in pick]})
json.dump(out, sys.stdout, indent=1, ensure_ascii=False)
