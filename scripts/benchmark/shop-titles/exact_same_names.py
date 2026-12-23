"""Exact-name matching on the app's own names: the same matcher as baseline.py, with every name the app's reader knows."""
import json, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from baseline import add_name, resolve  # noqa: E402

LIVE = HERE.parents[2] / "public-data/live"
index = {}
for t in json.loads((LIVE / "bundle.json").read_text(encoding="utf-8"))["taxa"]:
    add_name(index, [t["accepted_name"], *t["synonyms"], *t["common_names"]], t["accepted_name"], t["usda_symbol"])
for symbol, name, synonyms, common in json.loads((LIVE / "names_other.json").read_text(encoding="utf-8")):
    add_name(index, [name, *synonyms, *common], name, symbol)
for line in sys.stdin:
    print(json.dumps(resolve(index, line.removesuffix("\n")), ensure_ascii=False))
