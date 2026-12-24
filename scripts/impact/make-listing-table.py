#!/usr/bin/env python3
"""Writes the 74 confirmed listings as one row each, with shop letters only (no shop names, titles or links).

usage: python3 -B scripts/impact/make-listing-table.py <the audit's out folder> > docs/impact/audit-listings.csv

The audit's out folder is not in this repo because its files name the shops. This table is the part that can be public:
shop letter, species, what the page did, and how the open pages came out. It is checked against public/data/*.json.
"""
import collections as C, csv, json, sys
from pathlib import Path

out = Path(sys.argv[1])
repo = Path(__file__).resolve().parents[2]
rows = [json.loads(line) for line in open(out / "law_listed_checked.jsonl")]
pages = list(csv.DictReader(open(out / "page-read.csv")))
public = json.load(open(repo / "public/data/audit-public.json"))
by_shop = json.load(open(repo / "public/data/audit-by-shop.json"))

# Which letter is which seller: same rule as scripts/audit-by-shop.py (the listing totals are all different).
total = C.Counter(r["seller"] for r in rows)
letter = {s["law_listed_listings"]: s["shop"] for s in public["shops"]}
assert len(letter) == len(public["shops"])

# One outcome per open page. A page open in two states takes the worst one: ban in force, then can't tell, then the rest.
rank = {"sale_banned": 0, "can't tell": 1, "listed_but_sale_not_banned": 2, "exempt": 3}
name = {"sale_banned": "open_sale_ban_in_force", "can't tell": "open_cant_tell",
        "listed_but_sale_not_banned": "open_sale_not_banned", "exempt": "open_exempt_cultivar"}
worst = {}
for p in pages:
    k = (p["shop"], p["title"])
    if k not in worst or rank[p["outcome"]] < rank[worst[k]]:
        worst[k] = p["outcome"]

table = []
for r in rows:
    if r["page_name_check"] != "confirmed":
        continue
    shop = letter[total[r["seller"]]]
    status = r["page_ship_status"]
    if status == "blocked by seller":
        outcome = "blocked_in_every_listed_state"
    elif status == "can't tell":
        # The page gave no state list. New Jersey's sale ban is not in force, so a plant on a law list only there can't be a find.
        other = [s for s in r["law_listed_states"] if s != "NJ"]
        outcome = "no_state_list_could_be_open" if other else "no_state_list_only_new_jersey"
    else:
        outcome = name[worst[(shop, r["title"])]]
    table.append((shop, r["accepted_name"], outcome))
table.sort()

# Checks against the public files.
c = public["counts"]
n = C.Counter(o for _, _, o in table)
assert len(table) == c["page_confirms_species"] == 74
assert n["open_sale_ban_in_force"] == c["open_and_sale_ban_in_force"] == 6
assert n["open_cant_tell"] == c["open_but_cant_tell"] == 4
assert n["open_sale_not_banned"] == c["open_listed_but_sale_not_banned"] == 21
assert n["open_exempt_cultivar"] == c["open_exempt_cultivar"] == 1
assert n["blocked_in_every_listed_state"] == c["page_blocks_every_listed_state"] == 32
assert n["no_state_list_could_be_open"] + n["no_state_list_only_new_jersey"] == c["page_gives_no_state_list"] == 10
for s in by_shop["shops"]:
    assert sum(1 for t in table if t[0] == s["shop"]) == s["page_confirms_species"]
    assert sum(1 for t in table if t[0] == s["shop"] and t[2] == "open_sale_ban_in_force") == s["open_and_sale_ban_in_force"]

w = csv.writer(sys.stdout, lineterminator="\n")
w.writerow(["listing", "shop", "species", "outcome"])
for i, t in enumerate(table, 1):
    w.writerow([i, *t])
