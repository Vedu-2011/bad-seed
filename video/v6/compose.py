"""Bad Seed v6: clips + cards + captions + his own voice + the self-made music bed. No AI voice. At most 4 encoder threads."""
import json, os, sys, subprocess, concurrent.futures as cf
from pathlib import Path
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import compose as C            # the repo's own music, ducking and loudness code
import numpy as np
D = Path.home() / "Hackathons/_data/cracklehacks/video/v6"; HERE = Path(__file__).resolve().parent; T = D / "tmp"; OUT = D.parent / (os.environ.get("NAME", "bad-seed-v6-draft-voice") + ".mp4")
P = json.loads((D / "plan.json").read_text()); FPS = 30; F = lambda t: int(round(t * FPS))
# camera: (time, seconds to get there, zoom, across 0..1, down 0..1)
CAM = {
 "b-shop": [(0, 0, 1, 1, 1), (8.1, .9, 1.5, 1, 1), (10.9, .7, 1.5, 1, 0), (23.2, .7, 1.5, 1, 1), (26.2, .7, 1.5, 1, 0)],
 "c-advice": [(0, 0, 1.5, 1, 1), (1.9, .7, 1.5, 1, .5)],
 "d-fix": [(0, 0, 1.5, 1, .2), (2.5, .8, 1.5, 1, .5), (9.2, .9, 1.5, 1, .42)],
 "e-report": [(0, 0, 1.5, 1, .2), (2.2, .9, 1.5, 1, 0)],
 "f-canttell": [(0, 0, 1, 1, 1), (.3, .8, 1.5, 1, 1), (5.9, .7, 1.5, 1, .67)],
 "h-audit": [(0, 0, 1, 0, 0)],
 "x-home": [(0, 0, 1, 0, 0)],
 "i-lists": [(0, 0, 1, .5, 1), (3.2, .9, 1.3, .5, .6)],
}
def expr(k, i):
    e = f"{k[0][i]}"
    for a, b in zip(k, k[1:]):
        if b[i] != a[i]:
            u = f"clip((t-{b[0]})/{b[1]},0,1)"; e += f"+({b[i] - a[i]:.4f})*{u}*{u}*(3-2*{u})"
    return e
def seg(s):
    sid, shot, L = s["id"], s["shot"], s["length"]; n = F(s["end"]) - F(s["start"]); dst = T / f"seg-{sid}.mp4"
    hold = f"tpad=stop_mode=clone:stop_duration=2"
    if shot.startswith("card:"): inp = ["-i", D / f"clips/card-{shot[5:]}.mp4"]; g = f"[0:v]fps={FPS},{hold},setsar=1[v]"
    elif shot == "popup":
        inp = ["-sseof", "-0.2", "-i", D / "clips/i-lists.mp4", "-i", D / "clips/j-popup.mp4"]
        g = (f"[0:v]scale=1920:1080,trim=end_frame=1,boxblur=30:2,eq=brightness=-0.12:saturation=0.7,tpad=stop_mode=clone:stop_duration={L + 1}[bg];"
             f"[1:v]fps={FPS},{hold},pad=iw+20:ih+20:10:10:color=0xF1EBD2[p];[bg][p]overlay=930:70:eof_action=repeat,setsar=1[v]")
    else:
        k = CAM[sid]; z, x, y = (f"'{expr(k, i)}'" for i in (2, 3, 4)); z = z.strip("'"); x = x.strip("'"); y = y.strip("'")
        inp = ["-i", D / f"clips/{sid}.mp4"]
        g = (f"[0:v]fps={FPS},{hold},scale=w='2*round(960*({z}))':h='2*round(540*({z}))':eval=frame:flags=bicubic,"
             f"crop=1920:1080:x='(iw-1920)*({x})':y='(ih-1080)*({y})',setsar=1[v]")
    # crop reads iw/ih once, so give it the live zoom instead
    if shot.startswith("clip:"):
        g = g.replace("(iw-1920)", f"(1920*({z})-1920)").replace("(ih-1080)", f"(1080*({z})-1080)")
    # same picture, same length, same camera: keep the piece from last time
    key = json.dumps([n, g, [[str(x), x.stat().st_mtime] for x in inp if isinstance(x, Path)]]); kf = dst.with_suffix(".key")
    if dst.exists() and kf.exists() and kf.read_text() == key: return dst
    kf.unlink(missing_ok=True)
    C.run(["ffmpeg", "-y", "-loglevel", "error", *map(str, inp), "-filter_complex_threads", "1", "-filter_complex", g, "-map", "[v]", "-frames:v", str(n), "-an",
           "-threads", "2", "-c:v", "libx264", "-preset", "medium", "-crf", "14", "-pix_fmt", "yuv420p", "-r", str(FPS), str(dst)])
    kf.write_text(key); return dst
