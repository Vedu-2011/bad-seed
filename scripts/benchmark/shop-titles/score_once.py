"""Score the paste box's reader and the exact-name baseline, one time each, on the 100 real shop titles kept outside this repo.

    python3 -B scripts/benchmark/shop-titles/score_once.py PRIVATE_FOLDER --lists LISTS_JSON --reader-commit SHA --out RESULT_JSON

Stops if the title or answer hashes differ from manifest.json, if the reader's files differ from the frozen commit, or if a run was
already started. Every reader answer goes to the private folder. The result holds counts only."""
import argparse, csv, datetime, hashlib, io, json, math, os, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[2]
sys.path.insert(0, str(HERE.parent))
from baseline import key  # noqa: E402
from score import load_cases, parse_predictions, score  # noqa: E402

READER_PATHS = ["lib/clean.ts", "lib/match.ts", "scripts/benchmark/app-names.mjs", "public-data/live/bundle.json", "public-data/live/names_other.json"]


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def wilson(k, n, z=1.959963984540054):
    if not n:
        return None
    p, d = k / n, 1 + z * z / n
    mid, half = (p + z * z / (2 * n)) / d, z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return [round(max(0, mid - half), 4), round(min(1, mid + half), 4)]


def species(name):
    """Genus and species only, so a subspecies answer can be compared with a species answer (second reading of the score)."""
    words = [w for w in key(name).replace("×", " ").split() if w != "x"]
    return " ".join(words[:2])


def summary(cases, answers):
    s = score(cases, answers)
    tried, total = s["right"] + s["wrong"], s["total"]
    loose = sum(1 for c, a in zip(cases, answers) if a and c.accepted_name and species(a) == species(c.accepted_name))
    return {**s, "range_95": {
        "right_of_all": wilson(s["right"], total), "wrong_of_all": wilson(s["wrong"], total), "cant_tell_of_all": wilson(s["cant_tell"], total),
        "right_of_answered": wilson(s["right"], tried), "right_of_titles_that_name_a_plant": wilson(s["right"], s["expected_resolvable"])},
        "same_species": {"right": loose, "wrong": tried - loose}}


def main():
    p = argparse.ArgumentParser()
    p.add_argument("folder", type=Path)
    p.add_argument("--lists", type=Path, required=True)
    p.add_argument("--reader-commit", required=True)
    p.add_argument("--out", type=Path, required=True)
    a = p.parse_args()
    manifest = json.loads((HERE / "manifest.json").read_text())
    for name, want in manifest["private_files_sha256"].items():
        if sha(a.folder / name) != want:
            sys.exit(f"{name} is not the file that was sealed")
    commit = subprocess.run(["git", "rev-parse", "--verify", a.reader_commit + "^{commit}"], cwd=REPO, check=True, stdout=subprocess.PIPE, text=True).stdout.strip()
    if subprocess.run(["git", "diff", "--quiet", commit, "--", "lib", "public-data", "scripts/benchmark/app-names.mjs"], cwd=REPO).returncode:
        sys.exit("The reader's files here are not the ones in the frozen commit")
    for name, want in manifest["code_sha256"].items():
        if sha(HERE.parent / name) != want:
            sys.exit(f"{name} changed after the set was sealed")
    log = a.folder / "RUN-STARTED.json"
    started = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")
    with open(log, "x") as f:  # fails if a run was already started
        json.dump({"reader_commit": commit, "started_at_utc": started}, f)

    data = (a.folder / "set.csv").read_bytes()
    cases = load_cases(data)
    groups = [r["group"] for r in csv.DictReader(io.StringIO((a.folder / "groups.csv").read_text()))]
    stdin = "".join(f"{c.input}\n" for c in cases)
    result = {}
    for reader, command in {
        "app_reader": ["node", "scripts/benchmark/app-names.mjs"],
        "exact_names_baseline": [sys.executable, "-B", "scripts/benchmark/baseline.py", "--lists", str(a.lists)],
    }.items():
        out = subprocess.run(command, input=stdin, stdout=subprocess.PIPE, encoding="utf-8", check=True, timeout=300, cwd=REPO).stdout
        (a.folder / f"answers-{reader}.jsonl").write_text(out)
        answers = parse_predictions(cases, out)
        result[reader] = summary(cases, answers)
        for g in sorted(set(groups)):
            keep = [i for i, x in enumerate(groups) if x == g]
            result[reader].setdefault("by_group", {})[g] = summary([cases[i] for i in keep], [answers[i] for i in keep])
    report = {
        "set": "100 real shop titles (kept outside the repo)", "set_sha256": hashlib.sha256(data).hexdigest(), "reader_commit": commit,
        "run_started_at_utc": started, "runs": 1,
        "answers_written_by": "AI labels: two AI labelers who worked apart and a third AI that settled the rest. No botanist checked them.",
        "names_file_sha256": sha(a.lists), "reader_files_sha256": {f: sha(REPO / f) for f in READER_PATHS},
        "code_sha256": {f: sha(HERE.parent / f) for f in manifest["code_sha256"]}, **result}
    a.out.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
    os.chmod(log, 0o444)
    print(json.dumps({k: {x: report[k][x] for x in ("right", "wrong", "cant_tell", "same_species")} for k in result}, indent=2))


if __name__ == "__main__":
    main()
