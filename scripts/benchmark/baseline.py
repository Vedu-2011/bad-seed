"""Resolve only exact names after lowercasing and trimming."""

import argparse
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
OFFICIAL_LISTS = HERE.parent / "lists/out/lists.json"
CASES = HERE / "cases.json"


def key(name):
    return name.strip().lower()


def add_name(index, names, accepted_name, symbol=None):
    match_name = key(accepted_name)
    for name in names:
        alias = key(name)
        if alias:
            candidates = index.setdefault(alias, {})
            canonical, symbols = candidates.setdefault(match_name, (accepted_name.strip(), set()))
            if symbol:
                symbols.add(symbol)


def require_names(entry, field):
    names = entry.get(field, [])
    if not isinstance(names, list) or any(not isinstance(name, str) for name in names):
        raise ValueError(f"{field} must be an array of strings")
    return names


def build_list_index(entries):
    if not isinstance(entries, list):
        raise ValueError("expected ck4's array of list entries")
    index = {}
    for number, entry in enumerate(entries, 1):
        if not isinstance(entry, dict):
            raise ValueError(f"list row {number}: expected an object")
        if entry.get("genus_wide"):
            continue
        scientific = entry.get("scientific_name")
        accepted = entry.get("accepted_name") or scientific
        if not isinstance(scientific, str) or not key(scientific):
            raise ValueError(f"list row {number}: missing scientific_name")
        if not isinstance(accepted, str) or not key(accepted):
            raise ValueError(f"list row {number}: invalid accepted_name")
        symbol = entry.get("usda_symbol")
        if symbol is not None and not isinstance(symbol, str):
            raise ValueError(f"list row {number}: invalid usda_symbol")
        aliases = [scientific, accepted, *require_names(entry, "synonyms"),
                   *require_names(entry, "common_names")]
        add_name(index, aliases, accepted, symbol)
    return index


def build_case_index(data):
    index = {}
    for case in data["cases"]:
        accepted = case["accepted_name"]
        if accepted is not None:
            add_name(index, [case["input"], accepted], accepted)
    return index


def resolve(index, input_name):
    matches = index.get(key(input_name), {})
    result = {"input": input_name, "usda_symbol": None, "accepted_name": None,
              "how": "unmatched"}
    if len(matches) == 1:
        accepted, symbols = next(iter(matches.values()))
        result.update(accepted_name=accepted, how="exact")
        if len(symbols) == 1:
            result["usda_symbol"] = next(iter(symbols))
    elif matches:
        result["how"] = "ambiguous"
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sources = parser.add_mutually_exclusive_group()
    sources.add_argument("--lists", type=Path, help="use ck4's list entries at this path")
    sources.add_argument("--cases", type=Path, help="use the public verdict fixtures at this path")
    args = parser.parse_args()

    list_path = args.lists
    if list_path is None and args.cases is None and OFFICIAL_LISTS.exists():
        list_path = OFFICIAL_LISTS
    path = list_path if list_path is not None else args.cases or CASES
    try:
        with path.open(encoding="utf-8") as source:
            data = json.load(source)
        index = build_list_index(data) if list_path is not None else build_case_index(data)
        if not index:
            raise ValueError("name index is empty")
    except (OSError, KeyError, TypeError, ValueError) as error:
        parser.exit(2, f"Cannot load names from {path}: {error}\n")
    print(f"Baseline names: {path}", file=sys.stderr)
    for line in sys.stdin:
        print(json.dumps(resolve(index, line.removesuffix("\n")), ensure_ascii=False))


if __name__ == "__main__":
    main()
