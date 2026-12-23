"""Extra: does every row's printed line (listed_as) appear in its source text? Letters+digits only, so line breaks don't matter."""
import json, re, glob, os, unicodedata, csv, io
HERE = os.path.dirname(os.path.abspath(__file__)); B = json.load(open(os.path.expanduser("~/Hackathons/_worktrees/cracklehacks--ck7/public-data/live/bundle.json")))
K = lambda s: re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFKD", s.replace("×", "x")).lower())
meta = {m["url"]: m for m in (json.load(open(p)) for p in glob.glob(HERE + "/raw/*.json"))}
T = {u: K(re.sub(r"\[page \d+\]", "", open(f"{HERE}/text/{m['key']}.txt").read())) for u, m in meta.items()}
name = {t["usda_symbol"]: t for t in B["taxa"]}
G = {}
for e in B["entries"]: G.setdefault((e["state"], e["list_name"]), []).append(e)
tot = miss = qmiss = 0
for i, (k, rows) in enumerate(sorted(G.items()), 1):
    bad = [e for e in rows if K(e["listed_as"]) not in T[e["source_url"]]]; tot += len(rows); miss += len(bad)
    # softer: genus + epithet of either name present
    def soft(e):
        for nm in (e["listed_as"], name[e["usda_symbol"]]["accepted_name"]):
            w = re.findall(r"[A-Za-z][a-z-]+", nm)
            if len(w) > 1 and K(w[0] + w[1]) in T[e["source_url"]]: return True
        return False
    hard = [e for e in bad if not soft(e)]
    q = {e["sale_quote"] for e in rows if e.get("sale_quote")}; qb = [x for x in q if K(x) not in T[rows[0]["source_url"]]]
    if bad or qb: print(f"#{i} {k[0]} {k[1][:50]}: {len(rows)-len(bad)}/{len(rows)} exact; not even loosely: {len(hard)} {[(e['listed_as'][:60], name[e['usda_symbol']]['accepted_name']) for e in (hard or bad)[:4]]}" + (f"  QUOTE NOT IN SOURCE: {[x[:120] for x in qb]}" if qb else ""))
print(tot, "rows,", tot - miss, "exact")
