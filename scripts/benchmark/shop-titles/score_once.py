"""Score the paste box's reader, the extension's reader and two exact-name matchers, one time each, on the 100 real shop titles kept outside this repo.

    python3 -B scripts/benchmark/shop-titles/score_once.py PRIVATE_FOLDER --lists LISTS_JSON

manifest.json pins the titles, the answers, this code, the baseline's names file and the reader's frozen commit. It stops if any of them
differ, or if a run was already started or saved. Every reader answer goes to the private folder. public/benchmark/shop-titles.json gets counts only."""
import argparse, csv, datetime, hashlib, io, json, math, os, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[2]
sys.path.insert(0, str(HERE.parent))
from baseline import key  # noqa: E402
from score import Case, load_cases, parse_predictions, score  # noqa: E402

READER_PATHS = ["lib/clean.ts", "lib/match.ts", "lib/title.ts", "lib/pagename.ts", "scripts/benchmark/app-names.mjs", "scripts/ext-names.mjs", "public-data/live/bundle.json", "public-data/live/names_other.json"]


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


PAGE_ASKS = ["node", "scripts/benchmark/shop-titles/page-asks.mjs"]
MADE_UP = ["Berberis thunbergii", "Ceramic pot, 8 in", "Spurge, Myrtle"]


def run(command, titles, tries=6):
    """One reader over all titles. A crash gives no answers, so it is tried again. A run that finishes is never repeated."""
    for n in range(tries):
        done = subprocess.run(command, input="".join(f"{t}\n" for t in titles), stdout=subprocess.PIPE, stderr=subprocess.PIPE, encoding="utf-8", timeout=600, cwd=REPO)
        if done.returncode == 0 and len(done.stdout.splitlines()) >= len(titles):
            return done.stdout
        print(f"{command[1]} crashed (try {n + 1})", file=sys.stderr)
    raise RuntimeError(f"{command[1]} kept crashing: {done.stderr[-400:]}")


def git(*args):
    return subprocess.run(["git", *args], cwd=REPO, check=True, stdout=subprocess.PIPE, text=True).stdout.strip()


def main():
    p = argparse.ArgumentParser()
    p.add_argument("folder", type=Path)
    p.add_argument("--lists", type=Path, required=True)
    a = p.parse_args()
    folder, lists, out = a.folder.resolve(), a.lists.resolve(), REPO / "public/benchmark/shop-titles.json"
    manifest = json.loads((HERE / "manifest.json").read_text())

    # Everything that can fail is checked before the run is marked as started.
    if out.exists() or git("log", "--all", "--format=%h", "--", str(out.relative_to(REPO))):
        sys.exit("A result was already saved")
    if not manifest.get("reader_commit"):
        sys.exit("manifest.json doesn't name the frozen reader commit yet")
    if git("status", "--porcelain", "--", str(HERE)):
        sys.exit("Commit this folder before the run")
    for name, want in manifest["private_files_sha256"].items():
        if sha(folder / name) != want:
            sys.exit(f"{name} is not the file that was sealed")
    for name, want in manifest["code_sha256"].items():
        if sha(HERE.parent / name) != want:
            sys.exit(f"{name} changed after the set was sealed")
    if sha(lists) != manifest["names_file_sha256"]:
        sys.exit("The baseline's names file is not the sealed one")
    commit = git("rev-parse", "--verify", manifest["reader_commit"] + "^{commit}")
    if git("diff", "--name-only", commit, "--", "lib", "public-data", "scripts/benchmark/app-names.mjs", "scripts/ext-names.mjs"):
        sys.exit("The reader's files here are not the ones in the frozen commit")
    data = (folder / "set.csv").read_bytes()
    cases, titles = load_cases(data), json.loads((folder / "titles.json").read_text())
    groups = list(csv.DictReader(io.StringIO((folder / "groups.csv").read_text())))
    if [(t["id"], t["title"], t["group"]) for t in titles] != [(g["id"], c.input, g["group"]) for c, g in zip(cases, groups)] or not len(cases) == len(groups) == 100:
        sys.exit("The titles, answers and groups don't line up")
    groups = [g["group"] for g in groups]
    readers = {
        "app_reader": ["node", "scripts/benchmark/app-names.mjs"],
        "extension_reader": ["node", "scripts/ext-names.mjs"],
        "exact_names_baseline": [sys.executable, "-B", "scripts/benchmark/baseline.py", "--lists", str(lists)],
        "exact_names_with_the_apps_names": [sys.executable, "-B", "scripts/benchmark/shop-titles/exact_same_names.py"],
    }
    made_up = [Case(t, None) for t in MADE_UP]
    for command in readers.values():
        summary(made_up, parse_predictions(made_up, run(command, MADE_UP)))
    if [json.loads(x) for x in run(PAGE_ASKS, MADE_UP).splitlines()] != [False, False, True]:
        sys.exit("page-asks.mjs no longer sees the page's own question")

    log = folder / "RUN-STARTED.json"
    started = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")
    with open(log, "x") as f:  # fails if a run was already started
        json.dump({"reader_commit": commit, "started_at_utc": started}, f)

    raw = {}
    for reader, command in readers.items():
        raw[reader] = run(command, [c.input for c in cases])
        (folder / f"answers-{reader}.jsonl").write_text(raw[reader])
    asked_text = run(PAGE_ASKS, [c.input for c in cases])
    (folder / "answers-page-asks.jsonl").write_text(asked_text)
    asks = [json.loads(x) for x in asked_text.splitlines()]

    answers = {reader: parse_predictions(cases, text) for reader, text in raw.items()}
    without = answers["app_reader"]
    # The page asks instead of naming a plant when a title reads two ways, so those titles count as "Can't tell".
    answers["app_reader"] = [None if ask else x for ask, x in zip(asks, without)]
    result = {}
    for reader, got in answers.items():
        result[reader] = summary(cases, got)
        result[reader]["by_group"] = {}
        for g in sorted(set(groups)):
            keep = [i for i, x in enumerate(groups) if x == g]
            result[reader]["by_group"][g] = summary([cases[i] for i in keep], [got[i] for i in keep])
    result["app_reader"]["titles_where_the_page_asks"] = sum(asks)
    result["app_reader"]["if_asking_did_not_count_as_cant_tell"] = {k: score(cases, without)[k] for k in ("right", "wrong", "cant_tell")}
    known = {key(t["accepted_name"]) for t in json.loads((REPO / "public-data/live/bundle.json").read_text())["taxa"]}
    known |= {key(t[1]) for t in json.loads((REPO / "public-data/live/names_other.json").read_text())}
    report = {
        "set": "100 real shop titles (kept outside the repo)", "set_sha256": hashlib.sha256(data).hexdigest(), "reader_commit": commit,
        "scored_at_commit": git("rev-parse", "HEAD"), "run_started_at_utc": started,
        "answers_written_by": "AI labels: two AI labelers who worked apart and a third AI that settled the rest. No botanist checked them.",
        "titles_that_name_no_single_plant": sum(1 for c in cases if not c.accepted_name),
        "titles_whose_plant_is_not_in_the_apps_names": sum(1 for c in cases if c.accepted_name and key(c.accepted_name) not in known),
        "names_file_sha256": sha(lists), "reader_files_sha256": {f: sha(REPO / f) for f in READER_PATHS},
        "code_sha256": manifest["code_sha256"], **result}
    out.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
    os.chmod(log, 0o444)
    print(json.dumps({k: {x: result[k][x] for x in ("right", "wrong", "cant_tell", "same_species")} for k in result}, indent=2))


if __name__ == "__main__":
    main()
