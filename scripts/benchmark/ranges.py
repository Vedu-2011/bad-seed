#!/usr/bin/env python3
"""95% ranges for a name-reader score, two ways.

python3 -B scripts/benchmark/ranges.py scripts/benchmark/dev.csv -- node scripts/benchmark/app-names.mjs

by_title: Wilson range. It treats every title as its own test.
by_plant: a plant has several titles that tend to pass or fail together, so this redraws whole plants 20,000 times
(bootstrap, fixed seed). Titles with no plant stay as they are. This is the more careful range.
"""
import json
import random
import subprocess
import sys
from collections import defaultdict
from math import sqrt
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from score import key, load_cases, parse_predictions  # noqa: E402

Z = 1.959964
DRAWS = 20000


def wilson(k, n):
    p, d = k / n, 1 + Z * Z / n
    mid, half = (p + Z * Z / (2 * n)) / d, Z * sqrt(p * (1 - p) / n + Z * Z / (4 * n * n)) / d
    return [round(100 * max(0, mid - half), 1), round(100 * min(1, mid + half), 1)]


def by_plant(groups, fixed, n, rng):
    draws = sorted(sum(rng.choice(groups) for _ in groups) + fixed for _ in range(DRAWS))
    return [round(100 * draws[int(DRAWS * q)] / n, 1) for q in (0.025, 0.975)]


def main(argv):
    if len(argv) < 3 or argv[1] != "--":
        sys.exit(__doc__)
    data = Path(argv[0]).read_bytes()
    cases = load_cases(data)
    run = subprocess.run(argv[2:], input="".join(c.input + "\n" for c in cases), text=True, capture_output=True, timeout=120, check=True)
    marks = []
    for case, name in zip(cases, parse_predictions(cases, run.stdout), strict=True):
        marks.append("cant_tell" if name is None else "right" if case.accepted_name and key(name) == key(case.accepted_name) else "wrong")
    rng = random.Random(1)
    out = {"dataset": Path(argv[0]).name, "titles": len(cases), "plants": len({key(c.accepted_name) for c in cases if c.accepted_name})}
    for mark in ("right", "wrong", "cant_tell"):
        per = defaultdict(int)
        fixed = 0
        for case, m in zip(cases, marks):
            if case.accepted_name:
                per[key(case.accepted_name)] += m == mark
            else:
                fixed += m == mark
        out[mark] = {"count": marks.count(mark), "by_title": wilson(marks.count(mark), len(cases)),
                     "by_plant": by_plant(list(per.values()), fixed, len(cases), rng)}
    print(json.dumps(out, indent=2))


if __name__ == "__main__":
    main(sys.argv[1:])
