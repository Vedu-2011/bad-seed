# NUMBERS — every number in DEVPOST.md and VIDEO.md, traced to a file

First checked Tue Dec 22 2026 by ck6 against branch `next` @ 98f671e. Rechecked Wed Dec 23 (ck6 085) against `next` @ b1bd488.
App numbers were recomputed by running the app's own code (`lib/data.ts`, `lib/verdict.ts`, `lib/states.ts`) in a throwaway
vitest probe on this commit (probe deleted, not committed). Audit and accuracy numbers come from the files below and match
`~/Hackathons/_data/cracklehacks/audit/FACTS.md` (ck3's registry, rechecked by its `test_facts.py`).
Rule: if a file changes, change the write-up, never the other way round.

## Recount of every number (Dec 23 2026, ck8 720, branch `list-fixes-dec23`; script from ck2 210)
This script counts each number again from the data, then finds it in `docs/story/`, `README.md`, `video/narration.json` and the pages
the app serves, and compares. It exits 1 on a mismatch, or when a claim it knows is
found nowhere. I planted 27 wrong numbers to test it and it caught all 27 (two earlier versions missed seven that reviewers planted).
**Updated Dec 25 2026 (mb2 375)** after joining data-states, audit-300, rigor and cant-tell-pick: it now knows the four new states, the second shop check and its by-shop range, and the split results table. Output below is from `join-dec25`, 0 mismatches.

**Updated Dec 25 2026 (mb1 379)** after the California seed correction on /audit: it now also checks the sentence that gives the old and new California counts and what the total would be
without the 2 seed listings, and those old counts are allowed nowhere else. I planted 3 wrong numbers and it caught all 3. Output below is from `join-fixes`, 0 mismatches.

**Updated Dec 25 2026 (mb2 365)** for the shorter write-up: it now checks each row of the new results table against the data, with the ranges worked out
again, and knows the 200-title scores and /method's score table. The "Where it is used" columns below describe the older, longer write-up; `CLAIMS.md` says where
each number is now. I planted 13 wrong numbers in the new write-up and it caught all 13. Its limits: it only knows the sentences it has a pattern for, and for counts like "6 of 74" and "67 / 15 / 18" it checks that the
group is one of the real ones, so it can't tell when two real ones are swapped. It can't check N15 (private notes), N18 (a cited paper) or N28 (`scripts/benchmark/ranges.py` does those).

**Updated Dec 26 2026 (mb3 030)** for the write-up that opens Results with how often a named plant is wrong: it now checks that opening, the new results table, the three ranges, the 100 earlier titles and the 457 split
against the data. I planted 25 wrong numbers in the new write-up and it caught all 25. The sample output further down is from before this change.

**Updated Dec 27 2026 (af3 090)** after the app started asking before it answers: Results now shows every set of 200 real titles in one table, so the script checks each of its rows, and the fifth set's numbers straight from `scripts/benchmark/confirm-first/result.json` (N37). In the ids, `newest200` is the fourth set.

**Updated Dec 27 2026 (af3 080)** for the write-up that opens Results with the newest 200 titles: it now checks that opening, every row of the names table, the extension's scores and the ranges
against `all-scores.json`. The sample output further down is from before this change.

**Updated Dec 27 2026 (af3 095)** for the write-up with a short Results section and "Full test numbers" at the end: it now checks the headline, each row of the small table, the shop audit paragraph and the plain Claude line.
The 100 earlier titles left the write-up. They are on /method.

**Updated Dec 27 2026 (mb3 098)** after the answer without a yes for a printed scientific name came out: the small Results table now shows what the app does today with the same 200 titles (a recount from `after.json`, not a new score), and the sentence below it gives the scored run.

Run it from the repo root after any change to the data or the write-ups. `TESTS` is the total your own test run printed:

```sh
sed -n '/^```python$/,/^```$/p' docs/story/NUMBERS.md | sed '1d;$d' > /tmp/recount.py
npx next start -p 3062 &   # after npm run build
BASE=http://localhost:3062 TESTS=1351 python3 /tmp/recount.py
```

```python
import collections as C, glob, html, json, os, re, sys, urllib.request
J = lambda p: json.load(open(p))
n = lambda x: f"{x:,}"
# 1. Count everything again from the data.
b = J("public-data/live/bundle.json"); E = b["entries"]; swaps = J("public-data/live/swaps_by_state.json")
a = J("public/data/audit-public.json"); shops = J("public/data/audit-by-shop.json")["shops"]; c = a["counts"]; s = J("data/research/stats.json"); S = {t["state"]: t for t in s["states"]}
today = s["read_date_pt"]
top = max(shops, key=lambda x: x["page_confirms_species"]); rest = [x for x in shops if x is not top] # the audit without its biggest shop
r_of, r_hit, r_shops = sum(x["page_confirms_species"] for x in rest), sum(x["open_and_sale_ban_in_force"] for x in rest), sum(x["open_and_sale_ban_in_force"] > 0 for x in rest)
key = lambda e: (e["state"], e["list_name"])
lists = {key(e) for e in E}; places = {e["state"] for e in E} - {"US"}; states = len(places - {"DC"})
eff = C.Counter(e["legal_effect"] for e in E)
ban = sorted({e["state"] for e in E if e["legal_effect"] == "sale_ban" and e.get("sale_quote")})
ca = [e for e in E if e["state"] in ("CA", "US")]; law = {e["usda_symbol"] for e in ca if e["legal_effect"] != "advisory"}
cls = {r.get("source_entry") or r["scientific_name"]: r["list_class"] for r in J("public-data/live/lists.json") if r["state"] == "CA" and r["list_name"] == "Cal-IPC Inventory and Watch List"}
isw = lambda e: e["state"] == "CA" and e["list_name"] == "Cal-IPC Inventory and Watch List" and cls[e["listed_as"]] == "Watch" # Cal-IPC's own class, not the app's mark
head = {e["usda_symbol"] for e in ca if not isw(e)}; advice = head - law; rated = advice - {e["usda_symbol"] for e in ca if not isw(e) and e["list_name"] != "CDFA Weed Pest Ratings"}; watch = {e["usda_symbol"] for e in ca} - head
marks = sum(bool(e.get("watch")) for e in E) if all(bool(e.get("watch")) == isw(e) for e in E) else "WRONG"
mn = C.Counter(e["legal_effect"] for e in E if e["state"] == "MN")
days = {d: len({key(e) for e in E if e["read_on"] == d}) for d in sorted({e["read_on"] for e in E})}
score = lambda p: [J(p)[k] for k in ("right", "wrong", "cant_tell")]
set1, set2, set2ai = (score(f"public/benchmark/resolver-{x}.json") for x in ("heldout", "frozen-sealed-v2", "ai-sealed-v2"))
base, old = (score(f"scripts/benchmark/{x}.json") for x in ("baseline-set1", "results-app-set1")) # old = the app's reader before Dec 23
app, ext = ([J("public/benchmark/app-heldout.json")[w][k] for k in ("right", "wrong", "cant_tell")] for w in ("paste_box", "extension"))
dev = [J("public/benchmark/app-dev.json")["paste_box"][k] for k in ("right", "wrong", "cant_tell")]
real, realext = ([J("public/benchmark/shop-titles.json")[w][k] for k in ("right", "wrong", "cant_tell")] for w in ("app_reader", "extension_reader")); shop = J("public/benchmark/shop-titles.json")
skipped = sum(s["sellers_skipped"].values()); rows = sum(t["listing_rows"] for t in S.values())
offices = re.findall(r"^\s+([A-Z]{2}): \{", open("lib/offices.ts").read(), re.M)
paste = int(re.search(r"MAX_LINES = (\d+)", open("lib/check.ts").read())[1])
cant_ship = sum(t["rows_by_outcome"]["shipping_cant_tell"] for t in S.values())
tests = int(os.environ.get("TESTS", 0)); said = (550, 1200) # the write-up and CLAIMS say 1,200, the video says 550
T = {r["id"]: r for g in J("public/benchmark/all-scores.json")["titles"] for r in g["rows"]}; AS = J("public/benchmark/all-scores.json") # every title test, one row each
CF, DRAW = (J(f"scripts/benchmark/confirm-first/{x}.json") for x in ("result", "manifest")); SETS = AS["title_sets"]; NEWSHOPS = DRAW["pool"]["shops"]; prints = lambda d: sum(x["title_prints_the_scientific_name"] for x in d["drawn"].values()); PRINTED = prints(DRAW); PRINTED4 = prints(J("scripts/benchmark/live-reader-fix/manifest.json")); AFTER, AFTEREXT = (J("scripts/benchmark/confirm-first/after.json")[k] for k in ("paste", "extension")) # the fifth 200, straight from its own run
T5 = AS["ask_first"]["paste"]["at_once"]["wrong_share"]["whole"]
ASK, ASKEXT = ({"answered_at_once": x["scientific_name_path"], "first": x["suggestions"]["first_right"], "top3": x["suggestions"]["top3_right"], "waiting": x["asked"]["titles"] + x["cant_tell"]["titles"]} for x in (CF["scores"][w] for w in ("paste", "extension")))
if [SETS[-1][k] for k in ("right", "wrong", "no_answer")] != [ASK["answered_at_once"]["right"], ASK["answered_at_once"]["wrong"], ASK["waiting"]]: sys.exit("all-scores.json does not match the fifth set's own run")
print("list rows", len(E), dict(eff)); print("plants on a list", len({e["usda_symbol"] for e in E}), "of", len(b["taxa"]), "in the file | lists", len(lists), "| by day read", days)
print("states with a list", states, "+ DC", "DC" in places, "| sale ban with a quote", len(ban), " ".join(ban))
print("sale-ban rows with no quote", sum(e["legal_effect"] == "sale_ban" and not e.get("sale_quote") for e in E), "| rows with no printed date", sum(e["as_of"] == "not printed" for e in E))
print("California: plants", len(head), "| on a law list", len(law), "| no law-list line of their own", len(advice), "| there only for the state's ratings", len(rated), "| only on the watch list, left out", len(watch), "| with them", len(head | watch), "| watch rows marked in the app", marks, "| lists", len({key(e) for e in ca}), "|| Minnesota", dict(mn))
print("swap places", len(swaps), "| swap lists", sum(map(len, swaps.values())), "| offices", offices, "| paste limit", paste)
print("name reader set 1", set1, "set 2", set2, "set 2 with AI", set2ai, "| exact names", base, "| app reader: paste box", app, "extension", ext, "real shop titles", real, "extension", realext, "missed", shop["app_reader"]["missed_resolvable"], "no plant", shop["titles_that_name_no_single_plant"], "practice", dev, "before Dec 23", old)
print("audit", {k: c[k] for k in ("sellers_read", "listings_read", "matched_to_usda_plant", "on_a_state_law_list_by_resolver", "page_confirms_species", "page_blocks_every_listed_state", "open_and_sale_ban_in_force", "sale_ban_listings_by_shop_count")}, "| shops add up", sum(x["listings_read"] for x in a["shops"]) == c["listings_read"])
print("audit without the biggest shop", r_hit, "of", r_of, f"{100 * r_hit / r_of:.1f}%", "at", r_shops, "of", len(rest), "shops | the biggest one", top["page_confirms_species"], "listings,", top["open_and_sale_ban_in_force"], "found")
for k, t in S.items(): print("research", k, t["plants_counted"], "of", t["listed_plants"], "sellers", t["sellers_counted"], "low", (t.get("open_question") or {}).get("plants_low"), "| strict", t["if_exclusion_lists_not_counted"], "loose", t["if_general_us_shipping_counted"])
print("research sellers", s["sellers_checked"], "skipped", skipped, "rows", rows, "| tests in this run", tests or "not given")
sold_out = c["open_and_sale_ban_in_force"] - sum(x["of_those_in_stock"] for x in J("public/data/audit-by-shop.json")["shops"]); print("audit finds sold out when read", sold_out); S2 = J("public/data/audit-second-check.json"); second = AS["second_check"]["row"]["rate"]; by_shop = AS["second_check"]["range_95_by_shop"]; print("second check", second["count"], "of", second["of"], "| 95% range", second["range_95"], "| by shop", by_shop) # other shops, its own numbers, never added to the first check
# 2. Find each number in the write-ups, the README and the pages, and compare. (.) groups are the numbers.
N = r"(\d[\d,]*)"; low = lambda k: S[k]["open_question"]
trio = lambda x: tuple(map(str, x))
PLAIN = [(r["right"], r["wrong"], r["cant_tell"]) for r in T.values() if not r["variety"]]; MIXED = [(r["right"], r["variety"], r["wrong"], r["cant_tell"]) for r in T.values() if r["variety"]]
SCORES = {trio(x) for x in (set1, set2, set2ai, base, app, ext, dev, real, realext, *PLAIN, *([x["right"], x["wrong"], x["no_answer"]] for x in SETS if not x["variety"]))}; VARIETY = {trio(x) for x in MIXED}
RATES = [x[k] for x in AS["audit"] + AS["states"] + AS["cant_tell"] for k in ("rate", "coverage", "right") if x.get(k)] # /method's table of audit, state and Can't tell counts
SEED2 = S2["california_seed"]; LESS = SEED2["total_if_these_listings_did_not_count_at_all"] # the 2 seed listings on /audit, and the count without them
FRESH, CLAUDE, NEWER, NEWEST, FIXED, THIRD, SECONDSET, EXT, EXTFIXED = ((r["right"], *([r["variety"]] if r["variety"] else []), r["wrong"], r["cant_tell"]) for r in (T[i] for i in ("fresh200-box", "fresh200-claude", "fresh200-newer-box", "newest200-live-box", "newest200-fixed-box", "third200-live-box", "second200-live-box", "newest200-live-ext", "newest200-fixed-ext")))
OF = {trio(x) for x in [(AFTER["asked"]["now"], AFTER["titles"]), (r_hit, r_of), (r_shops, len(rest)), (c["open_and_sale_ban_in_force"], c["page_confirms_species"]), (c["page_blocks_every_listed_state"], c["page_confirms_species"]), (c["sale_ban_listings_by_shop_count"], c["sellers_read"]),
 *[(t["plants_counted"], t["listed_plants"]) for t in S.values()], *[(low(k)["plants_low"], S[k]["plants_counted"], S[k]["listed_plants"]) for k in S if S[k].get("open_question")],
 *[(T[i]["wrong"], T[i]["coverage"]["count"]) for i in ("left-live-box", "left-fixed-box")], *[(x[-2], sum(x) - x[-1]) for x in (FRESH, CLAUDE, NEWER, NEWEST, FIXED, THIRD, SECONDSET, EXT, EXTFIXED)], (ASK["first"], 200), (ASK["top3"], 200), (ASKEXT["first"], 200), (ASKEXT["top3"], 200), (ASKEXT["answered_at_once"]["wrong"], ASKEXT["answered_at_once"]["titles"]), *[(x["cant_tell"]["first_wrong"], x["cant_tell"]["titles"]) for x in CF["scores"].values()], (second["count"], second["of"]), (AS["second_check"]["row"]["coverage"]["count"], second["of"]), (S["CA"]["sellers_counted"], s["sellers_checked"]),
 (app[2], sum(app)), (app[0], app[0] + app[1]), (real[0], real[0] + real[1]), *[(g["right"], 50) for g in shop["app_reader"]["by_group"].values()], (real[2], sum(real)), (set1[2], sum(set1)), (cant_ship, rows), (sum(x["rows_checked"] for x in J("data/research/recheck.json")), rows), *[(g["hits"], g["listings"]) for k in ("pages_with_a_state_list", "california_page_rule") for g in S2[k].values()], (S2["biggest_seller"]["without_it"]["hits"], S2["biggest_seller"]["without_it"]["listings"]), (52, 55), (2, 3), (49, 89), *[(x["count"], x["of"]) for x in RATES]]} # by hand: 52 of 55 is what Minnesota was before its list was loaded; 2 of 3 is the native plants in Dr. Huebner's study; 49 of 89 is from Beaury and others, 2023, cited on /method
def wilson(k, m, z=1.96): # the 95% ranges in the results table
    p, d = k / m, 1 + z * z / m; mid, half = p + z * z / (2 * m), z * (p * (1 - p) / m + z * z / (4 * m * m)) ** .5
    return max(0, (mid - half) / d * 100), (mid + half) / d * 100
share = lambda x: (str(x["hits"]), str(x["listings"]), *(f"{y:.1f}" for y in (100 * x["hits"] / x["listings"], *wilson(x["hits"], x["listings"])))) # worked out again here, not copied
PCT, P1 = rf"{N}% right \({N} to {N}\)", r"(\d+\.\d)%?" # the last column of the write-up's table
pct = lambda k, m: tuple(str(round(x)) for x in (100 * k / m, *wilson(k, m)))
CLAIMS = [
 *[(f"title sets, {r['name']}", rf"\| {r['name']} \| {N} \| {N}{f', plus {N} wrong variety' if r['variety'] else ''} \| {N} \|", tuple(str(r[k]) for k in ("right", "wrong", "variety", "no_answer") if k != "variety" or r[k])) for r in SETS],
 ("title sets, plain Claude", rf"\| First set, plain Claude instead \| {N} \| {N}, plus {N} wrong variety \| {N} \|", trio((CLAUDE[0], CLAUDE[2], CLAUDE[1], CLAUDE[3]))),
 ("results, the headline", rf"On {N} new shop titles, Bad Seed's first guess was the right plant {N} times", trio((200, ASK["first"]))),
 ("results, asked first", rf"\| Asks \"Is this the plant\?\" \| {N} \| {N} \|", trio((AFTER["asked"]["now"], AFTER["asked"]["now"] - AFTER["first_plant_changed_where_it_asks"]))),
 ("results, can't tell", rf"\| Says \"Can't tell\" and offers names \({N} had none\) \| {N} \| {N} \|", trio((CF["scores"]["paste"]["suggestions"]["none"], AFTER["cant_tell"]["now"], ASK["first"] - AFTER["first_plant_changed"] - AFTER["asked"]["now"]))),
 ("results, the shop audit", rf"At {N} shops I picked, {N} of {N} pages naming a regulated plant left open a state with a sale ban in force \({N} of the {N} were sold out\)", trio((c["sellers_read"], c["open_and_sale_ban_in_force"], c["page_confirms_species"], sold_out, c["open_and_sale_ban_in_force"]))),
 ("results, two states", rf"found {N} of Minnesota's {N} listed plants for sale with shipping there, and {N} of California's {N} \(those {N} as seed\)", trio((S["MN"]["plants_counted"], S["MN"]["listed_plants"], S["CA"]["plants_counted"], S["CA"]["listed_plants"], S["CA"]["plants_counted"]))),
 ("results, plain Claude against mine", rf"plain Claude got {N} right and mine got {N}\.", trio((CLAUDE[0], FRESH[0]))),
 ("fifth set, first three and Can't tell", rf"The right plant was in its first three for {N} titles, but after a \"Can't tell\" its first name was wrong {N} of {N} times\. This set is easier: {N} titles print the scientific name \({N} did in the fourth\)", trio((ASK["top3"], CF["scores"]["paste"]["cant_tell"]["first_wrong"], CF["scores"]["paste"]["cant_tell"]["titles"], PRINTED, PRINTED4))),
 ("fifth set, the range", rf"Zero wrong could still mean up to {N} in 100", (str(round(T5["range_95"][1])),)),
 ("results, the recount", rf"In the scored run, {N} got an answer right away from a printed scientific name, all right\..{{1,160}}?so the table adds up to {N}\.", trio((ASK["answered_at_once"]["right"], ASK["first"] - AFTER["first_plant_changed"]))),
 ("fifth set, the extension", rf"The extension gave {N} answers, {N} wrong \(up to {N} in 100\)\. Both now give {N} before a yes\. Its first plant was right for {N}\.", trio((ASKEXT["answered_at_once"]["titles"], ASKEXT["answered_at_once"]["wrong"], round(wilson(ASKEXT["answered_at_once"]["wrong"], ASKEXT["answered_at_once"]["titles"])[1]), AFTER["answered_at_once"]["now"] + AFTEREXT["answered_at_once"]["now"], ASKEXT["first"]))),
 ("fifth set, shops", rf"The fifth set comes from {N} shops", (str(NEWSHOPS),)),
 ("GRIN and the practice titles, on /method", rf"I also ran both on the {N} titles.{{1,120}}?got {N} wrong out of {N} before the fix and {N} out of {N} after it", (n(T["left-live-box"]["n"]), *trio((T["left-live-box"]["wrong"], T["left-live-box"]["coverage"]["count"], T["left-fixed-box"]["wrong"], T["left-fixed-box"]["coverage"]["count"])))), ("draft had already run on", rf"already run on {N} of the {N} titles", trio((T["fresh200-newer-box"]["n"] - T["fresh81-newer-box"]["n"], sum(FRESH)))),
 ("California split, said short", rf"in my tagline counts plants on four lists for California, one of them federal\. Being listed doesn't always mean banned: {N} have their own line on a law list, and the other {N} are mostly there as advice", trio((len(law), len(advice)))),
 *[(f"results table, {name}", rf"\| {row}[^|]*\| {N} of {N} \| {P1} \({P1} to {P1}\)", (str(k), str(m), *(f"{x:.1f}" for x in (100 * k / m, *wilson(k, m))))) for name, row, k, m in (("audit", "Shop pages naming a regulated plant", c["open_and_sale_ban_in_force"], c["page_confirms_species"]), *((S[x]["state_name"], start, S[x]["plants_counted"], S[x]["listed_plants"]) for x, start in (("MN", "Minnesota's listed plants I found"), ("CA", "Plants on California's own noxious weed list I found"))))],
 ("second check, rate and range", rf"That's {P1}, with a 95% range of {P1} to {P1}\.", tuple(f"{x:.1f}" for x in (second["pct"], *wilson(second["count"], second["of"])))), ("second check, range by shop", rf"Grouped by shop, the range is {P1} to {P1}\.", tuple(f"{x:.1f}" for x in by_shop)),
 ("second check, California before and after", rf"California went from {N} of {N} \({P1}, range {P1} to {P1}\) to {N} of {N} \({P1}, range {P1} to {P1}\)\.", (*share(SEED2["california_before"]), *share(SEED2["california_after"]))),
 ("second check, without the seed listings", rf"it would be {N} of {N} \({P1}, range {P1} to {P1}\)\. Grouped by shop, that range is {P1} to {P1}\.", (*share(LESS), *(f"{x:.1f}" for x in LESS["redraw_sellers"]))),
 ("audit rate and its range", r"\((\d+\.\d)%, range (\d+\.\d)% to (\d+\.\d)%", tuple(f"{x:.1f}" for x in (100 * c["open_and_sale_ban_in_force"] / c["page_confirms_species"], *wilson(c["open_and_sale_ban_in_force"], c["page_confirms_species"])))),
 ("app reader on real titles", rf"real (?:shop )?titles,? (?:the app's paste box got |\()?{N} right, {N} wrong(?:,| and) {N}", trio(real)), ("app reader on real titles, short", rf"on 100 real titles it got {N} right and {N} wrong", trio(real[:2])),
 ("titles with no plant, and missed", rf"right answer for {N} of them\. On {N} the paste box missed", trio((shop["titles_that_name_no_single_plant"], shop["app_reader"]["missed_resolvable"]))),
 ("app reader before Dec 23", rf"[Bb]efore (?:that|Dec 23) the paste box got {N} right and {N} wrong", trio(old[:2])), ("app reader, right when it answers, real or made-up", rf"right {N} times out of {N}", {trio((x[0], x[0] + x[1])) for x in (app, real)}),
 ("California split, on a law list or not", rf"{N} are on a law list.{{1,60}}?other {N} have no line of their own on a law list", trio((len(law), len(advice)))),
 ("California plants there only for the state's ratings", rf"\b{N} of the {N} are there only because", trio((len(rated), len(advice)))),
 ("California plants left out, watch list only", rf"(?:left out|don't count the|without the|less) {N} (?:plants )?that are only (?:on|named on|named there)", (str(len(watch)),)),
 ("biggest shop's share", rf"One shop gave {N} of the {N} listings and {N} of the {N} I found", trio((top["page_confirms_species"], c["page_confirms_species"], top["open_and_sale_ban_in_force"], c["open_and_sale_ban_in_force"]))),
 ("audit without the biggest shop", rf"Without (?:it|that shop),? it's {N} of {N} \((\d+\.\d)%\), at {N} of {N} shops", (str(r_hit), str(r_of), f"{100 * r_hit / r_of:.1f}", str(r_shops), str(len(rest)))), ("reader set 2, wrong out of answered", rf"set 2 the reader got {N} wrong out of {N}", (str(set2[1]), str(set2[0] + set2[1]))),
 ("audit shops, in the summary", rf"I checked {N} online plant shops", (str(c["sellers_read"]),)),
 ("list rows", rf"{N}\s+list rows", (n(len(E)),)), ("rows and plants", rf"That's {N} rows covering {N} plants", (n(len(E)), n(len({e["usda_symbol"] for e in E})))),
 ("lists", rf"(?<!on )(?<!MN\.)\b(\d\d)\s+(?:state and federal |plant )?lists\b(?! \(|, checked|, 2026)(?!.{{0,3}}and 2026)", (n(len(lists)),)), ("states", rf"(?<!all )\b{N} states(?: and|,) (?:Washington, D\.C\.|D\.C\.|DC)", (str(states),)),
 ("sale-ban states", rf"\b{N} states(?: where I quote| with a quoted| so far\)| today|, each with the quoted)", None),
 ("sale-ban states, in a sentence", rf"(?:covers|that's|for only) {N} states(?! so far)", None),
 ("California plants", rf"\b{N}\s+plants\s+(?:are\s+)?(?:listed\s+noxious|on a noxious)", (str(len(head)),)),
 ("California plants, said short", rf"(?:gold|[Tt]he|with|next to the) \"?{N}\"?(?= on (?:it|the picture)| in my tagline| fades|: chip| must)", (str(len(head)),)),
 ("California lists", rf"\b{N} (?:plant lists|lists \(\d from government, \d from the California Invasive Plant Council\)), checked", (str(len({key(e) for e in ca})),)),
 ("California lists, who keeps them", rf"\({N} from government, {N} from the California Invasive Plant Council\)", trio((len({key(e) for e in ca}) - 1, sum(k[1].startswith("Cal-IPC") for k in {key(e) for e in ca})))),
 ("swap lists", rf"{N} plant-and-state", (n(sum(map(len, swaps.values()))),)),
 ("audit 6 of 74", rf"\b{N} of {N} listings (?:whose|leave|\(8|that name)", (str(c["open_and_sale_ban_in_force"]), str(c["page_confirms_species"]))),
 ("any count of a total", rf"\b{N}(?: to {N})? (?:of|out of) (?:[A-Z]\w+'s )?{N}\b", OF), ("right and wrong", rf"\b{N} right(?:,| and| ·) {N} wrong", {x[:2] for x in SCORES | VARIETY} | {trio(old[:2])}),
 ("right", rf"\b{N} right\b", {x[:1] for x in SCORES | VARIETY} | {trio(old[:1])} | {(str(x["asked"]["first_right"]),) for x in CF["scores"].values()}), ("three scores with slashes", rf"\b{N} / {N} / {N}\b", SCORES),
 ("audit shops", rf"at {N} of {N} shops", {trio((c["sale_ban_listings_by_shop_count"], c["sellers_read"])), trio((r_shops, len(rest)))}),
 ("audit finds sold out", rf"{N} of the {N} were sold out", trio((sold_out, c["open_and_sale_ban_in_force"]))), ("audit listings read", rf"read {N} listings at", (n(c["listings_read"]),)),
 ("audit matched", rf"{N}\s+matched a USDA plant,? and {N} of those", (n(c["matched_to_usda_plant"]), str(c["on_a_state_law_list_by_resolver"]))),
 ("right, wrong and can't tell", rf"\b{N} right(?:,| and| ·) {N} wrong(?! variety)(?: \([^)]*\))?[^\d(]{{1,30}}?{N}\b", SCORES), ("right, wrong variety, wrong and can't tell", rf"\b{N} right, {N} wrong variety, {N} wrong(?: \([^)]*\))?[^\d(]{{1,30}}?{N}\b", VARIETY), 
 ("reader set 1 vs exact names", rf"\b{N}(?: right)? vs {N}", (str(set1[0]), str(base[0]))),
 ("exact names", rf"matching got (?:just )?{N}", (str(base[0]),)),
 
 
 ("research sellers", rf"\b{N} (?:online plant )?sellers(?: against| in every)|out of {N} I checked", (str(s["sellers_checked"]),)), ("research skipped", rf"skipped {N} other", (str(skipped),)),
 ("research MN if stricter, looser", rf"6 would be {N} if .{{60,260}}?and {N} if", (str(S["MN"]["if_exclusion_lists_not_counted"]), str(S["MN"]["if_general_us_shipping_counted"]))),
 ("report emails", rf"That's {N} states so far", (str(len(offices)),)), ("report emails, next", rf"right now {N} have an email", (str(len(offices)),)),
 ("paste limit", rf"up to {N} plant", (str(paste),)), ("tests", rf"[Mm]ore than {N}\s+(?:automated )?tests", {(n(x),) for x in said}), ("tests, exact", rf"{N} automated tests check", (str(said[0]),)),
]
docs = [f for f in sorted(glob.glob("docs/story/*.md")) if not f.endswith("NUMBERS.md")] + ["README.md", "video/narration.json"]
text = {f: re.sub(r"(?m)^  - (?:Before|Now): .*$|^\| Tagline, write-up.*$|^\| Write-up line.*$", "", open(f).read()) for f in docs} # LINE-CHECK keeps old wording as history
for p in ("/", "/method", "/extension", "/data", "/audit") if os.environ.get("BASE") else ():
    t = re.sub(r"<(script|style)[\s\S]*?</\1>|<!-- -->", "", urllib.request.urlopen(os.environ["BASE"] + p).read().decode())
    text["page " + p] = html.unescape(re.sub(r"<[^>]+>", " ", re.sub(r"</?(?:strong|span|b|a|em)\b[^>]*>", "", t)))
CHANGE = re.compile(r"California went from \d+ of \d+ \([^)]*\) to \d+ of \d+ \([^)]*\)\.|If I left both seed listings out of the \d+, it would be \d+ of \d+ \([^)]*\)\.|It said 2 of 192 until Dec 25") # /audit's two are checked by their own claims above
bad = int(marks == "WRONG"); print()
for name, rx, want in CLAIMS:
    ok = want if isinstance(want, set) else {want or (str(len(ban)),)}; seen = C.Counter()
    for f, t in text.items():
        t = re.sub(r"\s+", " ", t.replace("*", "").replace("’", "'"))
        if name in ("any count of a total", "audit rate and its range"): t = CHANGE.sub("", t) # the old California count may only stand inside the dated change
        for m in re.finditer(rx, t):
            got = tuple(g.strip(",") for g in m.groups() if g)
            if got not in ok: bad += 1; print("MISMATCH", name, f, "|", m[0], "| data:", *sorted(" / ".join(x) for x in ok))
            else: seen[f.replace("docs/story/", "")] += 1
    if not seen: bad += 1
    print(f"{'ok' if seen else 'NOT FOUND':9} {name}: {' / '.join(next(iter(ok))) if len(ok) == 1 else f'{len(ok)} allowed'} in {sum(seen.values())} places" + (f" ({', '.join(seen)})" if seen else ""))
if tests and tests <= max(said): bad += 1; print("MISMATCH tests: the write-ups say more than", max(said), "and this run has", tests)
if not tests: print("\nNOT CHECKED: the test total. Give TESTS=<total> to check it")
print("\nmismatches:", bad); sys.exit(bad > 0)
```

```text
list rows 6317 {'on_law_list': 2496, 'advisory': 3210, 'sale_ban': 596, 'regulated': 15}
plants on a list 1390 of 1795 in the file | lists 85 | by day read {'2026-12-20': 77, '2026-12-23': 9}
states with a list 48 + DC True | sale ban with a quote 13 AR CT FL ME MN MS MT NH NY OH PA TX UT
sale-ban rows with no quote 0 | rows with no printed date 2320
California: plants 457 | on a law list 268 | no law-list line of their own 189 | there only for the state's ratings 35 | only on the watch list, left out 76 | with them 533 | watch rows marked in the app 108 | lists 4 || Minnesota {'advisory': 324, 'sale_ban': 56, 'regulated': 6}
swap places 49 | swap lists 1928 | offices ['CA', 'OR', 'WA'] | paste limit 50
name reader set 1 [67, 15, 18] set 2 [88, 0, 12] set 2 with AI [89, 0, 11] | exact names [12, 0, 88] | app reader: paste box [64, 14, 22] extension [59, 14, 27] real shop titles [15, 1, 84] extension [14, 1, 85] missed 73 no plant 11 practice [89, 0, 11] before Dec 23 [27, 9, 64]
audit {'sellers_read': 6, 'listings_read': 15465, 'matched_to_usda_plant': 2181, 'on_a_state_law_list_by_resolver': 112, 'page_confirms_species': 74, 'page_blocks_every_listed_state': 32, 'open_and_sale_ban_in_force': 6, 'sale_ban_listings_by_shop_count': 3} | shops add up True
audit without the biggest shop 3 of 38 7.9% at 2 of 5 shops | the biggest one 36 listings, 3 found
research MN 6 of 62 sellers 4 low None | strict 2 loose 14
research CA 3 of 175 sellers 2 low None | strict 1 loose 8
research OR 3 of 133 sellers 2 low 1 | strict 1 loose 16
research WA 4 of 132 sellers 4 low 3 | strict 3 loose 14
research WI 14 of 145 sellers 9 low None | strict 9 loose 26
research MI 0 of 23 sellers 0 low None | strict 0 loose 0
research NY 6 of 75 sellers 5 low None | strict 4 loose 8
research PA 5 of 164 sellers 3 low 4 | strict 4 loose 8
research sellers 19 skipped 87 rows 872 | tests in this run 1337
audit finds sold out when read 5
second check 11 of 192 | 95% range [3.2, 10] | by shop [0.6, 24.4]

ok        results table, paste box, 200 titles: 39 / 1 / 160 / 20 / 15 / 26 in 1 places (DEVPOST.md)
ok        results table, paste box, 100 titles: 15 / 1 / 84 / 15 / 9 / 23 in 1 places (DEVPOST.md)
ok        results table, plain Claude, 200 titles: 171 / 5 / 12 / 12 / 86 / 80 / 90 in 1 places (DEVPOST.md)
ok        results table, newer paste box, 200 titles: 68 / 1 / 0 / 131 / 34 / 28 / 41 in 1 places (DEVPOST.md)
ok        results table, audit: 6 / 74 / 8.1 / 3.8 / 16.6 in 1 places (DEVPOST.md)
ok        results table, Minnesota: 6 / 62 / 9.7 / 4.5 / 19.5 in 1 places (DEVPOST.md)
ok        results table, California: 3 / 175 / 1.7 / 0.6 / 4.9 in 1 places (DEVPOST.md)
ok        second check, rate and range: 5.7 / 3.2 / 10.0 in 1 places (page /audit)
ok        second check, range by shop: 0.6 / 24.4 in 1 places (page /audit)
ok        second check, California before and after: 2 / 192 / 1.0 / 0.3 / 3.7 / 0 / 192 / 0.0 / 0.0 / 2.0 in 1 places (page /audit)
ok        second check, without the seed listings: 9 / 192 / 4.7 / 2.5 / 8.7 / 0.5 / 21.1 in 1 places (page /audit)
ok        audit rate and its range: 8.1 / 3.8 / 16.6 in 1 places (LINE-CHECK.md)
ok        app reader on real titles: 15 / 1 / 84 in 2 places (LINE-CHECK.md)
ok        app reader on real titles, short: 15 / 1 in 1 places (LINE-CHECK.md)
ok        titles with no plant, and missed: 11 / 73 in 1 places (page /method)
ok        app reader before Dec 23: 27 / 9 in 3 places (CLAIMS.md, JUDGE-QA.md, LINE-CHECK.md)
ok        app reader, right when it answers, real or made-up: 2 allowed in 2 places (JUDGE-QA.md, LINE-CHECK.md)
ok        California split, on a law list or not: 268 / 189 in 3 places (JUDGE-QA.md, LINE-CHECK.md, page /method)
ok        California plants there only for the state's ratings: 35 / 189 in 3 places (JUDGE-QA.md, page /method)
ok        California plants left out, watch list only: 76 in 4 places (LINE-CHECK.md, page /method)
ok        biggest shop's share: 36 / 74 / 3 / 6 in 2 places (LINE-CHECK.md, page /audit)
ok        audit without the biggest shop: 3 / 38 / 7.9 / 2 / 5 in 2 places (LINE-CHECK.md, page /audit)
ok        reader set 2, wrong out of answered: 0 / 88 in 1 places (LINE-CHECK.md)
ok        audit shops, in the summary: 6 in 1 places (LINE-CHECK.md)
ok        list rows: 6,317 in 5 places (CLAIMS.md, JUDGE-QA.md, LINE-CHECK.md, page /method)
ok        rows and plants: 6,317 / 1,390 in 1 places (LINE-CHECK.md)
ok        lists: 85 in 20 places (CLAIMS.md, DEVPOST.md, LINE-CHECK.md, RECORDING-SCRIPT.md, RUBRIC.md, VIDEO.md, README.md, video/narration.json, page /method)
ok        states: 48 in 19 places (CLAIMS.md, DEVPOST.md, JUDGE-QA.md, LINE-CHECK.md, RECORDING-SCRIPT.md, VIDEO.md, README.md, video/narration.json, page /method, page /extension)
ok        sale-ban states: 13 in 3 places (LINE-CHECK.md, RUBRIC.md)
ok        sale-ban states, in a sentence: 13 in 4 places (JUDGE-QA.md, LINE-CHECK.md, page /method)
ok        California plants: 457 in 8 places (CLAIMS.md, DEVPOST-FIELDS.md, LINE-CHECK.md, RECORDING-SCRIPT.md, VIDEO.md, video/narration.json, page /)
ok        California plants, said short: 457 in 9 places (DEVPOST.md, LINE-CHECK.md, RECORDING-SCRIPT.md, VIDEO.md)
ok        California lists: 4 in 3 places (RECORDING-SCRIPT.md, VIDEO.md, page /)
ok        California lists, who keeps them: 3 / 1 in 2 places (LINE-CHECK.md, page /)
ok        swap lists: 1,928 in 3 places (CLAIMS.md, JUDGE-QA.md, LINE-CHECK.md)
ok        audit 6 of 74: 6 / 74 in 10 places (CLAIMS.md, LINE-CHECK.md, RECORDING-SCRIPT.md, VIDEO.md, video/narration.json, page /audit)
ok        any count of a total: 52 allowed in 123 places (CLAIMS.md, DEVPOST.md, JUDGE-QA.md, LINE-CHECK.md, RECORDING-SCRIPT.md, RUBRIC.md, VIDEO.md, video/narration.json, page /method, page /data, page /audit)
ok        right and wrong: 21 allowed in 68 places (CLAIMS.md, DEVPOST.md, JUDGE-QA.md, LINE-CHECK.md, RECORDING-SCRIPT.md, VIDEO.md, video/narration.json, page /method)
ok        right: 21 allowed in 77 places (CLAIMS.md, DEVPOST.md, JUDGE-QA.md, LINE-CHECK.md, RECORDING-SCRIPT.md, VIDEO.md, video/narration.json, page /method)
ok        three scores with slashes: 17 allowed in 11 places (CLAIMS.md, LINE-CHECK.md, RUBRIC.md, VIDEO.md)
ok        audit shops: 2 allowed in 6 places (CLAIMS.md, LINE-CHECK.md, page /audit)
ok        audit finds sold out: 5 / 6 in 8 places (CLAIMS.md, JUDGE-QA.md, LINE-CHECK.md, page /audit)
ok        audit listings read: 15,465 in 2 places (LINE-CHECK.md, page /method)
ok        audit matched: 2,181 / 112 in 1 places (LINE-CHECK.md)
ok        right, wrong and can't tell: 17 allowed in 56 places (CLAIMS.md, DEVPOST.md, JUDGE-QA.md, LINE-CHECK.md, RECORDING-SCRIPT.md, VIDEO.md, video/narration.json, page /method)
ok        right, wrong variety, wrong and can't tell: 4 allowed in 6 places (DEVPOST.md, page /method)
ok        reader set 1 vs exact names: 67 / 12 in 1 places (LINE-CHECK.md)
ok        exact names: 12 in 5 places (LINE-CHECK.md, RECORDING-SCRIPT.md, VIDEO.md, video/narration.json)
ok        research sellers: 19 in 11 places (JUDGE-QA.md, LINE-CHECK.md, page /data)
ok        research skipped: 87 in 2 places (LINE-CHECK.md, page /data)
ok        research MN if stricter, looser: 2 / 14 in 1 places (LINE-CHECK.md)
ok        report emails: 3 in 1 places (LINE-CHECK.md)
ok        report emails, next: 3 in 1 places (LINE-CHECK.md)
ok        paste limit: 50 in 5 places (CLAIMS.md, LINE-CHECK.md, README.md)
ok        tests: 2 allowed in 10 places (CLAIMS.md, DEVPOST.md, LINE-CHECK.md, RECORDING-SCRIPT.md, RUBRIC.md, VIDEO.md, video/narration.json)
ok        tests, exact: 550 in 4 places (RECORDING-SCRIPT.md, VIDEO.md, video/narration.json)

mismatches: 0
```

| # | Number as written | Where it is used | File (repo path unless marked) | How computed |
|---|---|---|---|---|
| N1 | **6 of 74** listings, 3 of 6 shops (ck3's exact sentence) | tagline area, Accomplishments, results table, video 1:40 | `public/data/audit-public.json` → `headline_sentences[0]`, `counts.open_and_sale_ban_in_force` = 6, `counts.page_confirms_species` = 74, `counts.sale_ban_listings_by_shop_count` = 3, `counts.sellers_read` = 6 | read directly. Same as FACTS F28, F24, F29, F20, F34. `/audit` renders it via `lib/audit.ts` |
| N1b | Without the shop with the most matches (4th of the 6 by listings read): **3 of 38** (7.9%), at 2 of 5 shops. That shop gave **36** of the 74 listings and 3 of the 6 | under the results table, Accomplishments, `/audit` | `public/data/audit-by-shop.json`, made by `scripts/audit-by-shop.py` from the private audit files | recounted Dec 23 2026 (ck2 210). The 3 are all Scotch broom open to California, where 3 CCR 3060.3 says a noxious weed "may not be produced, held or offered for sale as nursery stock" |
| N1c | **5 of the 6** were sold out when read (all but the Italian arum) | opener, under the results table, Accomplishments, `/audit`, JUDGE-QA 6 | `public/data/audit-by-shop.json` → `of_those_in_stock` adds up to 1 | counted Dec 23 2026 (ck2 210) by `scripts/audit-by-shop.py` from the pages saved Dec 20: the product's own stock label, or its "available" flags where the page has no label |
| N2 | **15,465** listings read | How I built it | `public/data/audit-public.json` → `counts.listings_read` | read directly (FACTS F21) |
| N3 | **2,181** listings tied to a USDA plant | How I built it | `public/data/audit-public.json` → `counts.matched_to_usda_plant` | read directly (FACTS F22). 112 of the 2,181 were on a state law list (`counts.on_a_state_law_list_by_resolver`); only those product pages were opened, and 74 name the same species |
| N4 | **32 of 74** blocked by the seller in every listed state | Accomplishments (the fair side) | `public/data/audit-public.json` → `counts.page_blocks_every_listed_state` | read directly (FACTS F25). Never written as a problem count |
| N5 | **67 right, 15 wrong, 18 can't tell, of 100** (held-out) | tagline area, results table, video 1:23 | `public/benchmark/resolver-heldout.json` → `right`, `wrong`, `cant_tell`, `total` | read directly (FACTS F10–F13). `ai_enabled: false`, one run 2026-12-20. This is set 1. `/method` and JUDGE-WALK.md also show set 2, the sealed one: **88 / 0 / 12** with rules only and **89 / 0 / 11** with the AI step (`resolver-frozen-sealed-v2.json`, `resolver-ai-sealed-v2.json`). Always say which set |
| N6 | exact-name baseline **12 right, 0 wrong, 88 can't tell** | results table, video 1:36 | `scripts/benchmark/baseline-set1.json` | FACTS F14–F16. Not shown on the live site yet; the write-up says where it comes from |
| N28 | 95% ranges: 67 (57 to 75), 15 (9 to 23), 12 (7 to 20), 0 (0 to 4), 88 (80 to 93), and 6 of 74 = 8.1% (3.8% to 16.6%); plant by plant, 67 is about 49 to 83 | results table and under it | N1, N5, N6 counts; `scripts/benchmark/ranges.py`; `scripts/benchmark/ranges-audit-set1.json` | Wilson, z = 1.96; plant by plant = redraw whole plants. The six shops are not a random sample |
| N29 | The app's own reader on 100 real shop titles: paste box **15 right, 1 wrong, 84 can't tell**, extension 14 / 1 / 85 (title only) | opener, results table and under it, JUDGE-QA, RUBRIC | `public/benchmark/shop-titles.json` (ck3 500), one run on reader commit eac9168, Dec 23 2026, before ck7 030 added plants and names and ck8 710 changed how quantities and bare names are read; not run again | AI wrote the answers. 8 shops, one night. 50 titles were picked because the shop's text names a listed plant (13 / 1 / 36), 50 were any plant (2 / 0 / 48) |
| N36 | Fourth 200 real titles (the ids say `newest200`): paste box live on Dec 27 **42 right, 13 wrong, 145 can't tell**, after the fix **36 / 8 / 156**; extension 26 / 9 / 165 and 24 / 5 / 171. The older sets: third 21 right, 1 wrong variety, 11 wrong, 167 can't tell; second 31 / 1 / 168 | Results, `/method`, `/audit` | `public/benchmark/all-scores.json` (`newest200-*`, `third200-*`, `second200-*`), made by `scripts/score-ranges.mjs` from `scripts/benchmark/live-reader-fix/result.json` and `before-after.json` | Fourth: sealed, scored once on 57ca985. It misses the limit of 2 wrong and no wrong-plant warnings (4). 3 of the 8 (paste box) and 1 of the 5 (extension) hid an advice-list warning (`missed.json`). The 6 shops are the first audit's 6; no older title test used them. Older sets: the fix was built from them, so only "live" is a fair score there |
| N37 | Fifth 200 real titles, as scored. Paste box: **0** answers nobody asked for, **64** answered at once from the printed scientific name (**0 wrong**, 0 to 5.7%), 47 asked (47 right), 89 can't tell (first suggestion wrong 61); first plant right **136**, in the first three **152**, nothing to offer 2. Extension: 0, 44 (0 wrong), 30 (30 right), 126; first right 100, first three 108, nothing 8 | Results, `/method`, `/audit` | `public/benchmark/all-scores.json` → `ask_first` and `title_sets`, made by `scripts/score-ranges.mjs` from `scripts/benchmark/confirm-first/result.json` | Sealed, scored once on 251daf8, after the plan (`docs/checks/confirm-first-plan.md`). 10 shops, 108 titles print the scientific name, so it's an easier set (11 did in the fourth). The draw left out 53 titles naming a variety, 62 with another plant and 9 with two meanings. The answer key is the name the shop prints. **After the score** the exception came out and every title is asked about: on the same titles 0 (paste) and 0 (extension) are answered at once, 109 and 74 are asked, 91 and 126 can't tell, 0 new answers, one first plant changed in the paste box (135 right) (`scripts/benchmark/confirm-first/after.json`; not a new score). Not measured: how often a shopper says yes to the wrong plant |
| N27 | The app's own reader on the same 100 set 1 titles: paste box **64 right, 14 wrong, 22 can't tell**, extension 59 / 14 / 27 | opener, results table and under it, RUBRIC, JUDGE-QA | `public/benchmark/app-heldout.json`, made by `scripts/score-app-reader.mjs` on reader commit f49d1ff (the set 1 titles aren't in this repo) | run again Dec 24 2026 by mb1 702 after the shared-name fix, same totals; before that Dec 23 2026 by ck7 030 on the new names. Before them it was 64 right, 12 wrong and 24 can't tell on eac9168. The 2 that moved are water hyacinth: the app now knows the newer Latin name and answers with the older one. All 14 wrong answers are the right plant under an older Latin name (Japanese knotweed 5, Brazilian peppertree 5, water hyacinth 4). Before that day's rewrite the paste box got 27 / 9 / 64 (`scripts/benchmark/results-app-set1.json`), so wrong names went up by 5. ck8 720 ran it again on e1fd24c (quantity and bare-name fixes): same totals. Not a clean test: the audit reader's mistakes on set 1 had been seen. Never mix it with N5 |
| N7 | **6,317** list rows (was 6,150, 6,088, 5,823) | What it does, How I built it | `public-data/live/bundle.json` → `entries.length` | probe: `loadBundle().entries.length` = 5823 (Dec 23, after the genus fix; FACTS F05 says 5822, from before it). `/method` prints the same. ck1 080 (Dec 23) added 265 rows from 7 official lists: 6,088. ck1 130 added Minnesota's noxious weed list, 62 rows: 6,150. ck7 030 added 169 from the source audit and dropped 2: 6,317 |
| N8 | **85** lists (was 84, 77) | What it does, How I built it | `public-data/live/bundle.json` | probe: distinct `state|list_name` = 77 (the `/method` formula). FACTS F03 counts 77 list_ids in the raw file too. ck1 080 added two for AR and one each for CO, DC, KS, KY and LA: 84. ck1 130 added Minnesota's: 85. 27 are advice only, 58 are law or federal |
| N9 | **48** states and Washington, D.C. + the federal list (was 43 states) | tagline area, What it does | `public-data/live/bundle.json` via `loadStates()` | Before ck1 080: `loadStates().length` was 43 (the number `/extension` prints and ext:build logs). `offeredStates()` was 45 because KY and LA have seed-law rows only; DEVPOST.md then said 45 states held the 77 lists and 43 could flag a plant (ck1 070). After ck1 080: `loadStates()` and `offeredStates()` are both 49 = 48 states + D.C. Never write "49 states" |
| N10 | **1,390** plants on the lists (was 1,392 before ck8 710, 1,345 before ck7 030; the write-up once said 1,744, which was every plant in the file. That is 1,795 now, and 405 of them are on no list, such as native swaps). **38** of the 1,390 have no USDA page of their own (`usda_symbol` starts with `x-`) | How I built it | `public-data/live/bundle.json` → distinct `entries[].usda_symbol` | 1,390. History of the old count, `taxa.length`: probe = 1714 (Dec 23, after the genus fix; FACTS F04 says 1707). ck1 080 moved 28 plants in from the name-only file: 1,742. With Minnesota's list: 1,744. After ck7 030: 1,794. ck2 220 gave sugargum (*Eucalyptus cladocalyx*) its own plant, because USDA files it under a different tree, *Syzygium nervosum*: 1,795, and 37 with no USDA page, was 36. ck8 710 moved 6 rows from velvet mesquite to *Prosopis articulata*, the plant the lists print (it has no USDA page, so 38), moved Oregon's *Lepidium pubescens* to hairy whitetop and Iowa's crown vetch off the group record *Coronilla*: 3 plants off the lists and 1 on, so 1,390 |
| N11 | **13** states where I quote a "banned from sale" line (was 12, 11; MN is new) (AR, CT, FL, ME, MN, MS, MT, NH, NY, OH, PA, TX, UT) | What it does | `public-data/live/bundle.json` | probe: states with an entry where `legal_effect == "sale_ban"` and `sale_quote` set (the `/method` formula) |
| N12 | **3** states with a verified report email (CA, OR, WA) | What it does, Challenges, What's next | `lib/offices.ts` → `OFFICES` keys | read directly. Every other state: blank "To", draft links the list's source |
| N13 | **48** states and D.C. with native-swap lists (was 45), **1,928** (was 1,768) plant-and-state swap lists | How I built it | `public-data/live/swaps_by_state.json` | probe: key count 45, sum of per-state plant counts 1768 (FACTS F06, F07). Rechecked Dec 23 after ash and elm came out: same counts. ck1 080 added 40 each for AR, CO, DC and KS. Most flagged plants have no swap: in California 11 of the 457 do; over all places about 8% of plant-and-place pairs (rough count, ck1 140; don't publish the percent) |
| N14 | **50** plants pasted at once | What it does | `lib/check.ts` → `MAX_LINES` | FACTS F45 |
| N15 | I checked the Terms of **10** shops: **4** forbid bots, **2** wouldn't load (so 8 were read) | Challenges | My Terms notes, kept private | FACTS F40–F42 |
| N16 | **More than 550** automated tests (991 counted Dec 24, ck8 800; was 983, 942, 845, 840, 832, 738, 737, 719, 560, 559, 553, 445, 305, 225) · 161 in the Dec 22 video script · 122 in older drafts | How I built it, judge's map, video S10 | `tests/*.test.ts` | `npx vitest run` on next, Dec 23 2026 (ck1 070): 20 files, 200 passed. After ck1 080: 21 files, 225 tests. After ck1 100 (all branches together, Dec 23): 25 files, 305 tests. On next @ b1bd488 (ck6 085, Dec 23): 29 files, 445 tests. On next @ af8dcb0 (ck1 140, Dec 23): 35 files, 553 tests. On `ck2-judge-bundle` (ck2 200, Dec 23): 36 files, 559 tests. On `join-fixes` (mb1 383, Dec 25): 59 files, 1,337 tests (1,335 passed, 2 skipped). The words say "more than 550" so they stay true when more tests are added. `video/narration.json` says it too since ck2 200 |
| N17 | **18 months**, **2 of 3** native plants (Dr. Huebner's study) | The tree of heaven swap note and /method (`lib/swap-notes.ts`); not in the write-up | her abstract, https://doi.org/10.1017/inp.2025.10034 | my words, not a quote. Read Dec 23, 2026: soil from under the wood after 18 months, three native perennials in greenhouse pots, lower germination and biomass for two of them |
| N18 | **61%** of **1,285** invasive plants still sold, **1,330** sellers (Beaury et al. 2021) | Inspiration | cited paper, link opened by ck6 research step (see RUBRIC.md "Citations") | from the paper's abstract; see the citation note for the exact sentence |
| N19 | **Dec 20 to 23, 2026** lists checked (was Dec 20; 8 lists were added Dec 23). The site footer prints the newest day, Dec 23. California's 4 lists are all Dec 20, so the 457 at the start of the video keeps Dec 20 | What it does, video | `public-data/live/bundle.json` → `read_on` on each row: 2026-12-20 for 77 lists, 2026-12-23 for the other 8 and for 20 rows of Wisconsin's | the recount script above |
| N21 | **2** places say "federal list only": Arizona and Massachusetts (was 8: AR, AZ, CO, DC, KS, KY, LA, MA) | /method coverage table, state picker | `data/state-lists.json` → `not_loaded`; `coverageFor()` in lib/stats.ts | Arizona's and Massachusetts's own sites turned away automated readers on Dec 23, so I skipped them instead of trusting old copies |
| N20 | Demo-shop verdicts: PA tree of heaven = "Banned from sale in Pennsylvania"; CA Scotch broom = "On California's noxious weed list"; CA butterfly bush = "On California's invasive plant watch list (advice, not a law)" (ck7 040; it said "invasive list" before); OR butterfly bush = "On Oregon's noxious weed list"; OR report To = info@oda.oregon.gov; Pacific ninebark = "Not on any list I check"; Mystery Vine = "Can't tell" | video shot list | `lib/demo-shop.ts` names, run through `verdictFor()` + `RUNG_LABEL` + `reportDraft()` on `bundle.json` | probe output, Dec 22 2026; the California butterfly bush words again Dec 23 (`tests/california-count.test.ts`) |

## Eight-state listing research (N22–N26, N30–N34)
Source: `data/research/stats.json`, on `next` since ck3-research-2 was merged. Every row here was checked against it again on Dec 23 2026
(ck1 140, `next` @ af8dcb0). This study (19 sellers) is separate from
the 6-shop audit (N1–N4). Never add the states together: it's the same 19 sellers, and one listing can count in several states.
Lead with Minnesota and California. Oregon, Washington and Pennsylvania are always a range, with the caveat.
Wisconsin, Michigan, New York and Pennsylvania were added Dec 25 (`data-states`): the same 19 sellers, read the same day, Dec 23. The write-up only says "eight states"; their counts are on `/data` and `/method`.

| # | Number as written | Where it is used | Key in stats.json | Notes |
|---|---|---|---|---|
| N22 | Minnesota **6 of 62**, 4 sellers | opener, results, Accomplishments | `states[MN].plants_counted` / `listed_plants` / `sellers_counted` | 2 of the 6 are specially regulated and can still be sold with extra rules (`plants_counted_by_kind`). 2 without rows that rest on a list of excluded states (`if_exclusion_lists_not_counted`); 14 with general U.S. shipping counted (`if_general_us_shipping_counted`) |
| N23 | California **3 of 175**, 2 sellers | opener, results, Accomplishments | `states[CA]`, same keys | A separate state rule, 3 CCR 3060.3, bars selling plants on California's noxious weed list as nursery stock (read Dec 23 2026 on Cornell LII; CDFA's own page says the same: https://pi.cdfa.ca.gov/pqm/manual/htm/107.htm). All 3 plants were sold as seed (the saved pages say so), and the rules next to it (3060.1, 3060.2) speak of nursery stock "other than seed", so I don't say those 3 sales are banned. Both sides on seed: 3060.3 names no seed exception, and Food and Agricultural Code 5005 and 5007 (read on an unofficial copy) define nursery stock as plants for planting and count seed as a plant; but 3060.1 and 3060.2, the standards it builds on, say "other than seed". 1 and 8 under the other two shipping rules |
| N24 | Oregon **1 to 3 of 133**, 1 to 2 sellers | results | low: `states[OR].open_question.plants_low` / `sellers_low`; high: `plants_counted` / `sellers_counted` | Low end if the state reads "agricultural seed" (ORS 633.511) to cover the 2 sold as tree or shrub seed |
| N25 | Washington **3 to 4 of 132**, 3 to 4 sellers | results | same keys under `states[WA]` | Low end if the state exempts all fennel, not just the bulbing kind |
| N26 | **19** sellers read, **87** skipped | opener, results | `sellers_checked`; sum of `sellers_skipped` (28 + 9 + 9 + 30 + 11) | Sellers are numbered, never named |
| N30 | Wisconsin **14 of 145**, 9 sellers | `/data`, `/method` | `states[WI]`, same keys as N22 | 9 and 26 under the other two shipping rules |
| N31 | Michigan **0 of 23** | `/data`, `/method` | `states[MI]` | 5 listings read, none counted |
| N32 | New York **6 of 75**, 5 sellers | `/data`, `/method` | `states[NY]` | 4 and 8 under the other two shipping rules |
| N33 | Pennsylvania **4 to 5 of 164**, 2 to 3 sellers | `/data`, `/method` | `states[PA].open_question.plants_low` / `sellers_low`; `plants_counted` / `sellers_counted` | Low end leaves out seed of a listed plant |

## Second shop check (N34)
A different file and other shops than the eight-state research above, and than N1–N4.

| # | Number as written | Where it is used | Key | Notes |
|---|---|---|---|---|
| N34 | Second shop check: **11 of 192**, 5.7% (3.2 to 10.0); by shop 0.6 to 24.4 | `/audit`, `/method` | `public/data/audit-second-check.json` → `headline`, `ranges_95.redraw_sellers`; copied to `second_check` in `all-scores.json` by `scripts/score-ranges.mjs` | Other shops than N1. **AI + rules, not checked by a person**: always say so, with both ranges, and never add it to 6 of 74. Not in the write-up: there was no room under 12,000 characters |
| N35 | California in the second check: **0 of 192**, 0.0% (0.0 to 2.0), plus **2 unclear** seed listings. Was 2 of 192, 1.0% (0.3 to 3.7) until Dec 25 | `/audit` | same file → `california_seed` | **A correction made after the count.** `/data` says it isn't settled whether California's sale rule covers seed, so both seed listings are unclear there. They still count in the 11, for Oregon and Wisconsin. Without them it would be 9 of 192, 4.7% (2.5 to 8.7), by shop 0.5 to 21.1 |

## Numbers I chose NOT to use
- 81.7% precision / 74.4% recall: in the held-out JSON, but I only use the right / wrong / can't tell counts (N5).
- 90 / 0 / 10 dev-set score: tuned on, not an accuracy claim (FACTS F17).
- 5,981 raw list rows: differs from the app's 6,317; never mix them.
- **533, the California count with watch-only plants in it.** It was the headline for part of Dec 23 (517 before the source audit's fixes, 519 before that).
  Don't use it as a headline: 76 of the 533 are only on Cal-IPC's watch list. See "The 457" below.

## The 457 (tagline, home page, video line 1)
Count it: `node scripts/california-count.mjs` (test: `tests/california-count.test.ts`; the recount script above works it out a second way).

| What | Plants |
|---|---|
| On any California or federal list | 533 |
| On a law list (174 on California's own, 111 on the federal one, 17 on both) | **268** |
| No line of their own on a law list, watch list not counted | **189** |
| Only on Cal-IPC's watch list, so left out | **76** |
| **Headline: 268 + 189** | **457** |

- **Why watch-only plants are out.** Cal-IPC's [inventory page](https://www.cal-ipc.org/plants/inventory/) (read Dec 23, 2026): "“Watch” species are not currently
  invasive in California." It rates them a high risk of becoming invasive. A plant on the watch list and on a law list still counts.
- The class comes from Cal-IPC's CSV (https://www.cal-ipc.org/paf-csv/, read Dec 20), kept as `list_class` in `public-data/live/lists.json`. 108 rows are Watch; the
  script marks them `"watch": true` in the app's data, and the app's words and counts use that mark.
- The 457 are on 4 lists: California's three and the federal one. Three come from government; Cal-IPC's comes from the California Invasive Plant Council, so the home page doesn't call all four "official". 373 are on California's own lists and 84 count only because of the federal list. Same number as the home page. Always say
  "in California": other states give other numbers. Past-end-date and seed-law rows are left out. California's own law list has 175 entries; the app ties it to 174 plants.
- **"No line of their own on a law list", not "only on advice lists".** For 4 of the 189 a law list has a line for the species or the whole genus, so the app's card shows that law list:
  *Onopordum acanthium* (the row is "Onopordum spp."), *Centaurea stoebe* subsp. *micranthos*, *Linaria dalmatica* subsp. *dalmatica* and *Orobanche aegyptiaca* (its card says
  "Depends on the variety"). "Not named on a law list" would be wrong too: the knapweed and toadflax lines also print those plants' old names (*C. maculosa*, *L. genistifolia* subsp. *dalmatica*). `tests/california-count.test.ts` lists the 4. The count script's own label still says "only on advice lists".
- **35 of the 189 are there only because of CDFA's Weed Pest Ratings.** 26 are on no other list and 9 are also on Cal-IPC's watch list. CDFA is a state agency, so "advice" is a soft word for it.
  [CDFA says](https://www.cdfa.ca.gov/plant/ipc/encycloweedia/winfo_weedratings.html) (read Dec 23, 2026) the ratings "are not laws, but are policy guidelines". It also says A-rated pests
  "are prohibited from entering the state": 14 of the 35 are A-rated.
- One of the 189 is a seaweed (*Undaria*, on Cal-IPC's list), and a few times a list names both a species and its subspecies, which count as two.
- 75 of the 76 cards say "watch list". The other is Japanese dodder: the law lists name dodders as a group, so its card says "Depends on the variety". It isn't counted by its own name.
- Only California is split this way. Some other states' lists have watch plants too, and those still count in their states and say "invasive list". `/method` says so.
- "Online shoppers can still buy some" (video line 2; the tagline until Dec 27): 3 plants on California's noxious weed list (joint-vetch, tree of
  heaven, Scotch broom) for sale with shipping to California, from 2 of the 19 sellers I checked, Dec 23, 2026
  (`data/research/stats.json`). All 3 are in the 457, all 3 are named in 3 CCR 4500, and all 3 were sold as seed. Keep the word "some". It doesn't say a sale is illegal.
