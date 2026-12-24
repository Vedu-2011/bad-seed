#!/usr/bin/env python3
"""What does "6 of 74" mean? Ranges for the shop audit's headline, several ways, from the public listing table.

usage: python3 -B scripts/impact/shop-interval.py > docs/impact/shop-interval.json

Input: docs/impact/audit-listings.csv (one row per confirmed listing: shop letter, species, outcome).
Python standard library only. Fixed seed, so every run prints the same numbers.

Ways of looking at it:
  independent   every listing counted as its own draw (Wilson, and the exact Clopper-Pearson range)
  by shop       listings from one shop share one shipping policy, so whole shops are redrawn (bootstrap) and a
                survey-style range is worked out with 5 degrees of freedom
  by species    a shop treats all its listings of one plant alike, so whole species, and whole shop-and-plant
                pairs, are redrawn
  unknowns      pages I could not settle could be finds too: the count itself has a floor and a ceiling
None of these covers shops I did not read: the six were picked by me, not drawn at random.
"""
import csv, json, random
from collections import Counter, defaultdict
from math import comb, sqrt
from pathlib import Path

Z = 1.959964          # 95%, normal
T5 = 2.570582         # 95%, Student t with 5 degrees of freedom (6 shops - 1)
DRAWS = 20000
HIT = "open_sale_ban_in_force"

rows = list(csv.DictReader(open(Path(__file__).resolve().parents[2] / "docs/impact/audit-listings.csv")))
n = len(rows)
k = sum(r["outcome"] == HIT for r in rows)


def pct(x):
    return round(100 * x, 1)


def wilson(k, n):
    p, d = k / n, 1 + Z * Z / n
    mid, half = (p + Z * Z / (2 * n)) / d, Z * sqrt(p * (1 - p) / n + Z * Z / (4 * n * n)) / d
    return [pct(max(0, mid - half)), pct(min(1, mid + half))]


def exact(k, n):
    """Clopper-Pearson: the lowest and highest true rates that still give this count at least 2.5% of the time."""
    def cdf(x, p):
        return sum(comb(n, i) * p**i * (1 - p) ** (n - i) for i in range(x + 1))

    def solve(f):
        lo, hi = 0.0, 1.0
        for _ in range(60):
            mid = (lo + hi) / 2
            lo, hi = (mid, hi) if f(mid) else (lo, mid)
        return lo
    low = 0.0 if k == 0 else solve(lambda p: 1 - cdf(k - 1, p) < 0.025)
    high = 1.0 if k == n else solve(lambda p: cdf(k, p) > 0.025)
    return [pct(low), pct(high)]


def groups(key):
    g = defaultdict(lambda: [0, 0])
    for r in rows:
        g[key(r)][0] += r["outcome"] == HIT
        g[key(r)][1] += 1
    return dict(sorted(g.items()))


def bootstrap(g, seed):
    """Redraw whole groups with replacement; the rate is finds over listings in each redraw."""
    rng, items, rates = random.Random(seed), list(g.values()), []
    for _ in range(DRAWS):
        pick = [rng.choice(items) for _ in items]
        rates.append(sum(a for a, _ in pick) / sum(b for _, b in pick))
    rates.sort()
    return {"range": [pct(rates[int(DRAWS * 0.025)]), pct(rates[int(DRAWS * 0.975)])],
            "share_of_redraws_with_no_find": pct(sum(r == 0 for r in rates) / DRAWS)}


def survey(g):
    """Ratio estimate with shops as clusters: linearised standard error, t range with (clusters - 1) degrees of freedom."""
    m, p = len(g), k / n
    resid = [a - p * b for a, b in g.values()]
    se = sqrt(m / (m - 1) * sum(e * e for e in resid)) / n
    plain_se = sqrt(p * (1 - p) / n)
    return {"standard_error_points": pct(se), "range": [pct(max(0, p - T5 * se)), pct(min(1, p + T5 * se))],
            "design_effect": round((se / plain_se) ** 2, 2)}


shops = groups(lambda r: r["shop"])
species = groups(lambda r: r["species"])
pairs = groups(lambda r: r["shop"] + " | " + r["species"])
outcome = Counter(r["outcome"] for r in rows)