def captions():
    ev = []; zoomed = {"c-advice", "d-fix", "e-report", "f-canttell"}
    for s in P["scenes"]:
        rows = [(l["start"], l["start"] + l["dur"], l["cap"], "cap") for l in s["lines"]] + [(n["start"], n["end"], n["text"], "note") for n in s["notes"]]
        rows.sort()
        for i, (a, b, text, kind) in enumerate(rows):
            nxt = rows[i + 1][0] - .08 if i + 1 < len(rows) else s["end"] - .05
            a = max(0, a - .08) if kind == "cap" else a
            b = b if kind == "note" else (nxt if nxt - b < .7 else min(b + .4, nxt))
            z = s["id"] in zoomed or (s["id"] == "b-shop" and a - s["start"] > 8)
            ev.append({"id": f"c{len(ev):02d}", "a": a, "b": min(b, nxt), "text": text, "kind": kind, "x": 80 if z else 150, "w": 900 if z else (690 if s["shot"] == "popup" else 1120),
                       "extra": "l457" if s["id"] == "b-shop" and i < 2 else "pop" if s["shot"] == "popup" else ""})
    # keep the 457 and popup labels up between their lines
    st = {s["id"]: s for s in P["scenes"]}; b0 = st["b-shop"]["start"]; j = st["j-popup"]; track, cur = [], 0.0
    ev += []; extra = [{"id": "blank", "text": "", "extra": ""}, {"id": "l457", "text": "", "extra": "l457"}, {"id": "pop", "text": "", "extra": "pop"}]
    (T / "caps.json").write_text(json.dumps(ev + extra)); print(C.run(["node", str(HERE / "caps.mjs")], True))
    def gap(a, b):
        cuts = sorted({a, b, *[x for x in (b0, b0 + 7.0, j["start"], j["end"]) if a < x < b]})
        for u, v in zip(cuts, cuts[1:]):
            m = (u + v) / 2; track.append(("l457" if b0 < m < b0 + 7.0 else "pop" if j["start"] < m < j["end"] else "blank", v - u))
    for e in ev:
        if F(e["a"]) > F(cur): gap(cur, e["a"])
        track.append((e["id"], e["b"] - max(cur, e["a"]))); cur = e["b"]
    gap(cur, P["total"]); track.append(("blank", 1))
    (T / "caps.txt").write_text("".join(f"file '{T}/caps/{i}.png'\nduration {d:.3f}\n" for i, d in track) + f"file '{T}/caps/blank.png'\n")
    C.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(T / "caps.txt"), "-vf", f"fps={FPS},format=argb", "-frames:v", str(F(P["total"])), "-threads", "2", "-c:v", "qtrle", str(T / "caps.mov")])
    ts = lambda t: f"{int(t // 3600):02d}:{int(t % 3600 // 60):02d}:{int(t % 60):02d},{int(round(t % 1 * 1000)) % 1000:03d}"
    (OUT.with_suffix(".srt")).write_text("".join(f"{i}\n{ts(e['a'])} --> {ts(e['b'])}\n{e['text']}\n\n" for i, e in enumerate(ev, 1)))
def duck(tl, n):
    """Same curve as the repo's duck_curve (0.25 s moving average), done with a running sum so it takes a second, not minutes."""
    g = np.ones(n, dtype=np.float64); r = int(.25 * C.SR)
    for l in C.all_lines(tl):
        a, b = int((l["start"] - .15) * C.SR), int((l["start"] + l["dur"] + .15) * C.SR); g[max(0, a):b] = np.minimum(g[max(0, a):b], C.MUSIC_UNDER_VOICE)
    c = np.concatenate([[0.0], np.cumsum(g)]); hi = np.arange(n) + (r - 1) // 2 + 1; lo = hi - r
    return ((c[np.clip(hi, 0, n)] - c[np.clip(lo, 0, n)]) / r).astype(np.float32)
def audio():
    music = C.make_music(P["total"]); n = len(music)
    voice = {l["n"]: D / f"voice/{l['n']:02d}.wav" for s in P["scenes"] for l in s["lines"]}
    stem = C.place_voice(P, voice)[:n]; stem *= min(1.0, .89 / max(1e-9, float(np.abs(stem).max())))
    mix = music * duck(P, n)[:, None] * .6 + stem[:, None]; mix *= min(1.0, .89 / float(np.abs(mix).max()))
    C.write_wav(T / "mix-raw.wav", mix); C.loudnorm(T / "mix-raw.wav", T / "mix.wav")
if __name__ == "__main__":
    with cf.ThreadPoolExecutor(2) as ex:     # two at a time, two threads each
        jobs = [ex.submit(captions), ex.submit(audio), *[ex.submit(seg, s) for s in P["scenes"] if len(sys.argv) < 2 or s["id"] in sys.argv[1:]]]
        [j.result() for j in jobs]
    (T / "list.txt").write_text("".join(f"file '{T}/seg-{s['id']}.mp4'\n" for s in P["scenes"]))
    tot = P["total"]
    C.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(T / "list.txt"), "-i", str(T / "caps.mov"), "-i", str(T / "mix.wav"),
           "-filter_complex_threads", "2", "-filter_complex", f"[0:v]fade=t=out:st={tot - .8}:d=0.8[a];[a][1:v]overlay=0:0:format=auto,scale=in_range=pc:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p[v]",
           "-map", "[v]", "-map", "2:a", "-t", f"{tot:.3f}", "-threads", "4", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(OUT)])
    rep = {"out": str(OUT), "runtime": round(C.media_duration(OUT), 2), "lufs": C.integrated_lufs(OUT), "scenes": P["scenes"]}
    OUT.with_suffix(".json").write_text(json.dumps(rep, indent=1, ensure_ascii=False)); print({k: rep[k] for k in ("out", "runtime", "lufs")})
