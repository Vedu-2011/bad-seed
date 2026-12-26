#!/usr/bin/env python3
"""python3 -B scripts/impact/test_audit_300.py"""
import importlib.util, json, subprocess, sys, unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]
spec = importlib.util.spec_from_file_location("audit_300", HERE / "audit-300.py")
audit = importlib.util.module_from_spec(spec)
spec.loader.exec_module(audit)


PRIVATE = audit.SHOPS.exists()  # which listings share a shop: only on the build machine, never in the repo


def row(species="a b", outcome="hit", first=None, second="", **more):
    return {"species": species, "outcome": outcome, "first_outcome": first or outcome, "second_reader": second,
            "ban_states": "", "california": "", "reason": ""} | more


class Sums(unittest.TestCase):
    def test_wilson_gives_the_first_checks_published_range(self):
        self.assertEqual(audit.wilson(6, 74), [3.8, 16.6])

    def test_wilson_stays_between_0_and_100(self):
        self.assertEqual(audit.wilson(0, 10)[0], 0)
        self.assertEqual(audit.wilson(10, 10)[1], 100)

    def test_redrawing_whole_groups_is_wider_when_one_group_holds_every_hit(self):
        lo, hi = audit.redraw({"x": (5, 5), "y": (0, 20), "z": (0, 20)}, 1)
        self.assertEqual(lo, 0)
        self.assertGreater(hi, 20)

    def test_agreement_counts_the_shop_saying_no_as_blocked(self):
        rows = [row(second="hit"), row(outcome="shop_wont_sell", second="blocked"), row(outcome="blocked", second="hit"), row(outcome="no_state_list")]
        a = audit.agreement(rows)
        self.assertEqual((a["read_twice"], a["same_outcome"], a["same_on_hit_or_not"]), (3, 2, 2))

    def test_agreement_uses_the_first_answer_even_if_it_was_changed_later(self):
        a = audit.agreement([row(outcome="blocked", first="hit", second="blocked"), row(second="hit")])
        self.assertEqual((a["same_outcome"], a["outcomes_changed_after_the_second_read"]), (1, 1))


class ByShop(unittest.TestCase):
    """Made-up shops, so this runs on any computer."""
    def test_the_shop_lines_are_worked_out_from_the_private_columns(self):
        rows = [row(listing="1", california=audit.SEED), row(listing="2"), row(listing="3", outcome="blocked"), row(listing="4", outcome="blocked"),
                row(listing="5", outcome="left_out"), row(listing="6", outcome="no_state_list")]
        shops = [{"listing": n, "seller": s, "stock": "in_stock", "state_list": c} for n, s, c in
                 (("1", "x", "code_only"), ("2", "y", ""), ("3", "y", "code_only"), ("4", "y", ""), ("5", "w", ""), ("6", "z", ""))]
        got = audit.by_shop(rows, shops)
        self.assertEqual(got["sellers"], {"read": 4, "with_a_counted_listing": 3, "with_a_hit": 2, "with_a_hit_without_the_seed_listings": 1})
        self.assertEqual(got["by_seller"], [{"hits": 1, "listings": 3}, {"hits": 1, "listings": 1}, {"hits": 0, "listings": 1}])
        self.assertEqual((got["biggest_seller"]["hits"], got["biggest_seller"]["without_it"]["hits"], got["biggest_seller"]["without_it"]["listings"]), (1, 1, 2))
        self.assertEqual((got["state_list_only_in_the_page_code"], got["hits_by_stock"]), ({"hits": 1, "listings": 2}, {"in_stock": 2}))
        self.assertEqual(got["redraw_sellers"], audit.redraw({"x": (1, 1), "y": (1, 3), "z": (0, 1)}, audit.RANDOM))
        self.assertEqual(got["redraw_sellers_without_the_seed_listings"], audit.redraw({"x": (0, 1), "y": (1, 3), "z": (0, 1)}, audit.RANDOM))
        self.assertNotIn("seller", str(got["by_seller"]))


