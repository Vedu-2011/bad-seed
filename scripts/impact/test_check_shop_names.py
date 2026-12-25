"""Tests for the shop-name check. Made-up shop names only.  Run: python3 -B scripts/impact/test_check_shop_names.py"""
import importlib.util
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location("check", Path(__file__).with_name("check-shop-names.py"))
check = importlib.util.module_from_spec(spec)
spec.loader.exec_module(check)
WANTED = [("Seller 91", "samplegardenco"), ("Seller 92", "mossandfern")]


class FindLeaks(unittest.TestCase):
    def test_finds_a_name_whatever_the_spacing_case_or_punctuation(self):
        for text in ("Sample Garden Co", "sample-garden-co.example", "SAMPLEGARDENCO", "Sample\nGarden Co."):
            self.assertEqual(check.find_leaks({"f": text}, WANTED), [("f", "Seller 91")])

    def test_reads_an_ampersand_as_and(self):
        self.assertEqual(check.find_leaks({"f": "from Moss & Fern"}, WANTED), [("f", "Seller 92")])

    def test_a_clean_file_has_no_leaks(self):
        self.assertEqual(check.find_leaks({"f": "Seller 91 lists a moss and a garden fern"}, WANTED), [])


@unittest.skipUnless(check.KEY.exists() and check.HOSTS.exists(), "the private key is not on this computer")
class RealKey(unittest.TestCase):
    def test_catches_every_shop_by_name_and_by_address_without_printing_it(self):
        import json
        numbers = json.loads(check.KEY.read_text())
        hosts = {r["name"]: r["host"] for r in json.loads(check.HOSTS.read_text()) if r.get("name")}
        wanted, missed = check.needles(), []
        for name, number in numbers.items():
            for text in filter(None, (name, hosts.get(name))):
                if number not in [n for _, n in check.find_leaks({"f": f"a line with {text} in it"}, wanted)]:
                    missed.append(number)
        self.assertEqual(missed, [])
        self.assertGreaterEqual(len(numbers), 12)


if __name__ == "__main__":
    unittest.main()
