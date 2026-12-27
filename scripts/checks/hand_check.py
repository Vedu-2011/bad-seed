"""T7 of docs/checks/untested-plan.md: pick 25 of the 192 counted listings for a person to check, and write the sheet.
The sheet names real shops, so it is saved outside this repo. Only this script and the seed are here.
  python3 scripts/checks/hand_check.py          write the sheets
  python3 scripts/checks/hand_check.py --ids    print the 25 picks and nothing else"""
import csv, html, json, random, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from whole_pages import AUDIT, ROOT, counted

SEED, PICK = 20261227, 25
PRIVATE = Path.home() / "Hackathons/_coord/out/badseed/hand-check-25"
COLUMNS = ["row", "listing", "shop", "link", "page_title", "plant", "states_that_list_it", "state_rule_quoted", "what_the_page_says_about_states", "ai_call", "why", "mark_right_or_wrong", "note"]
CALL = {
    "no state list": ("NOT A FIND: the page names no states", "The page never says which states it won't ship to, so I couldn't tell and counted it as no."),
    "shop says it cannot sell it": ("NOT A FIND: the shop won't sell it", "The page says this plant can't be bought there."),
    "blocked": ("NOT A FIND: only sent inside California", "Every size on the page is California truck delivery only, or the page blocks the states that list the plant."),
    "blocked in every listing state": ("NOT A FIND: the shop already blocks those states", "Every state that lists the plant is one the page won't ship to."),
    "open, sale not banned": ("NOT A FIND: open, but selling isn't banned there", "The page leaves a listing state open, but that state's rule doesn't ban selling it now."),
    "hit": ("FIND: open in a state that bans selling it", "The page has a state list, and it leaves out a state whose rule bans selling this plant."),
}


SHOW = {"nj_pl2025c290.txt": "no person shall sell"}  # the check's own quote there is only the law's title, so show the line about selling
NO_SALE = {x["id"]: x["no_sale"] for x in json.loads((AUDIT / "out/facts.json").read_text()) if x["no_sale"]}


def picks(rows):
    return random.Random(SEED).sample(sorted(r["id"] for r in rows), PICK)


def sale_rules():
    """The rule quotes the check itself used, with the words around each one. (state, plant) -> (what it says, quote)"""
    sys.path.insert(0, str(AUDIT / "scripts"))
    import judge
    flat = lambda s: re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s)).replace("\ufffd", " "))
    out = {}
    for key, (says, file, quote) in judge.SALE.items():
        quote = SHOW.get(file, quote)
        text = flat((AUDIT / "rules" / file).read_text(errors="replace")) if file else ""
        at = text.lower().find(flat(quote).lower()) if text else -1
        out[key] = (says, "..." + text[max(0, at - 160):at + len(quote) + 160].strip() + "..." if at >= 0 else quote)
    return out


def list_rows(bundle):
    symbols, rows = {}, {}
    for t in bundle["taxa"]:
        for name in [t["accepted_name"], *t["synonyms"]]:
            symbols.setdefault(name.lower(), t["usda_symbol"])
    for e in bundle["entries"]:
        rows.setdefault((e["usda_symbol"], e["state"]), []).append(e)
    return lambda plant, state: rows.get((symbols.get(plant.lower()), state), [])


def rule_text(r, find_rows, sale):
    parts, gaps = [], []
    for state in r["law"]:
        found = [e for e in find_rows(r["species"], state) if e["legal_effect"] != "advisory"] or find_rows(r["species"], state)
        if state in r["says"]:
            says, quote = sale[(state, r["species"])]
            parts.append(f"{state} (checked for selling: {says}): \"{quote}\"" + (f" [{found[0]['source_url']}]" if found else ""))
        elif found:
            e = found[0]
            quote = f"\"{e['sale_quote']}\"" if e.get("sale_quote") else f"listed as \"{re.sub(r'[ .]{4,}', ' ... ', e['listed_as'])}\" (no line about selling saved)"
            parts.append(f"{state}, {e['list_name']}: {quote} [{e['source_url']}]")
        else:
            gaps.append(state)
            parts.append(f"{state}: on the list on the day of the check, but I have no row to quote in the app's data now")
    return parts, gaps


def sheet_row(n, r, find_rows, sale):
    parts, gaps = rule_text(r, find_rows, sale)
    call, why = CALL[r["outcome"]]
    if r["outcome"] == "hit":
        why += " Open and banned: " + ", ".join(s for s, v in r["says"].items() if v == "banned") + "."
    page = r["state_words"] or NO_SALE.get(r["id"]) or ("Nothing about states." if r["outcome"] == "no state list" else "")
    return dict(zip(COLUMNS, [n, r["id"], r["host"], r["url"], r["title"], r["species"].capitalize(), " ".join(r["law"]), "\n".join(parts), page, call, why, "", ""])), gaps


