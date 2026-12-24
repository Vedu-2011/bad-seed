"""Score the paste box's reader and the extension's reader on one half of the 100 real shop titles, before and after a change.

    python3 -B scripts/benchmark/shop-titles/score_half.py PRIVATE_FOLDER tune|held_out_2 BEFORE_COMMIT

split.json says which titles are in which half. "Before" is the reader at BEFORE_COMMIT, unpacked into a temporary folder; "after" is the reader
committed here. Counting is the same as in the first test (score_once.py): a title the paste box splits or asks about counts as "Can't tell".
The held-out half was scored on December 23 for an earlier try that was never merged (saved as `held_out`). `held_out_2` is the one score for this
try. It stops if a result is already saved. Prints and saves counts only, never a title."""
import csv, datetime, hashlib, json, math, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[2]
sys.path.insert(0, str(HERE.parent))
from baseline import key  # noqa: E402
from score import Case, parse_predictions, score  # noqa: E402

READER = ["lib", "public-data", "scripts/benchmark/app-names.mjs", "scripts/ext-names.mjs"]
OUT = REPO / "public/benchmark/shop-titles-halves.json"


def wilson(k, n, z=1.959963984540054):
    p, d = k / n, 1 + z * z / n
    mid, half = (p + z * z / (2 * n)) / d, z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return [round(max(0, mid - half), 4), round(min(1, mid + half), 4)]


def git(*args):
    return subprocess.run(["git", *args], cwd=REPO, check=True, stdout=subprocess.PIPE, text=True).stdout.strip()


def run(folder, script, titles, tries=4):
    for _ in range(tries):  # only a crash, which gives no usable answers, is tried again
        done = subprocess.run(["node", script], input="".join(f"{t}\n" for t in titles), stdout=subprocess.PIPE, stderr=subprocess.PIPE, encoding="utf-8", timeout=600, cwd=folder)
        if done.returncode == 0 and done.stdout.count("\n") == len(titles):
            return done.stdout
    raise RuntimeError(f"{script} gave no usable answers (exit {done.returncode})")


def answers(folder, cases):
    titles = [c.input for c in cases]
    scripts = ["scripts/benchmark/app-names.mjs", "scripts/ext-names.mjs", str(HERE / "page-asks.mjs")]
    with ThreadPoolExecutor(3) as pool:
        app, ext, page = pool.map(lambda s: run(folder, s, titles), scripts)
    page = [json.loads(x) for x in page.splitlines()]
    app = [None if p["asks"] or p["items"] > 1 else a for p, a in zip(page, parse_predictions(cases, app))]
    return {"paste_box": app, "extension": parse_predictions(cases, ext)}


def kind(case, answer):
    return "cant_tell" if not answer else "right" if case.accepted_name and key(answer) == key(case.accepted_name) else "wrong"


def main():
    folder, half, before = Path(sys.argv[1]).resolve(), sys.argv[2], git("rev-parse", "--verify", sys.argv[3] + "^{commit}")
    split = json.loads((HERE / "split.json").read_text())
    data = (folder / "set.csv").read_bytes()
    if hashlib.sha256(data).hexdigest() != split["set_sha256"]:
        sys.exit("set.csv is not the set that was split")
    if git("status", "--porcelain", "--", *READER, str(HERE.relative_to(REPO))):
        sys.exit("Commit the reader and this folder first")
    saved = json.loads(OUT.read_text()) if OUT.exists() else {}
    if half == "held_out" or (half == "held_out_2" and half in saved):
        sys.exit("The held-out half was already scored")
    ids, groups = zip(*((g["id"], g["group"]) for g in csv.DictReader(open(folder / "groups.csv", encoding="utf-8"))))
    rows = list(csv.DictReader(data.decode("utf-8-sig").splitlines()))
    assert len(rows) == len(ids) == 100
    keep = [i for i, x in enumerate(ids) if x in set(split[half.removesuffix("_2")])]
    cases, groups = [Case(rows[i]["input"], rows[i]["accepted_name"].strip() or None) for i in keep], [groups[i] for i in keep]
    assert len(cases) == 50

    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(f"git archive {before} lib public-data scripts package.json tsconfig.json | tar -x -C '{tmp}'", shell=True, cwd=REPO, check=True)
        (Path(tmp) / "node_modules").symlink_to(REPO / "node_modules")
        (Path(tmp) / ".cache").mkdir(exist_ok=True)
        got = {"before": answers(tmp, cases), "after": answers(REPO, cases)}
    result = {"titles": len(cases), "titles_that_name_no_single_plant": sum(not c.accepted_name for c in cases)}
    for reader in ("paste_box", "extension"):
        r = result[reader] = {}
        for when in ("before", "after"):
            s = score(cases, got[when][reader])
            r[when] = {**{k: s[k] for k in ("right", "wrong", "cant_tell")}, "range_95": {k: wilson(s[k], s["total"]) for k in ("right", "wrong", "cant_tell")},
                       "by_group": {g: {k: sum(kind(c, a) == k for c, a, x in zip(cases, got[when][reader], groups) if x == g) for k in ("right", "wrong", "cant_tell")} for g in sorted(set(groups))}}
        moved = {}
        for c, a, b in zip(cases, got["before"][reader], got["after"][reader]):
            step = f"{kind(c, a)} to {kind(c, b)}"
            moved[step] = moved.get(step, 0) + 1
        r["title_by_title"] = dict(sorted(moved.items()))
    saved[half] = {"scored_at_utc": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"), "before_commit": before,
                   "after_commit": git("log", "-1", "--format=%H", "--", *READER), **result}
    OUT.write_text(json.dumps({
        "what": "One half of 100 real shop titles, scored before and after the shop-title step. The titles stay outside this repo.",
        "set_sha256": split["set_sha256"], "split": "split.json (seeded, by genus, made before any tuning)",
        "answers_written_by": "AI labels: two AI labelers who worked apart and a third AI that settled the rest. No botanist checked them.",
        "note": "The reader was tuned on the tune half. held_out is the score of an earlier try that was never merged (December 23). held_out_2 is the same 50 titles, scored once more for the reader in this repo. The kinds of mistakes in the first score were known by then, the titles were not.",
        **{h: saved[h] for h in ("tune", "held_out", "held_out_2") if h in saved}}, indent=2) + "\n")
    print(json.dumps({r: {w: {k: result[r][w][k] for k in ("right", "wrong", "cant_tell")} for w in ("before", "after")} | {"moved": result[r]["title_by_title"]} for r in ("paste_box", "extension")}, indent=1))


if __name__ == "__main__":
    main()
