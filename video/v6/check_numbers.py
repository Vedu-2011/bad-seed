"""Every number on screen or spoken in v6, recomputed from the repo's files. Prints OK or BAD per row."""
import json,re,collections
from pathlib import Path
R=Path(__file__).resolve().parents[2]
J=lambda p:json.loads((R/p).read_text())
bad=0
def ok(name,got,want,src):
    global bad; g=got==want; bad+=not g; print("OK " if g else "BAD",name,"| file:",got,"| video:",want,"|",src)
B=J("public-data/live/bundle.json"); E=B["entries"]; S=J("public/benchmark/all-scores.json")

D=(R/"docs/story/DEVPOST.md").read_text(); N=(R/"docs/story/NUMBERS.md").read_text(); BS="public-data/live/bundle.json"; AS="public/benchmark/all-scores.json"
EX={"exempt","exempt_cultivar"}
ca=[e for e in E if e["state"]in("CA","US")]
print("   CA+US lists:",collections.Counter((e["state"],e["list_kind"],e["list_name"][:70],e["read_on"]) for e in ca))
print("   legal_effect kinds:",collections.Counter(e["legal_effect"] for e in E))
ok("457 plants on California + federal lists (76 watch-only left out)",len({e["usda_symbol"] for e in ca if not e.get("watch")}),457,BS)
ok("4 lists for California",len({e["list_name"] for e in ca}),4,BS)
ok("one of them federal",len({e["list_name"] for e in ca if e["state"]=="US"}),1,BS)
ok("checked Dec 20 2026",{e["read_on"] for e in ca},{"2026-12-20"},BS)
st={e["state"] for e in E}
ok("48 states",len(st-{"US","DC"}),48,BS); ok("D.C. and federal",{"US","DC"}<=st,True,BS)
ok("85 plant lists",len({(e["state"],e["list_name"]) for e in E}),85,BS)
ok("checked Dec 20 to 23",(min(e["read_on"] for e in E),max(e["read_on"] for e in E)),("2026-12-20","2026-12-23"),BS)
ok("6,317 list rows",len(E),6317,BS)
a=S["ask_first"]["paste"]
ok("136 of 200",(a["first_right"]["count"],a["n"]),(136,200),AS)
ok("64 at once, all right",(a["at_once"]["titles"],a["at_once"]["right"]),(64,64),AS)
AF="scripts/benchmark/confirm-first/after.json"; w=J(AF); wp=w["paste"]; q=S["ask_first"]
print("   recount file:",json.dumps(wp)[:600])
ok("recount: 0 answers at once now",(q["at_once_now"]["paste"],q["at_once_now"]["extension"]),(0,0),AS)
ok("recount: asks 109",q["asked_now"]["paste"],109,AS)
ok("47 asked, 47 right",(a["asked"]["titles"],a["asked"]["right"]),(47,47),AS)
ok("89 can't tell, 25 first right, 2 none",(a["cant_tell"]["titles"],a["cant_tell"]["first_right"],a["nothing_offered"]),(89,25,2),AS)
f=[r for t in S["titles"] if t["id"]=="fresh200" for r in t["rows"]]
# after.mjs stops unless every title it asks about keeps its first plant and every title that got no answer before is unchanged, so the rest is sums.
moved=wp["cant_tell"]["now"]-a["cant_tell"]["titles"]                       # titles that went from an answer to "Can't tell"
quiet=not(wp["answers_that_are_new"] or wp["first_plant_changed_where_it_asks"] or wp["questions_changed"])
ok("recount: asks 109, all 109 right",(quiet,wp["asked"]["now"],a["asked"]["right"]+a["at_once"]["right"]-moved),(True,109,109),AF)
ok("recount: can't tell 91, first name right 26",(wp["cant_tell"]["now"],a["cant_tell"]["first_right"]+moved-wp["first_plant_changed"]),(91,26),AF)
ok("recount: first guess right 135, one less",(a["first_right"]["count"]-wp["first_plant_changed"],wp["first_plant_changed"]),(135,1),AF)
ok("recount rows in the write-up",all(x in D for x in('| Asks "Is this the plant?" | 109 | 109 |','(2 had none) | 91 | 26 |',"adds up to 135")),True,"docs/story/DEVPOST.md")
C=(Path(__file__).resolve().parent/"cards.html").read_text()
ok("the test card says these numbers",[x for x in("136 of 200","64 of them got an answer right away, 0 wrong","0 answers","Asks “Is this the plant?”: 109\",\"All 109 first guesses were right.\",109,109","“Can't tell”: 91","2 had none). First name right: 26.\",91,26","135 now",">171<",">39<") if x not in C],[],"cards.html")
ok("no line says a printed name is answered right away",[x for x in("stricter rule","still gets an answer","Only 16","Only 11") if x in C],[],"cards.html")
ok("plain Claude 171, mine 39, of 200",[(r["right"],r["n"]) for r in f if r["reader"] in("Plain Claude","Paste box, live on Dec 25")],[(171,200),(39,200)],AS)
c=J("public/data/audit-public.json")["counts"]
ok("6 shops, 6 of 74",(c["sellers_read"],c["open_and_sale_ban_in_force"],c["page_confirms_species"]),(6,6,74),"public/data/audit-public.json")
ok("About 80% + CBS wording in write-up",all(x in D for x in("About 80%","cbsnews.com/minnesota/news/dangers-buying-invasive-plants-online","Amy Morey","Minnesota Invasive Terrestrial Plants")),True,"docs/story/DEVPOST.md")
ok("more than 1,200 tests in write-up","More than 1,200 automated tests" in D,True,"docs/story/DEVPOST.md")
W=J("public-data/live/swaps_by_state.json"); on=collections.defaultdict(set)
for e in E: on[e["state"]].add(e["usda_symbol"])
hit=[(s,p,x) for s,m in W.items() for p,l in m.items() for x in l if x in on[s]|on["US"]]
ok("no swap is on its own state's list (spoken)",len(hit),0,"swaps_by_state.json vs bundle.json"); print("   swap pairs checked",sum(len(l) for m in W.values() for l in m.values()),hit[:5])
g=lambda s,q:[(e["list_kind"],e["legal_effect"],e["list_name"][:60]) for e in E if e["state"]==s and e["usda_symbol"]==q]
print("   tree of heaven CA",g("CA","AIAL")," PA",g("PA","AIAL")); print("   butterfly bush CA",g("CA","BUDA2"))
import csv
L=list(csv.DictReader(open(R/"docs/impact/audit-listings.csv"))); op=lambda l:sum(x["outcome"]=="open_sale_ban_in_force" for x in l); sp=lambda n:[x for x in L if x["species"]==n]
CS="docs/impact/audit-listings.csv"; un=sum(x["outcome"] in("open_cant_tell","no_state_list_could_be_open") for x in L)
ok("audit page: 12 unsettled, at most 18",(un,op(L)+un),(12,18),CS)
ok("audit page: at 3 of 6 shops",(len({x["shop"] for x in L if x["outcome"]=="open_sale_ban_in_force"}),len({x["shop"] for x in L})),(3,6),CS)
ok("audit page: Scotch broom 3 of 3, butterfly bush 2 of 38",[(op(sp(n)),len(sp(n))) for n in("Cytisus scoparius","Buddleja davidii")],[(3,3),(2,38)],CS)
r=S["audit"][0]["rate"]; ok("audit page: 8.1%, 3.8 to 16.6",(r["pct"],r["range_95"]),(8.1,[3.8,16.6]),AS)
big=[x for x in L if x["shop"]=="Shop E"]; rest=[x for x in L if x["shop"]!="Shop E"]
ok("audit page: one shop 36 listings and 3 of the 6; without it 3 of 38, 2 of 5 shops",(len(big),op(big),op(rest),len(rest),len({x["shop"] for x in rest if x["outcome"]=="open_sale_ban_in_force"})),(36,3,3,38,2),CS)
ok("audit page: 5 of 6 sold out",6-sum(x["of_those_in_stock"] for x in J("public/data/audit-by-shop.json")["shops"]),5,"public/data/audit-by-shop.json")
ok("audit page: 0% to 25.7% by plant","25.7" in (R/"docs/impact/shop-interval.json").read_text(),True,"docs/impact/shop-interval.json")
print("RESULT","FAIL" if bad else "PASS",bad)
