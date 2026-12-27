"""Put every result of docs/checks/untested-plan.md in one place. Reads docs/checks/runs/*.json and the plan, and writes
docs/checks/untested-results.json (the pages read this one) and docs/checks/untested-results.md (for people).
No result is typed in here: change a run file and run this again.
  python3 scripts/checks/results.py"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CHECKS = ROOT / "docs/checks"
RAN = {"T2", "T3", "T4", "T5", "T6"}  # T1's files aren't on this computer, and T7 waits for a person


def run(name):
    return json.loads((CHECKS / f"runs/{name}.json").read_text())


def plan_lines():
    """(number, where, what it admits, which test) for every line in the plan's table."""
    rows = [[c.strip() for c in l.strip().strip("|").split("|")] for l in (CHECKS / "untested-plan.md").read_text().splitlines() if re.match(r"\| \d+ \|", l)]
    if any(len(r) != 4 for r in rows):
        raise SystemExit("A plan line doesn't have 4 columns")
    return rows


def pct(k, n):
    return round(100 * k / n, 1)


def build():
    key, why, two, notes = run("answer-key"), run("answer-key-followup"), run("set2"), run("state-notes")
    pages, states, latin, plan = run("whole-pages"), run("state-answers"), run("state-answers-latin"), plan_lines()
    names, old = key["common_names"], key["earlier_100"]
    big, rest = pages["after_the_fact"]["biggest_shop"], pages["after_the_fact"]["other_shops"]
    none = states["names_no_plant"]
    cant = [r for r in states["rows"] if r["differs_on"] == "listed or not"]
    if any(r["app"] != "CT" for r in cant):
        raise SystemExit("A state answer differs for a reason the text doesn't cover")
    return dict(
        ran_on="2026-12-27", reader_commit=two["reader_commit"],
        lines=dict(found=len(plan), tested=sum(bool(RAN & set(re.findall(r"T\d", r[3]))) for r in plan)),
        recount_of_6=dict(ran=False, needs="the first check's files, which are on the MacBook"),
        answer_key=dict(titles=names["titles"], agree=names["agree"], disagree=names["disagree"], can_check=names["can_check"], cannot_check=names["cannot_check"],
                        agree_pct=pct(names["agree"], names["can_check"]), bar_pct=90, passed=names["agree"] >= .9 * names["can_check"]),
        answer_key_names=dict(right=key["real_names"]["right"], of=key["real_names"]["of"], passed=key["real_names"]["right"] == key["real_names"]["of"]),
        answer_key_lists=dict(right=key["listed_or_not"]["right"], of=key["listed_or_not"]["of"], passed=key["listed_or_not"]["right"] == key["listed_or_not"]["of"],
                              whole_genus=why["whole_genus_on_a_list"], other_name=why["listed_under_another_name"], not_explained=why["not_explained"]),
        earlier_100=dict(titles=old["titles"], agree=old["agree"], disagree=old["disagree"], can_check=old["can_check"], cannot_check=old["cannot_check"],
                         agree_pct=pct(old["agree"], old["can_check"]), bar_pct=90, passed=old["agree"] >= .9 * old["can_check"]),
        set2={k: {f: two[k][f] for f in ("titles", "one_plant", "right", "wrong", "cant_tell", "passed")} for k in ("paste_box", "extension")},
        state_notes=dict(pages=notes["pages"], lines_read=notes["read"], pages_with_a_line=notes["pages_with_a_line"], missed=notes["pages_with_a_missed_limit"], passed=notes["passed"],
                         known=notes["after_the_fact"]["pages_with_a_known_note"], known_found=notes["after_the_fact"]["search_finds"]),
        whole_pages=dict(pages=pages["pages"], shops=pages["shops"], right=pages["right"], right_pct=pct(pages["right"], pages["pages"]), different_plant=pages["different_plant"],
                         cant_tell=pages["cant_tell"], range_95=pages["right_95"], range_95_by_shop=pages["right_95_whole_shops"], bar_pct=50, passed=pages["passed"],
                         biggest_shop=dict(pages=big["pages"], right=big["right"]), other_shops=dict(pages=rest["pages"], right=rest["right"])),
        state_answers=dict(cells=states["cells"], typed=states["plants"], plants=states["plants"] - len(none["inputs"]), not_a_plant=len(none["inputs"]), states=states["states"], same=states["same_kind"], same_pct=pct(states["same_kind"], states["cells"]),
                           same_words=states["same_words"],
                           plants_only=dict(cells=states["cells"] - none["cells"], same=states["same_kind"] - none["same_kind"], same_pct=pct(states["same_kind"] - none["same_kind"], states["cells"] - none["cells"])),
                           cant_tell=len(cant), shared_names=sorted({r["input"] for r in cant}, key=str.lower), missed_law_list=states["app_missed_a_law_list"],
                           bar_pct=95, passed=states["passed"], with_scientific_names=dict(same=latin["same_kind"], same_words=latin["same_words"])),
        hand_check=dict(rows=25, drawn_from=pages["pages"], seed=20261227, done=False),
    )


