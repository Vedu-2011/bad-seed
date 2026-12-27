"""After T2 part C ran and failed (173 of 200), this looks at why. It was written after the result, so it explains the miss and doesn't replace it."""
import collections, json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from plants import sci_name, state_rows

ROOT = Path(__file__).resolve().parents[2]


def main():
    run = json.loads((ROOT / "docs/checks/runs/answer-key.json").read_text())["listed_or_not"]
    bundle = json.loads((ROOT / "public-data/live/bundle.json").read_text())
    symbol = {t["accepted_name"].lower(): t["usda_symbol"] for t in bundle["taxa"]}
    whole_genus = {r["scientific_name"].split()[0].lower() for r in state_rows() if r.get("genus_wide")}
    out = collections.Counter()
    other_name = []
    for r in run["rows"]:
        rows = [e for e in bundle["entries"] if e["usda_symbol"] == symbol.get(sci_name(r["answer"]), "none")]
        if r["answer"].split()[0].lower() in whole_genus:
            out["whole_genus_on_a_list"] += 1
        elif rows:
            out["listed_under_another_name"] += 1
            other_name.append(dict(id=r["id"], answer=r["answer"], state=rows[0]["state"], printed_on_the_list_as=rows[0]["listed_as"]))
        else:
            out["not_explained"] += 1
    return dict(misses=len(run["rows"]), whole_genus_on_a_list=out["whole_genus_on_a_list"], listed_under_another_name=out["listed_under_another_name"], not_explained=out["not_explained"], other_names=other_name)


if __name__ == "__main__":
    print(json.dumps(main(), indent=1, ensure_ascii=False))