STYLE = """body{font:17px/1.5 system-ui;margin:0 auto;max-width:860px;padding:24px;background:#f4f1ea;color:#1d2a1f}
p{overflow-wrap:anywhere}section{background:#fff;border-radius:14px;padding:18px 22px;margin:18px 0}h2{margin:0 0 6px;font-size:21px}p{margin:8px 0}
.call{background:#e4efdf;border-radius:8px;padding:8px 12px;font-weight:600}.find{background:#ffe0cf}label{margin-right:22px;font-weight:600}
input[type=text]{width:100%;box-sizing:border-box;font:inherit;padding:8px;border:0;border-radius:8px;background:#f4f1ea;margin-top:8px}
button{font:inherit;font-weight:600;padding:12px 18px;border:0;border-radius:10px;background:#24512f;color:#fff}details{margin:8px 0}a{color:#1d5b86}textarea{width:100%;height:160px}"""
SCRIPT = """const K=document.body.dataset.key,saved=JSON.parse(localStorage.getItem(K)||'{}');
const show=()=>{const v=Object.values(saved).filter(x=>x.mark);document.getElementById('n').textContent=v.length+' marked, '+v.filter(x=>x.mark==='wrong').length+' wrong'};
document.querySelectorAll('section[data-id]').forEach(s=>{const id=s.dataset.id,v=saved[id]||{};
s.querySelectorAll('input').forEach(i=>{if(i.type==='radio')i.checked=v.mark===i.value;else i.value=v.note||'';
i.addEventListener('input',()=>{const c=s.querySelector('input:checked');saved[id]={mark:c?c.value:'',note:s.querySelector('input[type=text]').value};localStorage.setItem(K,JSON.stringify(saved));show()})})});show();
document.getElementById('get').onclick=()=>{const t=document.getElementById('out');t.hidden=false;t.value=Object.entries(saved).map(([k,v])=>k+','+v.mark+','+v.note).join('\\n');t.select()}"""


def page(title, intro, rows, key):
    e = lambda s: html.escape(str(s))
    body = []
    for r in rows:
        rules = "".join(f"<p>{e(p)}</p>" for p in r["state_rule_quoted"].split("\n"))
        link = e(r["link"]) if r["link"].startswith("https://") else ""
        body.append(f"""<section data-id="{e(r['listing'])}"><h2>{r['row']}. {e(r['plant'])}</h2><p>{e(r['page_title'])}<br><a href="{link}" target="_blank" rel="noreferrer noopener">Open the page at {e(r['shop'])}</a></p>
<p><b>What the page said about states:</b> {e(r['what_the_page_says_about_states'])}</p><p><b>Listed by:</b> {e(r['states_that_list_it'])}</p><details{' open' if r['ai_call'].startswith('FIND') else ''}><summary>The state rules, quoted</summary>{rules}</details>
<p class="call{' find' if r['ai_call'].startswith('FIND') else ''}">{e(r['ai_call'])}</p><p>{e(r['why'])}</p>
<label><input type="radio" name="{e(r['listing'])}" value="right"> Right</label><label><input type="radio" name="{e(r['listing'])}" value="wrong"> Wrong</label><label><input type="radio" name="{e(r['listing'])}" value="can't tell"> Can't tell</label><input type="text" placeholder="Note, if wrong" aria-label="Note"></section>""")
    return f"""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>{e(title)}</title><style>{STYLE}</style><body data-key="{e(key)}"><h1>{e(title)}</h1>{intro}<p><b id="n"></b></p>{''.join(body)}
<p><button id="get">Get my marks to copy</button></p><textarea id="out" hidden aria-label="Your marks"></textarea><script>{SCRIPT}</script></body></html>"""


def main():
    everyone = counted()
    by_id, chosen = {r["id"]: r for r in everyone}, picks(everyone)
    if "--ids" in sys.argv:
        return print(" ".join(chosen))
    find_rows, sale = list_rows(json.loads((ROOT / "public-data/live/bundle.json").read_text())), sale_rules()
    others = sorted(r["id"] for r in everyone if r["outcome"] == "hit" and r["id"] not in chosen)
    PRIVATE.mkdir(parents=True, exist_ok=True)
    steps = """<p><b>PRIVATE: real shop names. Don't post or share this page.</b></p><p>For each one: open the page, check that the plant is the one named here, and look for any words about states it won't ship to. Then mark whether the call in the box is right. Shops change their pages, so if the page is gone or different now, pick "Can't tell".</p>"""
    for name, title, ids, note in (
        ("hand-check-25", "25 listings to check", chosen, f"<p>These {PICK} were picked at random from the {len(everyone)} listings I counted (seed {SEED}). About 15 minutes. When a page names no states, the rule doesn't change my call, so you only need the page.</p>"),
        ("extra-finds", "Extra, if you have time: the other finds", others, "<p>These are the finds that weren't in the random 25. Keep their marks apart: they weren't picked at random.</p>"),
    ):
        made = [sheet_row(n, by_id[i], find_rows, sale) for n, i in enumerate(ids, 1)]
        rows = [m[0] for m in made]
        with open(PRIVATE / f"{name}.csv", "w", newline="", encoding="utf-8-sig") as f:
            w = csv.DictWriter(f, COLUMNS); w.writeheader(); w.writerows(rows)
        (PRIVATE / f"{name}.html").write_text(page(title, steps + note, rows, f"badseed-{name}-{SEED}"))
        print(f"{name}: {len(rows)} rows, {sum(len(m[1]) for m in made)} state rules with no row to quote -> {PRIVATE / name}.html and .csv")


if __name__ == "__main__":
    main()