def verdict(x):
    return "PASS" if x["passed"] else "FAIL"


def markdown(r):
    key, why, two, notes = run("answer-key"), run("answer-key-followup"), run("set2"), run("state-notes")
    pages, states, latin = run("whole-pages"), run("state-answers"), run("state-answers-latin")
    k, l, e, n, w, a = r["answer_key"], r["answer_key_lists"], r["earlier_100"], r["state_notes"], r["whole_pages"], r["state_answers"]
    box, ext, h = r["set2"]["paste_box"], r["set2"]["extension"], r["hand_check"]
    sci = lambda s: s[0].upper() + s[1:]
    disagree = "\n".join(f"| {x['id']} | *{x['answer']}* | {', '.join(x['common_names_found'])} | {', '.join('*' + sci(p) + '*' for p in x['points_to'])} | {x['kind']} |" for x in key["common_names"]["rows"])
    other = "\n".join(f"| {x['id']} | *{x['answer']}* | {x['state']} | *{x['printed_on_the_list_as']}* |" for x in why["other_names"])
    words = {"CT": "can't tell", "LAW": "on a law list", "BAN": "banned from sale", "VAR": "depends on the variety", "ADV": "advice only", "NL": "not listed", "REG": "allowed, with rules"}
    cell = "\n".join(f"| {x['input']} | {x['state']} | {words.get(x['table'], x['table'])} | {words.get(x['app'], x['app'])} | {x['differs_on']} |" for x in states["rows"])
    left = "\n".join(f"| {x['input']} | {x['state']} | {words.get(x['table'], x['table'])} | {words.get(x['app'], x['app'])} |" for x in latin["rows"])
    not_limits = ", ".join(f"{c} {t.removeprefix('a ').removeprefix('an ')}" for t, c in notes["why_not"].items())
    lines = "\n".join(f"| {num} | {where} | {what} | {test} |" for num, where, what, test in plan_lines())
    return f"""# Results: the things my own pages said I didn't test

Run December 27, 2026, on the version that is live (commit `{r['reader_commit']}`). The [plan](untested-plan.md), with every pass mark, was committed first. This file is made by `scripts/checks/results.py` from the files in `runs/`. Claude wrote and ran all of it. **No person has checked it.** Nothing used a paid AI call, and nothing was read from the internet.

I found {r['lines']['found']} lines that admit a gap. The tests that ran touch {r['lines']['tested']} of them.

| Test | Result | Pass mark | |
|---|---|---|---|
| T1. Count the 6 unread listings again | The files aren't on this computer | exactly 6 | **NOT RUN** |
| T2 A. Are the {r['answer_key_names']['of']} answers real plant names? | {r['answer_key_names']['right']} of {r['answer_key_names']['of']} | all | **{verdict(r['answer_key_names'])}** |
| T2 B. Do the answers agree with the common name in the title? | **{k['agree']} of {k['can_check']}** it could check ({k['agree_pct']}%) | {k['bar_pct']}% | **{verdict(k)}** |
| T2 C. Are the "listed" answers on a list, and the others not? | {l['right']} of {l['of']} | all | **{verdict(l)}** |
| T2 D. The same check as B, on the AI's answers for the 100 earlier titles | {e['agree']} of {e['can_check']} it could check ({e['agree_pct']}%) | {e['bar_pct']}% | **{verdict(e)}** |
| T3. The paste box on set 2 | {box['right']} right, {box['wrong']} wrong, {box['cant_tell']} can't tell, of {box['titles']} | 45 right, at most 10% wrong | **{verdict(box)}** |
| T3. The extension on set 2 | {ext['right']} right, {ext['wrong']} wrong, {ext['cant_tell']} can't tell, of {ext['titles']} | 45 right, at most 10% wrong | **{verdict(ext)}** |
| T4. State notes I missed in the second shop check | {n['missed']} missed, on {n['pages']} pages | 0 missed | **{verdict(n)}** |
| T5. The extension on whole shop pages | {w['right']} of {w['pages']} right ({w['right_pct']}%), {w['different_plant']} wrong | half right, at most 5% wrong | **{verdict(w)}** |
| T6. State answers against another table | {a['same']} of {a['cells']} agree ({a['same_pct']}%) | {a['bar_pct']}% | **{verdict(a)}** |
| T7. A sheet for a person | {h['rows']} of the {h['drawn_from']} listings, seed {h['seed']} | none until it's filled in | **WAITING** |

## T1. The 6 unread listings: not run
The first check's files moved to my other computer on December 24. The recount needs these from its `_data/cracklehacks/audit/` folder: `out/listings_raw.jsonl`, `out/law_listed_checked.jsonl`, `out/audit-public.json`, `FACTS.md`, and the `resolver/`, `crawl/` and `cache/` folders. I didn't guess. The page still says 6. Even with the files, the 6 pages may never have been saved, so this can recount them but maybe not read them.

## T2. The answer key for the 200 titles
**B is the main check.** Code found a common name of two or more words in {k['can_check']} of the {k['titles']} titles, and {k['agree']} point to the same plant as my answer. The other {k['cannot_check']} titles can't be checked this way. That's under my {k['bar_pct']}% mark. All {k['disagree']} that disagree:

| Title | My answer | Common name found | What USDA or a state list says that is | How far off |
|---|---|---|---|---|
{disagree}

I'm not calling any of these a mistake or not, because that takes a botanist. Two things to know. *Cyanus segetum* is a newer name for *Centaurea cyanus*, so f064 and f221 are the same plant. And one common name is often used for several plants. With one-word common names, which didn't count, {key['common_names']['one_word']['agree']} agree and {key['common_names']['one_word']['disagree']} don't.

**C** missed on {l['of'] - l['right']} titles, all marked "listed". I looked at why after seeing the result, so it doesn't change the FAIL. On {l['whole_genus']}, a state lists the whole genus, and my check only looked for the species. On {l['other_name']}, the list prints another name or spelling:

| Title | My answer | State | Printed on the list as |
|---|---|---|---|
{other}

{'None are' if l['not_explained'] == 0 else str(l['not_explained']) + ' are'} left without a reason. The check used the December copy of the state lists, a little older than the app's.

**D** agrees on {e['agree']} of {e['can_check']}. The other {e['cannot_check']} of its {e['titles']} plant titles can't be checked this way. I only counted these. That set stays closed, so there are no rows.

## T3. Set 2, once
The sealed files matched their saved hashes, and none of the {box['titles']} titles were already in this repo's code or tests. The {box['titles'] - box['one_plant']} titles that name no single plant all got "Can't tell", which is right. So on the {box['one_plant']} that do, the paste box missed {box['one_plant'] - box['right']} and the extension missed {ext['one_plant'] - ext['right']}. The script only saved counts, and nobody looked at a title. These are made-up titles. Real ones are much harder: see the scores on `/method`. Set 2 is now used up for these two readers.

## T4. The search for missed state notes
Code searched {n['pages']} saved pages, and {n['pages_with_a_line']} had something to read: {n['lines_read']} different lines. Claude read all of them. None keeps the plant out of a state. They are: {not_limits}. The New York notes, on {notes['label_note_pages']} pages, say the state makes the shop label that seed as invasive. They don't say it won't ship. So the 11 of 192 doesn't change.

The closest call is one page. Its code holds a list of states that is switched off. Its text says the largest trees go to California customers only, and that packages ship nationwide. I read that as no limit.

- **A change to the method.** At first the search skipped a state's name if it came right after another one. That could hide a line, so I took it out before reading any. That gave more lines to read, not fewer.
- **How good is the search?** I checked this after the result. On the {n['known']} pages where I already knew of a note, the search finds {n['known_found']}. The one it misses gives a single state code. So I also looked for single codes on the {n['pages']} pages. That gave {notes['after_the_fact']['one_code_lines']} places, some of them maybe in the lines above, and {notes['after_the_fact']['one_code_limits']} of them limit anything.

## T5. Whole shop pages
The extension's own code read the {w['pages']} saved pages, from {w['shops']} shops. It named the right plant on {w['right']}, a different plant on {w['different_plant']}, and said "Can't tell" on {w['cant_tell']}. The 95% range is {w['range_95'][0]:.1f}% to {w['range_95'][1]:.1f}%. If I treat each shop as one group, it's {w['range_95_by_shop'][0]:.1f}% to {w['range_95_by_shop'][1]:.1f}%. {w['different_plant']} wrong out of {pages['named']} could still mean up to {pages['different_of_named_95'][1]:.1f}% wrong.

After the result I looked at why. One shop has {w['biggest_shop']['pages']} of the pages, and the extension reads {w['biggest_shop']['right']} of them. It can't handle how that shop writes its titles and product data. At the other {w['shops'] - 1} shops it's {w['other_shops']['right']} of {w['other_shops']['pages']}. That doesn't change the FAIL.

These pages all print a scientific name, and all their plants are on a law list, so this isn't every shop page. The pages' own scripts didn't run.

## T6. State answers
The other table was made on December 19, before the app had its data, by an AI reading the same official lists. It covers {a['plants']} plants and {a['not_a_plant']} entries that name no single plant ("ivy" and a nonsense word), in {a['states']} states. That's {a['cells']} answers in all. The plan calls them all plants, which was wrong. They agree on listed, not listed or can't tell on {a['same']}, and on the exact words on {a['same_words']}. Without the {a['not_a_plant']} entries it's {a['plants_only']['same']} of {a['plants_only']['cells']} ({a['plants_only']['same_pct']}%), so it fails either way. The app never said "not listed" where the table has a law list. Every one that differs:

| Plant typed | State | The table | The app | Differs on |
|---|---|---|---|---|
{cell}

On all {a['cant_tell']} "listed or not" rows the app said "Can't tell", because {len(a['shared_names'])} common names are shared by several plants: {', '.join(a['shared_names'])}. Two rows need a person to settle: Japanese barberry in Pennsylvania, where the state exempts some varieties, and yellow flag iris in California, where the table says law list and the app says advice.

After the result I ran it again with those {len(a['shared_names'])} typed as scientific names. Then {a['with_scientific_names']['same']} of {a['cells']} agree. What's left:

| Plant | State | The table | The app |
|---|---|---|---|
{left}

Fountain grass is left because the app doesn't know the name *Cenchrus setaceus*. USDA's list still calls it *Pennisetum setaceum*. That's a gap in the app, and I haven't fixed it here.

## T7. What a person still has to do
`scripts/checks/hand_check.py` picks {h['rows']} of the {h['drawn_from']} listings with seed {h['seed']}. The sheet names real shops, so it isn't in this repo. Until a person marks it, the second shop check is still "not checked by a person".

## Every line, and its test
| # | Where (line numbers at commit `{r['reader_commit']}`) | What it admits | Test |
|---|---|---|---|
{lines}
"""


def main():
    r = build()
    made = dict(json=json.dumps(r, indent=1, ensure_ascii=False) + "\n", markdown=markdown(r))
    if "--print" in sys.argv:  # for tests/untested-lines.test.ts, which compares this with the saved files
        return print(json.dumps(made))
    (CHECKS / "untested-results.json").write_text(made["json"])
    (CHECKS / "untested-results.md").write_text(made["markdown"])
    print("Wrote docs/checks/untested-results.json and .md")


if __name__ == "__main__":
    main()
