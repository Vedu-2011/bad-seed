import json
import subprocess
import sys
import unittest
from pathlib import Path

from baseline import build_list_index, resolve
from score import Case, load_cases, parse_predictions, score

HERE = Path(__file__).resolve().parent


def prediction(input_name, accepted_name, usda_symbol=None):
    return json.dumps({"input": input_name, "accepted_name": accepted_name,
                       "usda_symbol": usda_symbol, "how": "test"})


class ScorerTests(unittest.TestCase):
    def test_metrics_count_name_errors_and_unknowns_separately(self):
        cases = [
            Case("exact", "Vinca major"),
            Case("same symbol but wrong name", "Vinca major"),
            Case("missed", "Vinca major"),
            Case("unknown", None),
            Case("guess", None),
        ]
        output = "\n".join([
            prediction("exact", "  VINCA MAJOR ", "WRONG_SYMBOL"),
            prediction("same symbol but wrong name", "Vinca minor", "VIMA"),
            prediction("missed", None),
            prediction("unknown", None),
            prediction("guess", "Vinca major"),
        ])
        metrics = score(cases, parse_predictions(cases, output))
        self.assertEqual(metrics, {
            "total": 5, "right": 1, "wrong": 2, "cant_tell": 2,
            "expected_resolvable": 3, "correct_abstentions": 1, "missed_resolvable": 1,
            "precision": 1 / 3, "recall": 1 / 3,
        })

    def test_must_fail_if_resolver_returns_a_synonym_instead_of_accepted_name(self):
        cases = [Case("water hyacinth", "Pontederia crassipes")]
        output = prediction("water hyacinth", "Eichhornia crassipes")
        metrics = score(cases, parse_predictions(cases, output))
        self.assertEqual(metrics["right"], 0)
        self.assertEqual(metrics["wrong"], 1)
        self.assertEqual(metrics["precision"], 0)
        self.assertEqual(metrics["recall"], 0)

    def test_no_guesses_has_undefined_precision(self):
        metrics = score([Case("known", "Vinca major")], [None])
        self.assertIsNone(metrics["precision"])
        self.assertEqual(metrics["recall"], 0)

    def test_all_unknowns_has_undefined_recall(self):
        metrics = score([Case("unknown", None)], [None])
        self.assertIsNone(metrics["recall"])
        self.assertEqual(metrics["correct_abstentions"], 1)

    def test_keeps_the_csv_input_as_written(self):
        cases = load_cases(b'input,accepted_name\r\n"  Ivy, one pot  ",\r\n')
        self.assertEqual(cases, [Case("  Ivy, one pot  ", None)])

    def test_rejects_invalid_csv(self):
        for bad in (b"input\nIvy\n", b'input,accepted_name\n"Ivy\npot",\n',
                    b"input,accepted_name\nIvy\n", b"input,accepted_name\n"):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                load_cases(bad)

    def test_rejects_invalid_resolver_protocol(self):
        cases = [Case("  Ivy  ", None)]
        for output in ("", "bad JSON", "[]", '{"input":"  Ivy  "}',
                       prediction("Ivy", None), prediction("  Ivy  ", ""),
                       prediction("  Ivy  ", None) + "\n" + prediction("  Ivy  ", None)):
            with self.subTest(output=output), self.assertRaises(ValueError):
                parse_predictions(cases, output)

    def test_cli_must_fail_if_resolver_returns_no_rows(self):
        result = subprocess.run(
            [sys.executable, "-B", str(HERE / "score.py"), str(HERE / "dev.csv"),
             "--", sys.executable, "-c", "pass"],
            capture_output=True,
            text=True,
        )
        self.assertEqual(result.returncode, 2)
        self.assertEqual(result.stdout, "")
        self.assertIn("Expected 100 JSON lines, got 0", result.stderr)


class BaselineTests(unittest.TestCase):
    def test_list_aliases_require_an_exact_unambiguous_lookup(self):
        index = build_list_index([
            {"scientific_name": "Vinca pubescens", "accepted_name": "Vinca major",
             "usda_symbol": "VIMA", "synonyms": ["Vinca grandiflora"],
             "common_names": ["big periwinkle", "periwinkle"]},
            {"scientific_name": "Vinca minor", "common_names": ["periwinkle"]},
            {"scientific_name": "Vinca spp.", "genus_wide": True},
        ])
        self.assertEqual(resolve(index, "  BIG PERIWINKLE ")["accepted_name"], "Vinca major")
        self.assertEqual(resolve(index, "VINCA GRANDIFLORA")["usda_symbol"], "VIMA")
        self.assertEqual(resolve(index, "  Vinca pubescens ")["how"], "exact")
        self.assertEqual(resolve(index, "Periwinkle")["how"], "ambiguous")
        for no_match in ("Vinca spp.", "Vinca  major", "Vinca major (1 gal)", "Vinca majo"):
            with self.subTest(no_match=no_match):
                self.assertIsNone(resolve(index, no_match)["accepted_name"])


if __name__ == "__main__":
    unittest.main()