class SavedResult(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.text = (REPO / "docs/impact/audit-300/result.json").read_text()
        cls.out, cls.rows = json.loads(cls.text), audit.load()

    @unittest.skipUnless(PRIVATE, "the private shop file is not on this computer")
    def test_saved_output_is_what_the_script_prints(self):
        run = subprocess.run([sys.executable, "-B", str(HERE / "audit-300.py")], capture_output=True, text=True, check=True)
        self.assertEqual(self.text, run.stdout)

    @unittest.skipUnless(PRIVATE, "the private shop file is not on this computer")
    def test_the_private_file_has_one_row_for_each_public_one(self):
        self.assertEqual([r["listing"] for r in audit.load(audit.SHOPS)], [r["listing"] for r in self.rows])

    def test_everything_but_the_shop_lines_comes_from_the_public_table(self):
        o = self.out
        shop = {k: o[k] for k in ("sellers", "by_seller", "biggest_seller", "state_list_only_in_the_page_code", "hits_by_stock")} | {
            "redraw_sellers": o["ranges_95"]["redraw_sellers"],
            "redraw_sellers_without_the_seed_listings": o["california_seed"]["total_if_these_listings_did_not_count_at_all"]["redraw_sellers"]}
        self.assertEqual(audit.result(self.rows, json.loads(audit.FIRST.read_text()), shop), o)

    def test_the_shop_lines_add_up_to_the_total_and_name_no_shop(self):
        self.assertEqual(sum(s["listings"] for s in self.out["by_seller"]), self.out["headline"]["listings"])
        self.assertEqual(sum(s["hits"] for s in self.out["by_seller"]), self.out["headline"]["hits"])
        self.assertEqual(sum(self.out["hits_by_stock"].values()), self.out["headline"]["hits"])
        self.assertNotRegex(self.text, r"Seller \d")

    def test_the_seed_listings_are_unclear_for_california_and_hits_only_for_other_states(self):
        seed = [r for r in self.rows if r["california"] == audit.SEED]
        self.assertEqual(len(seed), self.out["california_seed"]["unclear"])
        self.assertTrue(all("WI" in r["ban_states"].split() for r in seed))
        self.assertFalse([r for r in self.rows if "CA" in r["ban_states"].split() or r["california"] == audit.HIT])
        self.assertEqual(self.out["california_seed"]["california_before"]["hits"] - self.out["california_page_rule"]["this_check"]["hits"], len(seed))

    def test_every_listing_in_the_frame_is_there_once(self):
        self.assertEqual(len(self.rows), 286)
        self.assertEqual(len({r["listing"] for r in self.rows}), 286)
        self.assertEqual(sum(self.out["left_out"].values()) + self.out["headline"]["listings"], 286)

    def test_every_hit_names_a_state_that_bans_the_sale_and_nothing_else_does(self):
        for r in self.rows:
            self.assertEqual(bool(r["ban_states"]), r["outcome"] == "hit", r)

    def test_taking_out_one_states_rule_drops_only_the_hits_that_rest_on_it_alone(self):
        for st, left in self.out["hits_left_without_one_states_rule"].items():
            alone = [r for r in self.rows if r["ban_states"] == st]
            self.assertEqual(left, self.out["headline"]["hits"] - len(alone))

    def test_the_federal_count_comes_from_the_table(self):
        self.assertEqual(self.out["federal"]["listings"], sum(bool(r["federal"]) for r in self.rows))

    def test_every_hit_was_read_twice(self):
        self.assertTrue(all(r["second_reader"] for r in self.rows if r["first_outcome"] == "hit"))

    def test_the_table_has_no_link_and_nothing_that_groups_rows_by_shop(self):
        text = audit.TABLE.read_text()
        for word in ("http", "www.", ".com", "@"):
            self.assertNotIn(word, text)
        self.assertEqual(list(self.rows[0]), ["listing", "species", "outcome", "reason", "first_outcome", "second_reader", "ban_states", "california", "federal"])
        shown = [tuple(r.values())[1:] for r in self.rows]
        self.assertEqual(shown, sorted(shown))  # sorted by what is printed, so the order says nothing more; rows that print the same are interchangeable
        self.assertEqual([r["listing"] for r in self.rows], [f"L{i:03d}" for i in range(1, 287)])


if __name__ == "__main__":
    unittest.main()
