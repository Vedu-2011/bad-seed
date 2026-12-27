"""T3 of docs/checks/untested-plan.md: the paste box and the extension on set 2, once each. Prints and saves counts only, never a title or a miss."""
import hashlib, json, re, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
sys.path[:0] = [str(ROOT / "scripts/checks"), str(ROOT / "scripts/benchmark")]
from plants import DATA, Usda, sci_name
from score import load_cases, parse_predictions, score
import csv, io

SET2 = DATA / "tests/sealed-v2"
SHA = dict(titles="c80f8fab5e4d4763f981d384d6b6fc0747f0391b8ae8d989611527fb5e542dc7", answers="6effefe890a241e34441cb55c16d2f313c7a2324179406efdf398a498d8ea0b0")
READERS = dict(paste_box="scripts/benchmark/app-names.mjs", extension="scripts/ext-names.mjs")
LIVE = "1b6f9b6"
OUT = ROOT / "docs/checks/runs/set2.json"


def join(titles, answers):
    """The scorer's one-file layout, made in memory: input, accepted_name."""
    t = list(csv.DictReader(io.StringIO(titles.decode("utf-8-sig"))))
    a = {r["id"]: r["accepted_name"] for r in csv.DictReader(io.StringIO(answers.decode("utf-8-sig")))}
    if len(a) != len(t) or {r["id"] for r in t} != set(a):
        raise SystemExit("The titles and the answers don't line up")
    out = io.StringIO()
    w = csv.writer(out)
    w.writerow(["input", "accepted_name"])
    w.writerows([r["input"], a[r["id"]]] for r in t)
    return out.getvalue().encode()


def count(cases, predictions, usda):
    s = score(cases, predictions)
    if s["missed_resolvable"] + s["correct_abstentions"] != s["cant_tell"]:
        raise SystemExit("The scorer's counts don't add up")
    same = 0
    for c, p in zip(cases, predictions):
        if p and c.accepted_name and p.lower() != c.accepted_name.lower():
            a, b = usda.accept(p) or sci_name(p), usda.accept(c.accepted_name) or sci_name(c.accepted_name)
            same += bool(a and a == b)
    named = s["right"] + s["wrong"]
    out = dict(titles=s["total"], one_plant=s["expected_resolvable"], right=s["right"], wrong=s["wrong"], cant_tell=s["cant_tell"], no_plant_and_said_so=s["correct_abstentions"],
               same_plant_other_name=same, different_plant=s["wrong"] - same, named=named)
    out["passed"] = out["right"] >= 45 and out["different_plant"] * 10 <= named
    return out


def seen_before(titles):
    """How many titles are already written, word for word, in this repo's code and tests. A short title can be there just because it is a plant's name, so long ones are counted apart."""
    files = subprocess.run(["git", "ls-files", "-z", "lib", "app", "components", "extension", "scripts", "tests"], cwd=ROOT, capture_output=True, check=True).stdout.decode().split("\0")
    text = "\n".join((ROOT / f).read_bytes().decode("utf-8", "ignore").lower() for f in files if f and (ROOT / f).is_file())
    hits = [t for t in titles if re.search(r"(?<!\w)" + re.escape(t.lower()) + r"(?!\w)", text)]
    return dict(any=len(hits), of_four_words_or_more=sum(len(t.split()) > 3 for t in hits))


def main():
    if OUT.exists():
        raise SystemExit("Set 2 has already been used. It runs once.")
    changed = subprocess.run(["git", "diff", "--name-only", LIVE, "--", "lib", "public-data", *READERS.values()], cwd=ROOT, capture_output=True, text=True, check=True).stdout
    if changed:
        raise SystemExit(f"The readers aren't the live version: {changed}")
    raw = {k: (SET2 / f"{k}.csv").read_bytes() for k in SHA}
    if any(hashlib.sha256(raw[k]).hexdigest() != SHA[k] for k in SHA):
        raise SystemExit("Set 2 isn't the sealed one")
    cases, usda = load_cases(join(raw["titles"], raw["answers"])), Usda()
    seen = seen_before([c.input for c in cases])
    out = dict(reader_commit=LIVE, titles_sha256=SHA["titles"], answers_sha256=SHA["answers"], titles_already_in_the_repo=seen)
    for name, script in READERS.items():
        # Errors are kept off the screen, because they could show a title.
        p = subprocess.run(["node", script], cwd=ROOT, input="".join(c.input + "\n" for c in cases), capture_output=True, encoding="utf-8", timeout=600)
        if p.returncode:
            raise SystemExit(f"{name} stopped before it gave a score")
        out[name] = count(cases, parse_predictions(cases, p.stdout), usda)
    OUT.write_text(json.dumps(out, indent=1) + "\n")
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    main()
