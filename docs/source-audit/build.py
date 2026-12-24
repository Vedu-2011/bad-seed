"""Writes results.json and ../SOURCE-AUDIT.md from sample.json, the fetch records and the verdicts below (read by hand, list by list).
Run: python3 -I docs/source-audit/build.py"""
import json, os, glob, collections
H = os.path.dirname(os.path.abspath(__file__)); RAW = os.path.expanduser("~/Hackathons/_data/cracklehacks/source-audit/raw/")
S = json.load(open(H + "/sample.json")); META = {m["url"]: m for m in map(lambda p: json.load(open(p)), glob.glob(RAW + "*.json"))}
FAIL = {
 (7, "PHAU7"): "The list names only Phragmites australis subsp. altissimus. Our row covers every common reed.",
 (60, "PHAU7"): "The list prints Phragmites australis subsp. australis. Our row says the whole species.",
 (67, "CIRE3"): "The list names only Citrus reticulata var. unshu. Our row covers every Citrus reticulata.",
}
GRP = "The rule names a group, not this plant. Our row's own note says so."
MT = "The common name is on the page. No scientific name is printed there."
CANT = {(4, "SOTE3"): GRP, (4, "ECRI"): GRP, (4, "CECA5"): GRP, (12, "LOBE"): GRP,
 **{(42, s): MT for s in ("TAMAR2", "BUUM", "CHJU", "VEDU")}, (79, "CENI2"): "The page prints “black” knapweed. No scientific name is printed there."}
REF = {(n, s) for n, ss in {19: "SEIN10 LYMI SABI9 EUTE10", 46: "AEGIN MIPE2 GAOF ORLO3 PRSE5", 64: "PRRU4 SEMA15 SPER", 78: "ALECT2 MOPA8 PRCA11 EUTE10 OPAU10"}.items() for s in ss.split()}
# Date seen on the source where our data says "not printed", or a remark. Everything else is "same" or "none on the page".
DATE = {
 1: ("older", "Page history ends “am 10/28/83”. Ours: not printed"), 23: ("differs", "Section prints (3-15-22), file prints 7-1-26. Ours: not printed"),
 4: ("older", "Page head “Revised: December, 2014”. Ours: not printed"),
 35: ("older", "Page shows an order dated 5-20-2026 about future additions. Ours: not printed"),
 53: ("none", "No list date. The law passed January 8, 2026"),
}
FIX = {6: "3", 7: "6", 22: "11", 23: "13", 33: "9, 10", 38: "6, 10", 42: "12", 60: "6", 62: "5", 63: "6", 67: "4, 10", 71: "14", 72: "14", 75: "7", 79: "12", 81: "2, 5", 84: "8"}
# Fix 1: rows that were read from the source but have no row in the app (dropped.py, dropped-app.mjs).
GONE = collections.Counter((d["state"], d["list_name"]) for d in json.load(open(H + "/dropped.json")) if not d["covered"])
rows, tally, dates = [], collections.Counter(), collections.Counter()
for L in S:
    n = L["n"]; m = [META[u] for u in L["urls"]]; out = []
    for r in L["sample"]:
        k = (n, r["usda_symbol"])
        v, why = ("fail", FAIL[k]) if k in FAIL else ("cant_check", CANT[k]) if k in CANT else ("pass", "Named by reference: the page takes in the federal list (7 CFR 360.200), and the plant is on it." if k in REF else "")
        tally[v] += 1; tally["by_reference"] += k in REF
        out.append({"usda_symbol": r["usda_symbol"], "listed_as": r["listed_as"], "source_url": r["source_url"], "result": v, **({"why": why} if why else {})})
    ds, dt = DATE.get(n, ("none", "none on the page") if L["as_of"] == ["not printed"] else ("same", ", ".join(L["as_of"])))
    dates[ds] += 1; c = collections.Counter(x["result"] for x in out)
    rows.append({"n": n, "state": L["state"], "list_name": L["list_name"], "rows_in_data": L["rows_in_data"], "urls": L["urls"], "http_status": sorted({x["status"] for x in m}), "opened": min(x["opened"] for x in m),
                 "date_in_data": L["as_of"], "date_check": ds, "date_note": dt, "list_result": "fail" if c["fail"] else "pass", "sample": out})
assert len({(n, s) for n, s in list(FAIL) + list(CANT)} | REF) == sum(tally[k] for k in ("fail", "cant_check", "by_reference"))
json.dump(rows, open(H + "/results.json", "w"), indent=1, ensure_ascii=False)
nf = sum(r["list_result"] == "fail" for r in rows); st = collections.Counter(s for r in rows for s in r["http_status"])
summary = dict(lists=len(rows), rows=sum(r["rows_in_data"] for r in rows), urls=len({u for r in rows for u in r["urls"]}), sample=sum(len(r["sample"]) for r in rows), list_pass=len(rows) - nf, list_fail=nf, http=dict(st), tally=dict(tally), dates=dict(dates))
print(summary, "| missing", sum(GONE.values()), "in", len(GONE), "lists")
W = {"same": "same", "none": "none", "older": "see note", "differs": "FIX"}
tb = ["| # | State | List | Rows | Missing | Link | Date in our data | Date check | 5-row check | Result | Fix |", "|--:|---|---|--:|--:|---|---|---|---|---|---|"]
for r in rows:
    c = collections.Counter(x["result"] for x in r["sample"]); ref = sum("reference" in x.get("why", "") for x in r["sample"])
    chk = f"{c['pass']} pass" + (f" ({ref} by reference)" if ref else "") + (f", {c['fail']} fail" if c["fail"] else "") + (f", {c['cant_check']} can't check" if c["cant_check"] else "")
    link = f"[{r['http_status'][0]}]({r['urls'][0].replace(' ', '%20')})" + (f" + {len(r['urls'])-1} more" if len(r["urls"]) > 1 else "")
    d = W[r["date_check"]] + (f": {r['date_note']}" if r["n"] in DATE else "")
    tb.append(f"| {r['n']} | {r['state']} | {r['list_name'].replace('|', '/')} | {r['rows_in_data']} | {GONE[(r['state'], r['list_name'])] or ''} | {link} | {', '.join(r['date_in_data'])} | {d} | {chk} | {'**FAIL**' if c['fail'] else 'pass'} | {', '.join(filter(None, ['1' if GONE[(r['state'], r['list_name'])] else '', FIX.get(r['n'], '')]))} |")
rowsof = lambda v: [f"| {r['n']} {r['state']} | {x['usda_symbol']} | {x['listed_as'][:90]} | {x['why']} |" for r in rows for x in r["sample"] if x["result"] == v]
hd = ["| List | Plant code | What our row prints | Why |", "|---|---|---|---|"]
t = open(H + "/head.md").read()
for k, v in {"TABLE": "\n".join(tb), "FAILS": "\n".join(hd + rowsof("fail")), "CANTS": "\n".join(hd + rowsof("cant_check"))}.items(): t = t.replace("{{" + k + "}}", v)
open(H + "/../SOURCE-AUDIT.md", "w").write(t)
