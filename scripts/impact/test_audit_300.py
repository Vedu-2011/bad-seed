#!/usr/bin/env python3
"""python3 -B scripts/impact/test_audit_300.py"""
import importlib.util, json, subprocess, sys, unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]
spec = importlib.util.spec_from_file_location("audit_300", HERE / "audit-300.py")
audit = importlib.util.module_from_spec(spec)
spec.loader.exec_module(audit)


def row(seller="Seller 01", species="a b", outcome="hit", first=None, second="", **more):
    return {"seller": seller, "species": species, "outcome": outcome, "first_outcome": first or outcome, "second_reader": second,
            "ban_states": "", "california": "", "stock": "", "reason": ""} | more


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


class SavedResult(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        run = subprocess.run([sys.executable, "-B", str(HERE / "audit-300.py")], capture_output=True, text=True, check=True)
        cls.text, cls.out, cls.rows = run.stdout, json.loads(run.stdout), audit.load()

    def test_saved_output_is_what_the_script_prints(self):
        self.assertEqual(self.text, (REPO / "docs/impact/audit-300/result.json").read_text())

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

    def test_the_table_has_no_link_and_only_seller_numbers(self):
        text = audit.TABLE.read_text()
        for word in ("http", "www.", ".com", "@"):
            self.assertNotIn(word, text)
        for r in self.rows:
            self.assertRegex(r["seller"], r"^Seller \d\d$")


if __name__ == "__main__":
    unittest.main()
