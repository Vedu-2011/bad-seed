"""Same scene, same clock: the clips in the video (v6/clips, first made for v5) against a new recording of today's build (v6/recheck).
python3 compare.py <scene ...>. Every half second it takes the best match within +-1 s at 30 frames a second (a busy Mac moves a scroll
or the cursor a little) and prints the seconds that still differ. A scroll can blur up to 1.5 s in a row. Longer than that, or a
different first or last frame, means the page itself changed: CHANGED, exit 1."""
import subprocess, sys, numpy as np
from pathlib import Path
V = Path.home() / "Hackathons/_data/cracklehacks/video"; W, H = 640, 360
bad = 0
def frames(p):
    b = subprocess.run(["ffmpeg", "-loglevel", "error", "-threads", "2", "-i", str(p), "-vf", f"fps=30,scale={W}:{H}:flags=area,format=gray", "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(b, np.uint8).reshape(-1, H, W).astype(np.int16)
for s in sys.argv[1:]:
    a, b = frames(V / f"v6/clips/{s}.mp4"), frames(V / f"v6/recheck/{s}.mp4"); out = []
    for i in range(0, len(a), 15):
        # share of pixels that differ clearly; the drawn cursor and click ring are under 0.6% of the frame
        d = min(float((abs(a[i] - b[j]) > 24).mean()) for j in range(max(0, i - 30), min(len(b), i + 31)))
        out.append(d * 100)
    print(s, "frames", len(a), len(b), "| worst %.2f%%" % max(out), "| over 0.6%:", over := [(i / 2, round(d, 2)) for i, d in enumerate(out) if d > .6], flush=True)
    run = most = 0
    for d in out: run = run + 1 if d > .6 else 0; most = max(most, run)
    changed = len(a) != len(b) or most > 3 or out[0] > .6 or out[-1] > .6; bad += changed; print("  ", s, "CHANGED" if changed else "SAME", flush=True)
sys.exit(bool(bad))
