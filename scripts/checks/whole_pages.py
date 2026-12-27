"""T5 of docs/checks/untested-plan.md: the extension's page reader on the saved shop pages of the second shop check. No shop, address or listing number is printed or saved."""
import collections, hashlib, json, random, re, subprocess, sys
from pathlib import Path
from urllib.parse import urlsplit
ROOT = Path(__file__).resolve().parents[2]
sys.path[:0] = [str(ROOT / "scripts/checks"), str(ROOT / "scripts/benchmark")]
from plants import DATA, Usda, sci_name, species
from ranges import wilson

AUDIT, SEED, DRAWS = DATA / "audit-300", 20261227, 10_000
OUT = ROOT / "docs/checks/runs/whole-pages.json"


def saved(url):
    s = urlsplit(url)
    slug = re.sub(r"[^A-Za-z0-9._-]+", "_", (s.path + ("_" + s.query if s.query else "")).strip("/"))[:110] or "home"
    return AUDIT / "pages" / s.netloc / f"{slug}.{hashlib.sha1(url.encode()).hexdigest()[:8]}"


def counted():
    """The 192 listings in the count, with the outcomes fixed after the review."""
    fixes = json.loads((AUDIT / "out/final.json").read_text())
    rows = [r for r in json.loads((AUDIT / "out/judged.json").read_text()) if not r["left_out"]]
    return [r | (fixes.get(r["id"]) if isinstance(fixes.get(r["id"]), dict) else {}) for r in rows]


def redraw(groups):
    rng, items = random.Random(SEED), list(groups.values())
    rates = sorted(sum(k for k, _ in p) / sum(n for _, n in p) for p in ([rng.choice(items) for _ in items] for _ in range(DRAWS)))
    return [round(100 * rates[int(DRAWS * q)], 1) for q in (0.025, 0.975)]


def tally(rows, answers, usda):
    same_species = lambda name: species(usda.accept(name) or sci_name(name) or name.lower())
    out, shops, wrong, where = collections.Counter(), collections.defaultdict(lambda: (0, 0)), collections.Counter(), collections.Counter()
    for r, a in zip(rows, answers, strict=True):
        got = a["accepted_name"]
        ok = got is not None and same_species(got) == same_species(r["species"])
        out["right" if ok else "different_plant" if got else "cant_tell"] += 1
        out["no_card"] += not a["card"]
        k, n = shops[r["host"].removeprefix("www.")]
        shops[r["host"].removeprefix("www.")] = (k + ok, n + 1)
        if ok:
            where[a["from"]] += 1
        elif got:
            wrong[(r["species"], got)] += 1
    n, named = len(rows), out["right"] + out["different_plant"]
    return dict(pages=n, shops=len(shops), right=out["right"], different_plant=out["different_plant"], cant_tell=out["cant_tell"], no_card=out["no_card"], named=named,
                right_read_from=dict(sorted(where.items())), right_95=wilson(out["right"], n), right_95_whole_shops=redraw(shops),
                different_of_named_95=wilson(out["different_plant"], named) if named else None,
                passed=out["right"] * 2 >= n and out["different_plant"] * 20 <= named,
                different_plants=[dict(on_the_page=a, extension_said=b, pages=c) for (a, b), c in sorted(wrong.items())])


def biggest_shop(rows, answers, usda):
    """Added after I saw the result: how much of it is the one shop that holds most of the pages."""
    name = collections.Counter(r["host"].removeprefix("www.") for r in rows).most_common(1)[0][0]
    part = lambda keep: tally(*zip(*[(r, a) for r, a in zip(rows, answers) if (r["host"].removeprefix("www.") == name) == keep]), usda)
    return {k: {x: t[x] for x in ("pages", "right", "different_plant", "cant_tell")} for k, t in (("biggest_shop", part(True)), ("other_shops", part(False)))}


def main():
    rows = counted()
    if len(rows) != 192:
        raise SystemExit(f"Expected 192 counted listings, got {len(rows)}")
    files = [saved(r["url"]) for r in rows]
    missing = sum(not f.is_file() for f in files)
    if missing:
        raise SystemExit(f"{missing} saved pages are missing")
    p = subprocess.run(["node", "scripts/checks/read-pages.mjs"], cwd=ROOT, input="\n".join(map(str, files)), capture_output=True, encoding="utf-8", timeout=900)
    if p.returncode:
        raise SystemExit("The page reader stopped:\n" + p.stderr[-800:])
    answers, usda = [json.loads(line) for line in p.stdout.splitlines()], Usda()
    out = tally(rows, answers, usda) | dict(after_the_fact=biggest_shop(rows, answers, usda))
    OUT.write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n")
    print(json.dumps(out, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main()
