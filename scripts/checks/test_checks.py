"""Run: python3 scripts/checks/test_checks.py. Made-up cases only, no test set is opened."""
import sys, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import answer_key, plants


class Names(unittest.TestCase):
    def test_sci_name(self):
        for text, want in [("Pueraria montana (Lour.) Merr. var. lobata (Willd.) Maesen & S. Almeida", "pueraria montana var. lobata"), ("Acer platanoides L.", "acer platanoides"),
                           ("Salix ×sepulcralis Simonkai", "salix × sepulcralis"), ("Cercocarpus Kunth", None), ("×Elymordeum montanense (Scribn.) Bowden", "elymordeum montanense")]:
            self.assertEqual(plants.sci_name(text), want)
        self.assertEqual(plants.species("salix × sepulcralis"), "salix sepulcralis")

    def test_fold(self):
        self.assertEqual(plants.fold("Parry's Mallows – 1 Gal"), ("parry", "mallow", "1", "gal"))

    def test_longest_name_wins_and_every_name_can_agree(self):
        names = {("red", "maple"): {"acer rubrum"}, ("japanese", "red", "maple"): {"acer palmatum"}, ("ivy",): {"hedera helix"}}
        self.assertEqual(answer_key.found("Japanese Red Maple and Ivy", names, 3), [("japanese", "red", "maple"), ("ivy",)])
        usda = plants.Usda.__new__(plants.Usda)
        usda.accepted, usda.by_name = {"A": "acer palmatum"}, {"acer palmatum": "A"}
        out = answer_key.check([dict(id="x", key="Acer palmatum", title="Japanese Red Maple"), dict(id="y", key="Acer palmatum", title="Red Maple"), dict(id="z", key="Acer palmatum", title="A tree")], usda, names)
        self.assertEqual((out["agree"], out["disagree"], out["cannot_check"], out["rows"][0]["id"], out["rows"][0]["kind"]), (1, 1, 1, "y", "same genus"))


if __name__ == "__main__":
    unittest.main()
