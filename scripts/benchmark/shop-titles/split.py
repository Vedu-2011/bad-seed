"""Split the 100 real shop titles into a half to tune on and a half that is only scored. Prints counts, never a title.

    python3 -B scripts/benchmark/shop-titles/split.py PRIVATE_FOLDER

Titles whose answers share a genus go to the same half, so teaching the reader one plant can't help it on the other half.
Both halves get 25 of each group. The split holds ids only. It stops if split.json already exists."""
import csv, hashlib, json, random, sys
from pathlib import Path

SEED = 20261223
HERE = Path(__file__).resolve().parent
folder, out = Path(sys.argv[1]).resolve(), HERE / "split.json"
if out.exists():
    sys.exit("split.json is already there")
titles, gold = (json.loads((folder / f).read_text()) for f in ("titles.json", "gold.json"))
rows = list(csv.DictReader(open(folder / "set.csv", encoding="utf-8")))
assert [t["id"] for t in titles] == [g["id"] for g in gold] and [t["title"] for t in titles] == [r["input"] for r in rows]
clusters = {}
for t, g in zip(titles, gold):
    words = (g["accepted_name"] or "").replace("×", " ").split()
    clusters.setdefault(words[0].lower() if words else t["id"], []).append((t["id"], t["group"]))
rng = random.Random(SEED)
names = sorted(clusters)
for attempt in range(1, 100001):
    rng.shuffle(names)
    tune, count = [], {"any": 0, "listed-search": 0}
    for n in names:
        if len(tune) < 50:
            tune += clusters[n]
    for _, g in tune:
        count[g] += 1
    if count == {"any": 25, "listed-search": 25}:
        break
else:
    sys.exit("no even split found")
tune_ids = {i for i, _ in tune}
json.dump({
    "seed": SEED, "attempts": attempt, "rule": "same genus, same half; 25 of each group in both halves",
    "set_sha256": hashlib.sha256((folder / "set.csv").read_bytes()).hexdigest(),
    "tune": sorted(tune_ids), "held_out": [t["id"] for t in titles if t["id"] not in tune_ids],
}, open(out, "w"), indent=1)
# The tuning half, in its own file, so the full set never has to be opened again before the score.
with open(folder / "tune-050.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f); w.writerow(["id", "group", "input", "accepted_name", "mapped_by"])
    w.writerows([t["id"], t["group"], t["title"], g["accepted_name"], g["mapped_by"]] for t, g in zip(titles, gold) if t["id"] in tune_ids)
print("clusters", len(clusters), "attempts", attempt, "tune", len(tune_ids), "held out", 100 - len(tune_ids))
