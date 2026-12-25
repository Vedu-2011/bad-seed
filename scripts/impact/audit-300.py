#!/usr/bin/env python3
"""Every number for the second, larger listing check, from its public table.

usage: python3 -B scripts/impact/audit-300.py > docs/impact/audit-300/result.json

Inputs: docs/impact/audit-300/listings.csv (one row per listing, "Seller NN" only) and docs/impact/shop-interval.json (first check).
Rules: docs/impact/audit-300/RULES.md. Python standard library only. Fixed seed, so every run prints the same numbers.
"""
import csv, json, random
from collections import Counter, defaultdict
from math import sqrt
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
TABLE = REPO / "docs/impact/audit-300/listings.csv"
FIRST = REPO / "docs/impact/shop-interval.json"
Z, DRAWS, SEED = 1.959964, 20000, 20261225
HIT, OUT = "hit", "left_out"
UNCLEAR = ("cannot_tell", "no_state_list")


def load():
    with open(TABLE, newline="") as f:
        return list(csv.DictReader(f))


def pct(x):
    return round(100 * x, 1)


def wilson(k, n):
    p, d = k / n, 1 + Z * Z / n
    mid, half = (p + Z * Z / (2 * n)) / d, Z * sqrt(p * (1 - p) / n + Z * Z / (4 * n * n)) / d
    return [pct(max(0, mid - half)), pct(min(1, mid + half))]


def share(k, n):
    return {"hits": k, "listings": n, "rate_pct": pct(k / n), "wilson_95": wilson(k, n)}


def groups(rows, key):
    g = defaultdict(lambda: (0, 0))
    for r in rows:
        k, n = g[r[key]]
        g[r[key]] = (k + (r["outcome"] == HIT), n + 1)
    return dict(sorted(g.items()))


def redraw(g, seed):
    """Redraw whole groups with replacement (listings from one shop, or of one plant, are alike)."""
    rng, items = random.Random(seed), list(g.values())
    picks = ([rng.choice(items) for _ in items] for _ in range(DRAWS))
    rates = sorted(sum(k for k, _ in p) / sum(n for _, n in p) for p in picks)
    return [pct(rates[int(DRAWS * 0.025)]), pct(rates[int(DRAWS * 0.975)])]


def agreement(rows):
    """First reader (before any fix) against the second. "The shop won't sell it" and "blocked everywhere" are one answer."""
    same = lambda o: "blocked" if o == "shop_wont_sell" else o
    pairs = [(same(r["first_outcome"]), same(r["second_reader"])) for r in rows if r["second_reader"]]
    n, agree = len(pairs), sum(a == b for a, b in pairs)
    left, right = Counter(a for a, _ in pairs), Counter(b for _, b in pairs)
    chance = sum(left[o] * right[o] for o in left) / (n * n)
    return {"read_twice": n, "same_outcome": agree, "same_outcome_pct": pct(agree / n),
            "kappa": round((agree / n - chance) / (1 - chance), 2) if chance < 1 else None,
            "same_on_hit_or_not": sum((a == HIT) == (b == HIT) for a, b in pairs),
            "first_reader_hits": left[HIT], "second_reader_hits": right[HIT],
            "outcomes_changed_after_the_second_read": sum(r["first_outcome"] != r["outcome"] for r in rows)}


def result(rows, first):
    counted = [r for r in rows if r["outcome"] != OUT]
    n, tally = len(counted), Counter(r["outcome"] for r in counted)
    k, hits = tally[HIT], [r for r in counted if r["outcome"] == HIT]
    sellers, plants = groups(counted, "seller"), groups(counted, "species")
    first_n, first_list = first["headline"]["listings"], first["unknowns"]
    no_list = first_list["no_state_list_and_listed_outside_new_jersey"] + first_list["no_state_list_and_listed_only_in_new_jersey"]
    first_ca = first["finds_by_species"]["Cytisus scoparius"]["finds"]  # the 3 California finds are the 3 Scotch broom pages
    category = sum(r["reason"] == "category page" for r in rows)
    first_hits = sum(r["first_outcome"] == HIT for r in rows)
    big = max(sellers, key=lambda s: sellers[s][1])
    return {
        "read_date": "2026-12-25",
        "headline": share(k, n),
        "first_check": share(first["headline"]["finds"], first_n),
        "before_the_second_reader": share(first_hits, sum(r["first_outcome"] != OUT for r in rows)),
        "ranges_95": {"redraw_sellers": redraw(sellers, SEED), "redraw_plants": redraw(plants, SEED + 1),
                      "first_check_redraw_plants": first["ranges_95"]["by_species_bootstrap"]["range"]},
        "outcomes": dict(sorted(tally.items())),
        "left_out": dict(sorted(Counter(r["reason"] for r in rows if r["outcome"] == OUT).items())),
        "ceiling_if_every_unclear_one_is_a_hit": share(k + sum(tally[o] for o in UNCLEAR), n),
        "pages_with_a_state_list": {"this_check": share(k, n - tally["no_state_list"] - tally["shop_wont_sell"]),
                                    "first_check": share(first["headline"]["finds"], first_n - no_list)},
        "without_plants_the_shop_wont_sell": share(k, n - tally["shop_wont_sell"]),
        "with_the_category_pages_as_hits": share(k + category, n + category),
        "california_page_rule": {"this_check": share(sum(r["california"] == HIT for r in counted), n), "first_check": share(first_ca, first_n)},
        "california_listings_cannot_tell": sum(r["california"] == "cannot_tell" for r in counted),
        "california_added_by_the_shop_rule": sum(r["california"] == "shop_rule_only" for r in counted),
        "federal": {"listings": sum(bool(r["federal"]) for r in counted), "hits": sum(r["federal"] == HIT for r in counted),
                    "cannot_tell": sum(r["federal"] == "cannot_tell" for r in counted)},
        "sellers": {"read": len({r["seller"] for r in rows}), "with_a_counted_listing": len(sellers), "with_a_hit": sum(a > 0 for a, _ in sellers.values())},
        "plants": {"read": len(plants), "with_a_hit": sum(a > 0 for a, _ in plants.values())},
        "by_seller": {s: {"hits": a, "listings": b} for s, (a, b) in sellers.items()},
        "biggest_seller": {"seller": big, "hits": sellers[big][0], "listings": sellers[big][1], "without_it": share(k - sellers[big][0], n - sellers[big][1])},
        "hits_by_plant": {s: a for s, (a, _) in plants.items() if a},
        "hits_by_state": dict(sorted(Counter(s for r in hits for s in r["ban_states"].split()).items())),
        "hits_left_without_one_states_rule": {st: sum(r["ban_states"].split() != [st] for r in hits) for st in sorted({s for r in hits for s in r["ban_states"].split()})},
        "hits_by_stock": dict(sorted(Counter(r["stock"] for r in hits).items())),
        "two_readers": agreement(rows),
    }


if __name__ == "__main__":
    print(json.dumps(result(load(), json.loads(FIRST.read_text())), indent=1))
