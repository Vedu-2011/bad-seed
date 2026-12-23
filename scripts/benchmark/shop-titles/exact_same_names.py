"""Exact-name matching on the app's own names: the same matcher as baseline.py, with the app's own name data."""
import json, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from baseline import add_name, key, resolve  # noqa: E402

LIVE = HERE.parents[2] / "public-data/live"
index, accepted = {}, {}
for t in json.loads((LIVE / "bundle.json").read_text(encoding="utf-8"))["taxa"]:
    add_name(index, [t["accepted_name"], *t["synonyms"], *t["common_names"]], t["accepted_name"], t["usda_symbol"])
    accepted[t["usda_symbol"]] = t["accepted_name"]
for symbol, name, synonyms, common in json.loads((LIVE / "names_other.json").read_text(encoding="utf-8")):
    add_name(index, [name, *synonyms, *common], name, symbol)
    accepted.setdefault(symbol, name)
own = json.loads((HERE.parents[2] / "lib/shared-names.json").read_text(encoding="utf-8"))
for name in [*(n for s in own["shared"] for n in s["names"]), *(g["name"] for g in own["groups"])]:
    index[key(name)] = {"one": ("one", set()), "another": ("another", set())}  # more than one plant, so "Can't tell"
for one in own["means"]:
    for name in one["names"]:
        index.pop(key(name), None)
        add_name(index, [name], accepted[one["symbol"]], one["symbol"])
for line in sys.stdin:
    print(json.dumps(resolve(index, line.removesuffix("\n")), ensure_ascii=False))
