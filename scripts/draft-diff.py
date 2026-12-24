"""Compares two outputs of draft-shots.mjs: where each part sits, its font, and how many pixels differ.
usage: python3 scripts/draft-diff.py <folder> <draft name> <app name>   (needs Pillow)"""
import json, sys
from PIL import Image, ImageChops
folder, a, b = sys.argv[1:4]
A, B = (json.load(open(f"{folder}/{n}-boxes.json")) for n in (a, b))
def visible(rows): return [r for r in rows if r["text"] or r["w"]]
def key(r): return r["el"].split(".")[1].removeprefix("hm-") or r["el"].split(".")[0]
ALIAS = {"panel": "stage", "list": "tool", "row": "li", "foot": "footer"}
for w in ("375", "1440"):
    pools = {}
    for r in B[w]: pools.setdefault(ALIAS.get(key(r), key(r)), []).append(r)
    print(f"== {w}: draft {len(A[w])} parts, app {len(B[w])}")
    shift = 0
    for r in A[w]:
        k = ALIAS.get(key(r), key(r)); pool = pools.get(k) or []
        if not pool: print("  MISSING", k, r["text"]); continue
        s = pool.pop(0)
        d = {f: s[f] - r[f] for f in "xywh" if s[f] != r[f]}
        d["y"] = d.get("y", 0) - shift
        if abs(d["y"]) <= 0: d.pop("y")
        else: shift += d["y"]
        for f in ("font", "color"):
            if s[f] != r[f]: d[f] = f"{r[f]} -> {s[f]}"
        if d: print("  ", k, repr(r["text"]), d)
    ia, ib = (Image.open(f"{folder}/{n}-{w}.png").convert("RGB") for n in (a, b))
    fa, fb = (Image.open(f"{folder}/{n}-{w}-first.png").convert("RGB") for n in (a, b))
    diff = ImageChops.difference(fa, fb).convert("L").point(lambda v: 255 if v > 24 else 0)
    print(f"  size {ia.size} -> {ib.size}; first screen {diff.histogram()[255] / (fa.width * fa.height):.2%} of pixels differ, in {diff.getbbox()}")
