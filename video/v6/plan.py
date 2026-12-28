"""Bad Seed v6 timeline. Voice = his own takes (voice/NN.wav). Times inside a scene are seconds from its start."""
import json, os, wave
from pathlib import Path
D = Path.home() / "Hackathons/_data/cracklehacks/video/v6"
dur = lambda n: (lambda w: w.getnframes() / w.getframerate())(wave.open(str(D / f"voice/{n:02d}.wav")))
CAP = {
 1: "457 plants are listed noxious or invasive in California.", 2: "Online shoppers can still buy some.",
 3: "Bad Seed, my Chrome extension, flagged one on this demo shop.", 4: "It's tree of heaven.",
 5: "In California, it's on the noxious weed list, which is law.", 6: "The card shows every list it's on, with the source.",
 7: "Every state has its own rules.",
 8: "I switched to Pennsylvania, and the answer changes: banned from sale, with the state's own words.",
 9: "It only says “banned” when I have a line to quote.",
 10: "In California, butterfly bush is on an advice list, not a law, so that's what it says.",
 11: "One click fixes my cart.",
 12: "It suggests plants that USDA lists as native to my state, and never one that's on my state's list.",
 13: "For tree of heaven, Dr. Cynthia Huebner, a USDA Forest Service botanist, told me what to do with the cut wood before planting.",
 14: "Her advice is right in the card.",
 15: "It also drafts a report to the state's plant office, with the list row and the page link.",
 16: "I check it and send it myself.", 18: "Shop titles are messy.",
 22: "Then I read the public pages of 6 real online plant shops.",
 23: "6 of 74 listings whose pages name a regulated plant leave open a state where that state's sale ban is in force today.",
 24: "I placed no orders, so this shows what the pages allow, not what was delivered.",
 25: "Every answer comes from 85 plant lists for 48 states, Washington, D.C. and the federal government, checked December 20th to 23rd.",
 27: "Pick your state once, and it runs on your computer.",
 28: "It only reads the page you have open, and nothing is sent anywhere.",
 29: "Bad Seed. Know what you're planting before you buy it.", 30: "Try the demo shop at bad-seed.vercel.app",
}
# id, picture, length, voice [(line, at)], silent notes [(from, to, text)]
S = [
 ("a-open", "card:open", 8.6, [], []),
 ("b-shop", "clip:b-shop", 31.6, [(1, .4), (2, 5.4), (3, 11.0), (4, 15.1), (5, 16.3), (6, 20.1), (7, 23.2), (8, 25.2)],
  [(8.2, 10.8, "It asks first. That's the plant, so I say yes.")]),
 ("c-advice", "clip:c-advice", 9.0, [(9, .5), (10, 2.8)], []),
 ("d-fix", "clip:d-fix", 20.2, [(11, .4), (12, 2.4), (13, 9.3), (14, 17.8)], []),
 ("e-report", "clip:e-report", 7.9, [(15, .4), (16, 5.4)], []),
 ("f-canttell", "clip:f-canttell", 9.2, [], [(.5, 3.4, "No match? It says “Can't tell”."), (3.7, 8.9, "I type the plant's name, and it checks the one I picked.")]),
 ("g-test", "card:test", 17.0, [(18, .4)], []),
 ("h-audit", "clip:h-audit", 18.8, [(22, .5), (23, 4.3), (24, 12.4)], []),
 ("i-lists", "clip:i-lists", 12.0, [(25, .5)], [(9.6, 11.8, "More than 1,200 automated tests check the app.")]),
 ("j-popup", "popup", 7.6, [(27, .4), (28, 3.1)], []),
 ("k-end", "card:end", 9.0, [(29, .5), (30, 4.2)], []),
]
# HOME-PAGE SCENE, the only one that shows "/". Off unless HOME_SCENE=1. Silent, so it needs no new voice line. finish.sh films it last.
if os.environ.get("HOME_SCENE") == "1":
    S.insert([s[0] for s in S].index("g-test"), ("x-home", "clip:x-home", 11.4, [], [(3.1, 7.1, "No extension? Paste a list on the website."), (7.6, 11.1, "It asks about every plant here too.")]))
t, scenes = 0.0, []
for sid, shot, length, lines, notes in S:
    L = [{"n": n, "start": round(t + a, 3), "dur": round(dur(n), 3), "cap": CAP[n], "say": CAP[n]} for n, a in lines]
    for x, y in zip(L, L[1:]): assert y["start"] > x["start"] + x["dur"] + .1, (sid, x, y)
    if L: assert L[-1]["start"] + L[-1]["dur"] < t + length - .2, (sid, L[-1])
    scenes.append({"id": sid, "shot": shot, "start": round(t, 3), "end": round(t + length, 3), "length": length, "lines": L,
                   "notes": [{"start": round(t + a, 3), "end": round(t + b, 3), "text": x} for a, b, x in notes]})
    t += length
(D / "plan.json").write_text(json.dumps({"total": round(t, 3), "scenes": scenes}, indent=1, ensure_ascii=False))
print("total", round(t, 2), [(s["id"], s["start"]) for s in scenes])
