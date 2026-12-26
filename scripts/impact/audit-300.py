#!/usr/bin/env python3
"""Every number for the second, larger listing check, from its public table.

usage: python3 -B scripts/impact/audit-300.py > docs/impact/audit-300/result.json

Inputs: docs/impact/audit-300/listings.csv (one row per listing), docs/impact/shop-interval.json (first check), and a private file
that says which listings share a shop. That file is not published, because one shop has most of the listings and could be guessed.
It is only used for the lines in by_shop() below. Without it the script stops, and the tests check everything else.
Rules: docs/impact/audit-300/RULES.md. Python standard library only. Fixed seed, so every run prints the same numbers.
"""
import csv, json, random, sys
from collections import Counter, defaultdict
from math import sqrt
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
TABLE = REPO / "docs/impact/audit-300/listings.csv"
FIRST = REPO / "docs/impact/shop-interval.json"
SHOPS = Path.home() / "Hackathons/_data/cracklehacks/audit-300/out/shops-private.csv"
Z, DRAWS, RANDOM = 1.959964, 20000, 20261225
HIT, OUT = "hit", "left_out"
UNCLEAR = ("cannot_tell", "no_state_list")
SEED = "unclear_seed"  # sold as seed, and California's rule on nursery stock doesn't settle whether seed counts (same as /data)
CHANGED = "2026-12-25"  # the day the seed listings were moved out of the California count, after the count


def load(path=TABLE):
    with open(path, newline="") as f:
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


def by_shop(rows, shops):
    """Everything that needs to know which listings share a shop. Only totals come out: no shop number, and no listing number."""
    private = {r["listing"]: r for r in shops}
    rows = [r | private[r["listing"]] for r in rows]
    counted = [r for r in rows if r["outcome"] != OUT]
    sellers, k, n = groups(counted, "seller"), sum(r["outcome"] == HIT for r in counted), len(counted)
    no_seed = groups([r | {"outcome": "" if r["california"] == SEED else r["outcome"]} for r in counted], "seller")
    big = max(sellers.values(), key=lambda s: s[1])
    code = [r for r in counted if r["state_list"] == "code_only"]
    return {
        "redraw_sellers": redraw(sellers, RANDOM),
        "redraw_sellers_without_the_seed_listings": redraw(no_seed, RANDOM),
        "sellers": {"read": len({r["seller"] for r in rows}), "with_a_counted_listing": len(sellers), "with_a_hit": sum(a > 0 for a, _ in sellers.values()),
                    "with_a_hit_without_the_seed_listings": sum(a > 0 for a, _ in no_seed.values())},
        "by_seller": [{"hits": a, "listings": b} for a, b in sorted(sellers.values(), key=lambda s: (-s[1], -s[0]))],
        "biggest_seller": {"hits": big[0], "listings": big[1], "without_it": share(k - big[0], n - big[1])},
        "state_list_only_in_the_page_code": {"hits": sum(r["outcome"] == HIT for r in code), "listings": len(code)},
        "hits_by_stock": dict(sorted(Counter(r["stock"] for r in counted if r["outcome"] == HIT).items())),
    }


