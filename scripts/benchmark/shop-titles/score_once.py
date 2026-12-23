"""Score the paste box's reader, the extension's reader and two exact-name matchers, one time each, on the 100 real shop titles kept outside this repo.

    python3 -B scripts/benchmark/shop-titles/score_once.py PRIVATE_FOLDER --lists LISTS_JSON

manifest.json pins the titles, the answers, this code, the baseline's names file and the reader's frozen commit. It stops if any of them
differ, or if a run was already started or saved. If a run stops partway, --resume finishes it from the saved answers. Every reader answer goes to the private folder. public/benchmark/shop-titles.json gets counts only."""
import argparse, csv, datetime, hashlib, io, json, math, os, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[2]
sys.path.insert(0, str(HERE.parent))
from baseline import key  # noqa: E402
from score import Case, load_cases, parse_predictions, score  # noqa: E402

READER_PATHS = ["lib", "public-data", "scripts/benchmark/app-names.mjs", "scripts/ext-names.mjs"]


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
MADE_UP = ["Berberis thunbergii", "Ceramic pot, 8 in", "Spurge, Myrtle", "Abelia × grandiflora ‘Rosé’™ (2.5\" pot) \u2028 – 50% off!", "=Hedera, \"x\" & <b>", "🌿", "rose, " * 200 + "rose"]


def run(command, titles, tries=6):
    """One reader over all titles, and how many tries it took. Only a crash or a hang, which gives no usable answers, is tried again."""
    why = ""
    for n in range(1, tries + 1):
        try:
            done = subprocess.run(command, input="".join(f"{t}\n" for t in titles), stdout=subprocess.PIPE, stderr=subprocess.PIPE, encoding="utf-8", timeout=600, cwd=REPO)
        except subprocess.TimeoutExpired:
            why = "took too long"
        else:
            if done.returncode == 0 and done.stdout.count("\n") == len(titles):
                return done.stdout, n
            why = f"exit {done.returncode}, {done.stdout.count(chr(10))} answers"
        print(f"{Path(command[2] if command[1] == "-B" else command[1]).name}: {why} (try {n})", file=sys.stderr)
    raise RuntimeError(f"{Path(command[2] if command[1] == "-B" else command[1]).name} gave no usable answers: {why}")


def git(*args):
    return subprocess.run(["git", *args], cwd=REPO, check=True, stdout=subprocess.PIPE, text=True).stdout.strip()


def main():
    p = argparse.ArgumentParser()
    p.add_argument("folder", type=Path)
    p.add_argument("--lists", type=Path, required=True)
    p.add_argument("--resume", action="store_true", help="finish a run that stopped: answers already saved are used as they are, never asked for again")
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
    if git("diff", "--name-only", commit, "--", *READER_PATHS):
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
    trial = [*MADE_UP, *(c.input for c in load_cases((HERE.parent / "dev.csv").read_bytes()))]
    for command in readers.values():
        made_up = [Case(t, None) for t in trial]
        summary(made_up, parse_predictions(made_up, run(command, trial)[0]))
    if [json.loads(x)["asks"] for x in run(PAGE_ASKS, trial)[0].splitlines()][:3] != [False, False, True]:
        sys.exit("page-asks.mjs no longer sees the page's own question")
    known = {key(t["accepted_name"]) for t in json.loads((REPO / "public-data/live/bundle.json").read_text())["taxa"]}
    known |= {key(t[1]) for t in json.loads((REPO / "public-data/live/names_other.json").read_text())}
    head = git("rev-parse", "HEAD")
    reader_files = {f: git("rev-parse", f"{commit}:{f}") for f in READER_PATHS}

    log = folder / "RUN-STARTED.json"
    if a.resume:
        begun = json.loads(log.read_text())
        if begun["reader_commit"] != commit:
            sys.exit("The run that stopped was on another reader commit")
    else:
        begun = {"reader_commit": commit, "started_at_utc": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")}
        with open(log, "x") as f:  # fails if a run was already started
            json.dump(begun, f)

    raw, tries = {}, {}
    for reader, command in {**readers, "page_asks": PAGE_ASKS}.items():
        saved = folder / f"answers-{reader}.json"
        if not saved.exists():
            text, n = run(command, [c.input for c in cases])
            part = saved.with_suffix(".part")
            part.write_text(json.dumps({"tries": n, "output": text}))
            part.rename(saved)
        done = json.loads(saved.read_text())
        raw[reader], tries[reader] = done["output"], done["tries"]
    page = [json.loads(x) for x in raw.pop("page_asks").splitlines()]
    asks = [x["asks"] for x in page]
    if len(asks) != len(cases):
        raise RuntimeError("page-asks.mjs did not answer for every title")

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
    # The page checks each part of these as its own plant, so there is no single answer to score.
    result["app_reader"]["titles_split_into_several_items_counted_as_cant_tell"] = sum(x["items"] > 1 and not x["asks"] for x in page)
    result["app_reader"]["if_asking_did_not_count_as_cant_tell"] = {k: score(cases, without)[k] for k in ("right", "wrong", "cant_tell")}
    report = {
        "set": "100 real shop titles (kept outside the repo)", "set_sha256": hashlib.sha256(data).hexdigest(), "reader_commit": commit,
        "scored_at_commit": head, "run_started_at_utc": begun["started_at_utc"],
        "finished_after_a_stop": a.resume, "tries_since_the_last_start": tries,
        "answers_written_by": "AI labels: two AI labelers who worked apart and a third AI that settled the rest. No botanist checked them.",
        "titles_that_name_no_single_plant": sum(1 for c in cases if not c.accepted_name),
        "titles_whose_plant_is_not_in_the_apps_names": sum(1 for c in cases if c.accepted_name and key(c.accepted_name) not in known),
        "names_file_sha256": manifest["names_file_sha256"], "reader_files_git_hash": reader_files,
        "code_sha256": manifest["code_sha256"], **result}
    part = folder / "result.part"
    part.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
    os.replace(part, out)
    print(json.dumps({k: {x: result[k][x] for x in ("right", "wrong", "cant_tell", "same_species")} for k in result}, indent=2))


if __name__ == "__main__":
    main()
