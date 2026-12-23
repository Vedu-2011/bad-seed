"""Counts the shop audit's confirmed pages per shop, letters only (Shop A to F), and how many finds were in stock, for /audit.
usage: python3 scripts/audit-by-shop.py <the audit's out folder> > public/data/audit-by-shop.json
The folder isn't in this repo because its files name the shops."""
import collections as C, csv, hashlib, json, os, re, sys
out = sys.argv[1]
rows = [json.loads(line) for line in open(f"{out}/law_listed_checked.jsonl")]
pages = list(csv.DictReader(open(f"{out}/page-read.csv")))
public = json.load(open(f"{out}/audit-public.json"))
# Which letter is which seller: the listing totals say it, and every open page's title has to be at the shop it names.
total = C.Counter(r["seller"] for r in rows)
by_total = {s["law_listed_listings"]: s["shop"] for s in public["shops"]}
assert len(by_total) == len(public["shops"]), "two shops have the same total"
titles = {(by_total[total[r["seller"]]], r["title"]) for r in rows if r["page_name_check"] == "confirmed"}
for p in pages: assert (p["shop"], p["title"]) in titles, "an open page isn't at the shop its letter says"
named = C.Counter(by_total[total[r["seller"]]] for r in rows if r["page_name_check"] == "confirmed")
found = C.Counter(shop for shop, _ in {(p["shop"], p["row"]) for p in pages if p["outcome"] == "sale_banned"})
# Was each find in stock on the saved page? The product's own schema.org offers say it; a page without them has "available" flags.
def in_stock(url):
    page = open(os.path.join(out, "..", "cache", "pages", hashlib.sha256(url.encode()).hexdigest()[:24] + ".bin"), errors="replace").read()
    offers = re.findall(r"schema\.org/(\w+Stock|PreOrder|BackOrder|Discontinued|SoldOut)\b", page)
    flags = re.findall(r'"available":\s*(true|false)', page)
    assert offers or flags, "a page that doesn't say whether it's in stock"
    return "InStock" in offers if offers else "true" in flags
url = {(by_total[total[r["seller"]]], r["title"]): r["url"] for r in rows if r["page_name_check"] == "confirmed"}
stocked = C.Counter(shop for shop, title in {(p["shop"], p["title"]) for p in pages if p["outcome"] == "sale_banned"} if in_stock(url[shop, title]))
print(json.dumps({"read_date": public["read_date"], "shops": [{"shop": s["shop"], "page_confirms_species": named[s["shop"]], "open_and_sale_ban_in_force": found[s["shop"]], "of_those_in_stock": stocked[s["shop"]]} for s in public["shops"]]}, indent=1))
