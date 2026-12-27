"""T4 of docs/checks/untested-plan.md: search the saved pages I counted as "no state list" for any limit on states that I missed.
The lines go to a private folder, because they are shop text. Only counts go in this repo.
  python3 scripts/checks/state_notes.py          find the lines and save them
  python3 scripts/checks/state_notes.py --count  add up the calls after every line has been read
The count adds two things thought of after the search ran: how many of the 46 pages with a known note the same search finds,
and a wider look for one state code on its own, which is how the page it can't find writes its note."""
import collections, hashlib, html, json, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from whole_pages import ROOT, counted, saved

PRIVATE = Path.home() / "Hackathons/_coord/out/badseed/state-notes"
OUT = ROOT / "docs/checks/runs/state-notes.json"
CODES = "AL|AK|AZ|AR|CA|CO|CT|DE|DC|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY"
NAMES = "|".join(sorted(json.loads((ROOT / "lib/states.json").read_text()).values(), key=len, reverse=True))
STATE = re.compile(rf"\b(?:{NAMES})\b|(?<![A-Za-z])(?:{CODES})(?:[\s,;/|&\"'\\]+(?:(?i:and|or)\s+)?(?:{CODES}))+(?![A-Za-z])|\b[Tt][Oo]:?\s+(?:{CODES})\b")
SELLING = re.compile(r"(?i)\b(?:ship|deliver|sell|sold|sale|order|restrict|prohibit|cannot|can[’']?t|not available|unavailable|illegal|banned|quarantine|allowed|permit|exclud|only)\w*")
NEAR = 200
ONE_CODE = re.compile(rf"(?<![A-Za-z0-9_\-/.&=#])(?:{CODES})(?![A-Za-z0-9_\-=/])")


def lines(raw):
    """Every place where a state sits near a shipping or selling word, in the page's text and in its code."""
    text = html.unescape(re.sub(r"(?s)<[^>]+>", " ", re.sub(r"(?is)<(script|style)\b.*?</\1>", " ", raw)))
    for where, body in (("text", text), ("code", html.unescape(raw))):
        body = re.sub(r"\s+", " ", body)
        for m in STATE.finditer(body):
            around = body[max(0, m.start() - NEAR):m.end() + NEAR]
            if SELLING.search(around):
                yield where, m[0], around


def one_code_lines(raw):
    """After the fact: one state code on its own near a shipping or selling word, in the page's text."""
    body = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", html.unescape(raw)))
    for m in ONE_CODE.finditer(body):
        around = body[max(0, m.start() - NEAR):m.end() + NEAR]
        if SELLING.search(around):
            yield m[0], around


def main():
    rows = [r for r in counted() if r["outcome"] == "no state list"]
    if len(rows) != 146:
        raise SystemExit(f"Expected 146 pages, got {len(rows)}")
    found, pages = collections.OrderedDict(), set()
    for r in rows:
        for where, state, around in lines(saved(r["url"]).read_bytes().decode("utf-8", "replace")):
            pages.add(r["id"])
            key = hashlib.sha1((r["host"] + re.sub(r"\d+", "#", around)).encode()).hexdigest()[:10]
            f = found.setdefault(key, dict(key=key, shop=r["host"], where=where, state=state, line=around, pages=[]))
            if r["id"] not in f["pages"]:
                f["pages"].append(r["id"])
    calls = PRIVATE / "calls.json"
    if "--count" not in sys.argv:
        PRIVATE.mkdir(parents=True, exist_ok=True)
        (PRIVATE / "lines.json").write_text(json.dumps(list(found.values()), indent=1, ensure_ascii=False))
        print(f"{len(rows)} pages, {len(pages)} with a line to read, {len(found)} different lines -> {PRIVATE / 'lines.json'}")
        return
    called = json.loads(calls.read_text())  # line key -> "limit" or why it isn't one
    unread = [k for k in found if k not in called]
    if unread:
        raise SystemExit(f"{len(unread)} lines haven't been read")
    page = lambda r: saved(r["url"]).read_bytes().decode("utf-8", "replace")
    known = [r for r in counted() if r["outcome"] != "no state list"]
    codes = [(r["id"], *hit) for r in rows for hit in one_code_lines(page(r))]
    (PRIVATE / "one-code.txt").write_text("\n".join(" | ".join(c) for c in codes))
    limited = sorted({p for k, f in found.items() if called[k] == "limit" for p in f["pages"]})
    label = {p for k, f in found.items() if called[k] == "a New York label note" for p in f["pages"]}
    out = dict(pages=len(rows), pages_with_a_line=len(pages), different_lines=len(found), read=len(found), pages_with_a_missed_limit=len(limited),
               why_not=dict(sorted(collections.Counter(called[k] for k in found if called[k] != "limit").items())), label_note_pages=len(label), passed=not limited,
               after_the_fact=dict(pages_with_a_known_note=len(known), search_finds=sum(any(lines(page(r))) for r in known),
                                   one_code_pages=len({c[0] for c in codes}), one_code_lines=len(codes),
                                   one_code_limits=called["one-code lines that are limits"]))
    OUT.write_text(json.dumps(out, indent=1) + "\n")
    print(json.dumps(out, indent=1), "\nprivate, missed on:", limited)


if __name__ == "__main__":
    main()
