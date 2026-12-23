import json, re, sys, os, unicodedata
HERE = os.path.dirname(os.path.abspath(__file__)); R = os.path.expanduser("~/Hackathons/_worktrees/cracklehacks--ck7")
S = json.load(open(R + "/docs/source-audit/sample.json")); a, b = int(sys.argv[1]), int(sys.argv[2])
import glob
meta = {m["url"]: m for m in (json.load(open(p)) for p in glob.glob(HERE + "/raw/*.json"))}
X = {}
for r in json.load(open(os.path.expanduser("~/Hackathons/_data/cracklehacks/lists/out/v2/lists.json"))): X.setdefault((r["state"], r.get("source_entry") or r["scientific_name"]), []).append(r)
MON = r"(?:Jan|Feb|Mar|Apr|May|June?|July?|Aug|Sept?|Oct|Nov|Dec)[a-z]*\.?"
DATE = re.compile(rf"(?i)\b{MON}\s+\d{{0,2}},?\s*(?:19|20)\d\d|\b\d{{1,2}}[/-]\d{{1,2}}[/-](?:\d{{4}}|\d\d)\b|\b\d{{1,2}}\s+{MON}\s+(?:19|20)\d\d")
KEY = re.compile(r"(?i)\b(class|category|categor|tier|prohibited|restricted|regulated|noxious|list [abc]\b|priority \d|rank|severe|significant|watch|alert|quarantine|invasive|primary|secondary|section|part|high|medium|low|moderate|limited|threat)\b")
n = lambda s: re.sub(r"\s+", " ", unicodedata.normalize("NFKC", s).replace("×", "x").replace("‐", "-").replace("’", "'")).lower()
for L in S[a - 1:b]:
    print("\n" + "=" * 100); print(f"#{L['n']} {L['state']} | {L['list_name']} | rows {L['rows_in_data']} | as_of {L['as_of']} read {L['read_on']} | {L['legal_effect']}")
    T = {}
    for u in L["urls"]:
        m = meta[u]; t = open(f"{HERE}/text/{m['key']}.txt").read(); T[u] = t.splitlines()
        if len(L["urls"]) > 3 and u not in {r["source_url"] for r in L["sample"]}: continue
        ds = list(dict.fromkeys(re.sub(r"\s+", " ", x) for x in DATE.findall(t)))
        print(f"  URL {m['status']} {u}\n   final={m['final_url'] if m['final_url'] != u else 'same'} last-mod={m['last_modified']} key={m['key']} chars={len(t)}\n   dates: {ds[:8]} … {ds[-4:] if len(ds) > 8 else ''} | {re.findall(r'^.pdf meta.*', t)[:1]}")
        print("   HEAD:", re.sub(r"\s+", " ", t[:450]))
    for r in L["sample"]:
        lines = T[r["source_url"]]; low = [n(x) for x in lines]
        ex = X.get((L["state"], r["listed_as"]), []); cl = [(e.get("list_class"), e.get("scientific_name")) for e in ex if e["list_name"] == L["list_name"]]
        print(f"\n  * {r['usda_symbol']} = {r['usda_name']} ({', '.join(r['usda_common'] or [])}) | listed_as: {r['listed_as'][:230]!r} | {r['legal_effect']} | class {cl[:2]} | limits {r.get('limits')} {'VARIETY' if r.get('variety_only') else ''} {('QUOTE ' + r['sale_quote'][:260]) if r.get('sale_quote') else ''}")
        hit = []; how = ""
        w = re.findall(r"[a-z][a-z-]+", n(r["listed_as"])); uw = re.findall(r"[a-z][a-z-]+", n(r["usda_name"] or ""))
        tries = [("binomial", " ".join(uw[:2])), ("listed 2 words", " ".join(w[:2])), ("listed 1st+2nd any", None), ("epithet", uw[1] if len(uw) > 1 else uw[0]), ("genus", uw[0]), ("common", n((r["usda_common"] or ["zzzz"])[0]))]
        for how, q in tries:
            if q is None: hit = [i for i, x in enumerate(low) if len(w) > 1 and w[0] in x and w[1] in x]
            else: hit = [i for i, x in enumerate(low) if q in x]
            if hit: break
        if not hit: print("     !! NOT FOUND"); continue
        for i in hit[:2]:
            h = next((lines[j].strip()[:140] for j in range(i, -1, -1) if KEY.search(lines[j]) and len(lines[j].strip()) < 160 and j < i - 1), "")
            print(f"     [{how} x{len(hit)}] L{i} head<{h}>"); print("       " + " ⏎ ".join(re.sub(r"\s+", " ", x).strip()[:260] for x in lines[max(0, i - 1):i + 3]))
