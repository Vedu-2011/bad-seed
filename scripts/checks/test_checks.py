"""Run: python3 scripts/checks/test_checks.py. Made-up cases only, no test set is opened."""
import sys, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import answer_key, plants, set2, state_notes, whole_pages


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

    def test_set2_counts(self):
        cases = set2.load_cases(set2.join(b"id,input\n1,a\n2,b\n3,c\n4,d\n5,e\n", b"id,accepted_name,kind,provenance\n2,Acer rubrum,x,y\n1,Acer palmatum,x,y\n3,,x,y\n4,,x,y\n5,Hedera helix,x,y\n"))
        usda = plants.Usda.__new__(plants.Usda)
        usda.accepted, usda.by_name = {"A": "acer palmatum"}, {"acer palmatum": "A", "acer dissectum": "A"}
        out = set2.count(cases, ["Acer dissectum", "Acer rubrum", None, "Acer rubrum", None], usda)
        self.assertEqual([out[k] for k in ("one_plant", "right", "wrong", "same_plant_other_name", "different_plant", "cant_tell", "no_plant_and_said_so", "named", "passed")], [3, 1, 2, 1, 1, 2, 1, 3, False])

    def test_whole_pages_tally(self):
        usda = plants.Usda.__new__(plants.Usda)
        usda.accepted, usda.by_name = {"A": "acer ginnala"}, {"acer ginnala": "A", "acer tataricum": "A"}
        rows = [dict(host=h, species=s) for h, s in (("www.a", "acer ginnala"), ("a", "acer ginnala"), ("b", "hedera helix"), ("b", "hedera helix"))]
        card = lambda name: dict(card=name != "none", **{"from": "title"}, accepted_name=None if name == "none" else name)
        out = whole_pages.tally(rows, [card("Acer tataricum"), card("Acer rubrum"), card("Hedera helix var. x"), card("none")], usda)
        self.assertEqual([out[k] for k in ("pages", "shops", "right", "different_plant", "cant_tell", "no_card", "named", "passed")], [4, 2, 2, 1, 1, 1, 3, False])
        self.assertEqual(out["different_plants"], [dict(on_the_page="acer ginnala", extension_said="Acer rubrum", pages=1)])

    def test_state_notes(self):
        page = '<p>Ships to California only.</p><script>var no = ["NY", "VT"]; // cannot ship</script><p>' + "x " * 200 + 'Native to Ohio woods.</p>'
        got = [(where, state) for where, state, _ in state_notes.lines(page)]
        self.assertEqual(got, [("text", "California"), ("code", "California")])
        self.assertIn('"NY", "VT"', list(state_notes.lines(page))[1][2])
        self.assertEqual([s for _, s, _ in state_notes.lines("<b>Can't ship to NY</b>")], ["to NY", "to NY"])


if __name__ == "__main__":
    unittest.main()
