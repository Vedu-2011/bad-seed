"""Same scene, same clock: the clips in the video (v5) against a new recording of today's build (v6/recheck). python3 compare.py <scene ...>
Every half second it takes the best match within +-0.5 s (a busy Mac moves a scroll or the cursor a little) and prints the seconds that still differ."""
import subprocess, sys, numpy as np
from pathlib import Path
V = Path.home() / "Hackathons/_data/cracklehacks/video"; W, H = 640, 360
def frames(p):
    b = subprocess.run(["ffmpeg", "-loglevel", "error", "-threads", "2", "-i", str(p), "-vf", f"fps=10,scale={W}:{H}:flags=area,format=gray", "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(b, np.uint8).reshape(-1, H, W).astype(np.int16)
for s in sys.argv[1:]:
    a, b = frames(V / f"v5/clips/{s}.mp4"), frames(V / f"v6/recheck/{s}.mp4"); out = []
    for i in range(0, len(a), 5):
        # share of pixels that differ clearly; the drawn cursor and click ring are under 0.6% of the frame
        d = min(float((abs(a[i] - b[j]) > 24).mean()) for j in range(max(0, i - 5), min(len(b), i + 6)))
        out.append(d * 100)
    print(s, "frames", len(a), len(b), "| worst %.2f%%" % max(out), "| over 0.6%:", [(i / 2, round(d, 2)) for i, d in enumerate(out) if d > .6], flush=True)
