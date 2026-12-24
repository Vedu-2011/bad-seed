#!/usr/bin/env python3
"""python3 -B scripts/impact/test_shop_interval.py"""
import importlib.util, json, subprocess, sys, unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]


class ShopInterval(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        run = subprocess.run([sys.executable, "-B", str(HERE / "shop-interval.py")], capture_output=True, text=True, check=True)
        cls.out = json.loads(run.stdout)
        cls.text = run.stdout

    def test_saved_output_is_what_the_script_prints(self):
        self.assertEqual(self.text, (REPO / "docs/impact/shop-interval.json").read_text())

    def test_headline_matches_the_public_audit_file(self):
        c = json.loads((REPO / "public/data/audit-public.json").read_text())["counts"]
        self.assertEqual(self.out["headline"]["finds"], c["open_and_sale_ban_in_force"])
        self.assertEqual(self.out["headline"]["listings"], c["page_confirms_species"])
        u = self.out["unknowns"]
        self.assertEqual(u["open_but_cant_tell"], c["open_but_cant_tell"])
        self.assertEqual(u["no_state_list_and_listed_outside_new_jersey"] + u["no_state_list_and_listed_only_in_new_jersey"], c["page_gives_no_state_list"])

    def test_ranges_against_textbook_values(self):
        r = self.out["ranges_95"]
        self.assertEqual(r["independent_wilson"], [3.8, 16.6])   # the range already in the write-up
        self.assertEqual(self.out["shops"]["exact_range_pct"], [11.8, 88.2])   # Clopper-Pearson for 3 of 6
        lo, hi = r["independent_exact"]
        self.assertTrue(lo < 3.8 and hi > 16.6)   # the exact range is never narrower than Wilson here

    def test_no_shop_is_named(self):
        table = (REPO / "docs/impact/audit-listings.csv").read_text()
        shops = {line.split(",")[1] for line in table.splitlines()[1:]}
        self.assertEqual(shops, {f"Shop {x}" for x in "ABCDEF"})


if __name__ == "__main__":
    unittest.main()
