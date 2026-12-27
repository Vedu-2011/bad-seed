"""T2 of docs/checks/untested-plan.md: check the answer key for the real shop titles a second way. Reads only. Prints counts and, for each disagreement, no title and no shop."""
import collections, hashlib, json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from plants import DATA, Usda, fold, sci_name, species, state_rows

FRESH = DATA / "titles-fresh-200/set.json"
FRESH_SHA = json.loads(Path("public/benchmark/fresh-200-baselines.json").read_text())["set_sha256"]


def common_names(usda, rows):
    """Folded common name -> every species USDA or a state list gives it."""
    out = collections.defaultdict(set)
    for name, symbols in usda.common.items():
        out[name] |= {species(usda.accepted[s]) for s in symbols}
    for r in rows:
        latin = r.get("accepted_name") or r["scientific_name"]
        plant = usda.accept(latin) or sci_name(latin)
        if plant and not r.get("genus_wide"):
            for c in r.get("common_names") or []:
                out[fold(c)].add(species(plant))
    out.pop((), None)
    return out


def found(title, names, longest):
    """Common names in the title, longest first, no overlaps."""
    words, used, hits = fold(title), set(), []
    for size in range(min(longest, len(words)), 0, -1):
        for i in range(len(words) - size + 1):
            span = set(range(i, i + size))
            if not span & used and words[i:i + size] in names:
                used |= span
                hits.append(words[i:i + size])
    return hits


def check(rows, usda, names):
    longest = max(map(len, names))
    out = dict(titles=len(rows), agree=0, disagree=0, cannot_check=0, one_word=dict(agree=0, disagree=0, none=0), rows=[])
    for r in rows:
        want = species(usda.accept(r["key"]) or sci_name(r["key"]))
        hits = found(r["title"], names, longest)
        many = [h for h in hits if len(h) > 1]
        if many:
            ok = any(want in names[h] for h in many)
            out["agree" if ok else "disagree"] += 1
            if not ok:
                points = sorted({p for h in many for p in names[h]})
                kind = "same genus" if any(p.split()[0] == want.split()[0] for p in points) else "another genus"
                out["rows"].append(dict(id=r["id"], answer=r["key"], common_names_found=[" ".join(h) for h in many], points_to=points, kind=kind))
        else:
            out["cannot_check"] += 1
            one = out["one_word"]
            one["none" if not hits else "agree" if any(want in names[h] for h in hits) else "disagree"] += 1
    out["can_check"] = out["agree"] + out["disagree"]
    return out


def main():
    raw = FRESH.read_bytes()
    if hashlib.sha256(raw).hexdigest() != FRESH_SHA:
        raise SystemExit("The frozen set changed")
    plants = [r for r in json.loads(raw) if r["key"]]
    usda, rows = Usda(), state_rows()
    names = common_names(usda, rows)
    listed = {species(usda.accept(n) or sci_name(n) or "") for r in rows for n in [r["scientific_name"], r.get("accepted_name")] if n}
    full = {usda.accept(n) or sci_name(n) for r in rows for n in [r["scientific_name"], r.get("accepted_name")] if n}
    genera = {(sci_name(r["scientific_name"]) or r["scientific_name"].lower()).split()[0] for r in rows if r.get("genus_wide")}
    on_a_list = lambda k: (usda.accept(k) or sci_name(k)) in full
    wrong_group = [dict(id=r["id"], answer=r["key"], group=r["group"], species_on_a_list=species(sci_name(r["key"])) in listed, genus_on_a_list=sci_name(r["key"]).split()[0] in genera)
                   for r in plants if (r["group"] == "listed") != on_a_list(r["key"])]
    not_accepted = [dict(id=r["id"], answer=r["key"], usda_says=usda.accept(r["key"])) for r in plants if not usda.is_accepted(r["key"])]
    gold, titles = (json.loads((DATA / "titles-test" / f).read_text()) for f in ("gold.json", "titles.json"))
    by_id = {t["id"]: t["title"] for t in titles}
    earlier = check([dict(id=g["id"], key=g["accepted_name"], title=by_id[g["id"]]) for g in gold if g["accepted_name"]], usda, names)
    return dict(set_sha256=FRESH_SHA, answers=len(plants),
                real_names=dict(right=len(plants) - len(not_accepted), of=len(plants), rows=not_accepted),
                common_names=check(plants, usda, names),
                listed_or_not=dict(right=len(plants) - len(wrong_group), of=len(plants), rows=wrong_group),
                earlier_100={k: v for k, v in earlier.items() if k != "rows"})


if __name__ == "__main__":
    print(json.dumps(main(), indent=1, ensure_ascii=False))