def result(rows, first, shop):
    """shop: what by_shop() gives."""
    counted = [r for r in rows if r["outcome"] != OUT]
    n, tally = len(counted), Counter(r["outcome"] for r in counted)
    k, hits = tally[HIT], [r for r in counted if r["outcome"] == HIT]
    plants = groups(counted, "species")
    first_n, first_list = first["headline"]["listings"], first["unknowns"]
    no_list = first_list["no_state_list_and_listed_outside_new_jersey"] + first_list["no_state_list_and_listed_only_in_new_jersey"]
    first_ca = first["finds_by_species"]["Cytisus scoparius"]["finds"]  # the 3 California finds are the 3 Scotch broom pages
    category = sum(r["reason"] == "category page" for r in rows)
    first_hits = sum(r["first_outcome"] == HIT for r in rows)
    seed = [r for r in counted if r["california"] == SEED]
    ca, seed_hits = sum(r["california"] == HIT for r in counted), sum(r["outcome"] == HIT for r in seed)
    no_seed = groups([r | {"outcome": "" if r["california"] == SEED else r["outcome"]} for r in counted], "species")
    return {
        "read_date": "2026-12-25",
        "not_published": "The numbers by shop and the stock counts (redraw_sellers, sellers, by_seller, biggest_seller, state_list_only_in_the_page_code, "
                         "hits_by_stock) come from columns that are not in the public table. One shop has more than half of the counted listings, so its number could be guessed.",
        "headline": share(k, n),
        "first_check": share(first["headline"]["finds"], first_n),
        "before_the_second_reader": share(first_hits, sum(r["first_outcome"] != OUT for r in rows)),
        "ranges_95": {"redraw_sellers": shop["redraw_sellers"], "redraw_plants": redraw(plants, RANDOM + 1),
                      "first_check_redraw_plants": first["ranges_95"]["by_species_bootstrap"]["range"]},
        "outcomes": dict(sorted(tally.items())),
        "left_out": dict(sorted(Counter(r["reason"] for r in rows if r["outcome"] == OUT).items())),
        "ceiling_if_every_unclear_one_is_a_hit": share(k + sum(tally[o] for o in UNCLEAR), n),
        "pages_with_a_state_list": {"this_check": share(k, n - tally["no_state_list"] - tally["shop_wont_sell"]),
                                    "first_check": share(first["headline"]["finds"], first_n - no_list)},
        "without_plants_the_shop_wont_sell": share(k, n - tally["shop_wont_sell"]),
        "with_the_category_pages_as_hits": share(k + category, n + category),
        "california_page_rule": {"this_check": share(ca, n), "first_check": share(first_ca, first_n)},
        "california_seed": {
            "unclear": len(seed),
            "open_in_another_state_that_bans_the_sale": seed_hits,
            "changed_after_the_count_on": CHANGED,
            "california_before": share(ca + len(seed), n),
            "california_after": share(ca, n),
            "total_if_these_listings_did_not_count_at_all": share(k - seed_hits, n) | {
                "redraw_sellers": shop["redraw_sellers_without_the_seed_listings"], "redraw_plants": redraw(no_seed, RANDOM + 1)},
        },
        "california_listings_cannot_tell": sum(r["california"] == "cannot_tell" for r in counted),
        "california_added_by_the_shop_rule": sum(r["california"] == "shop_rule_only" for r in counted),
        "federal": {"listings": sum(bool(r["federal"]) for r in counted), "hits": sum(r["federal"] == HIT for r in counted),
                    "cannot_tell": sum(r["federal"] == "cannot_tell" for r in counted)},
        "sellers": shop["sellers"],
        "plants": {"read": len(plants), "with_a_hit": sum(a > 0 for a, _ in plants.values())},
        "by_seller": shop["by_seller"],
        "biggest_seller": shop["biggest_seller"],
        "state_list_only_in_the_page_code": shop["state_list_only_in_the_page_code"],
        "hits_by_plant": {s: a for s, (a, _) in plants.items() if a},
        "hits_by_state": dict(sorted(Counter(s for r in hits for s in r["ban_states"].split()).items())),
        "hits_left_without_one_states_rule": {st: sum(r["ban_states"].split() != [st] for r in hits) for st in sorted({s for r in hits for s in r["ban_states"].split()})},
        "hits_by_stock": shop["hits_by_stock"],
        "two_readers": agreement(rows),
    }


if __name__ == "__main__":
    if not SHOPS.exists():
        sys.exit("STOP: the private file that says which listings share a shop is not on this computer.")
    rows = load()
    print(json.dumps(result(rows, json.loads(FIRST.read_text()), by_shop(rows, load(SHOPS))), indent=1))