cant = outcome["open_cant_tell"]
could = outcome["no_state_list_could_be_open"]
only_nj = outcome["no_state_list_only_new_jersey"]
settled = n - cant - could   # the New Jersey-only pages are settled: that sale ban is not in force
ceiling = k + cant + could
legal_open = outcome["open_sale_not_banned"]
blocked = outcome["blocked_in_every_listed_state"]
shops_with = sum(a > 0 for a, _ in shops.values())

leave_one = {}
for s, (a, b) in shops.items():
    leave_one[s] = {"finds": k - a, "listings": n - b, "rate": pct((k - a) / (n - b))}

by_shop_boot = bootstrap(shops, 1)
by_species_boot = bootstrap(species, 2)
by_pair_boot = bootstrap(pairs, 3)
by_shop_survey = survey(shops)
lows = [wilson(k, n)[0], exact(k, n)[0], by_shop_boot["range"][0], by_shop_survey["range"][0], by_species_boot["range"][0], by_pair_boot["range"][0]]
highs = [wilson(k, n)[1], exact(k, n)[1], by_shop_boot["range"][1], by_shop_survey["range"][1], by_species_boot["range"][1], by_pair_boot["range"][1]]

public = json.load(open(Path(__file__).resolve().parents[2] / "public/data/audit-public.json"))["counts"]
by_shop_file = json.load(open(Path(__file__).resolve().parents[2] / "public/data/audit-by-shop.json"))["shops"]
in_stock = sum(s["of_those_in_stock"] for s in by_shop_file)

out = {
    "input": "docs/impact/audit-listings.csv",
    "read_date": "2026-12-20",
    "what_was_sampled": {
        "shops_read": public["sellers_read"],
        "how_shops_were_chosen": "picked by me, not drawn at random",
        "listings_read": public["listings_read"],
        "matched_to_a_usda_plant": public["matched_to_usda_plant"],
        "matched_and_on_a_law_list": public["on_a_state_law_list_by_resolver"],
        "page_names_the_same_species": n,
        "species": len(species),
        "share_of_all_listings_read_pct": round(100 * n / public["listings_read"], 2),
    },
    "headline": {"finds": k, "listings": n, "rate_pct": pct(k / n)},
    "finds_by_shop": {s: {"finds": a, "listings": b} for s, (a, b) in shops.items()},
    "finds_by_species": {s: {"finds": a, "listings": b} for s, (a, b) in species.items() if a},
    "shop_and_plant_pairs": {"pairs": len(pairs), "pairs_with_a_find": sum(a > 0 for a, _ in pairs.values())},
    "ranges_95": {
        "independent_wilson": wilson(k, n),
        "independent_exact": exact(k, n),
        "by_shop_bootstrap": by_shop_boot,
        "by_shop_survey_t5": by_shop_survey,
        "by_species_bootstrap": by_species_boot,
        "by_shop_and_plant_pair_bootstrap": by_pair_boot,
        "widest_of_all": [min(lows), max(highs)],
    },
    "leave_one_shop_out": leave_one,
    "leave_one_shop_out_rate_range": [min(v["rate"] for v in leave_one.values()), max(v["rate"] for v in leave_one.values())],
    "unknowns": {
        "open_but_cant_tell": cant,
        "no_state_list_and_listed_outside_new_jersey": could,
        "no_state_list_and_listed_only_in_new_jersey": only_nj,
        "floor": {"finds": k, "rate_pct": pct(k / n)},
        "ceiling_if_every_unknown_is_a_find": {"finds": ceiling, "rate_pct": pct(ceiling / n)},
        "among_settled_pages": {"finds": k, "listings": settled, "rate_pct": pct(k / settled), "wilson": wilson(k, settled)},
    },
    "shops": {"with_a_find": shops_with, "read": len(shops), "exact_range_pct": exact(shops_with, len(shops))},
    "finds_in_stock_on_the_saved_page": {"in_stock": in_stock, "finds": k},
    "other_shares": {
        "seller_blocks_every_listed_state": {"count": blocked, "rate_pct": pct(blocked / n), "wilson": wilson(blocked, n)},
        "open_where_listed_by_law_but_sale_is_legal": {"count": legal_open, "rate_pct": pct(legal_open / n), "wilson": wilson(legal_open, n)},
        "finds_as_share_of_all_listings_read_pct": round(100 * k / public["listings_read"], 3),
    },
}
assert k == public["open_and_sale_ban_in_force"] and n == public["page_confirms_species"]
print(json.dumps(out, indent=1))
