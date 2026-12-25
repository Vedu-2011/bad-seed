"""Bad Seed video v4: put the live home page on the front of the finished v3.

  python3 video/splice_open.py --out ~/Hackathons/_data/cracklehacks/video/bad-seed-v4-voice.mp4

Only the picture before CUT (v3's second keyframe, 8.33 s) is made again. From CUT on, the picture is v3's own stream,
copied, and so is the whole sound track, so his voice, the music and the caption times cannot change.
Needs clips/s1-home-v4.mp4 (BASE=https://bad-seed.vercel.app TAG=-v4 node video/record.mjs s1-home), clips/s2-flag-v3.mp4
and open-v4/, a copy of the caption pictures v3 was made with (compose.py empties its own folder on every run).

  0.0 - 3.6   the home page
  3.6 - 6.0   the demo shop clip from 1.2 s (the click, then the flag card)
  6.0 - 8.33  the same clip at its v3 time (it stands still from 3.0 to 7.6 s, so this join does not show)
"""
import argparse
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

DATA = Path.home() / "Hackathons/_data/cracklehacks/video"
FPS = 30
CUT_FRAME = 250
HOME_END, SHOP_FROM, SYNC = 3.6, 1.2, 6.0
PANEL_XY, PANEL_IN, PANEL_OUT = (820, 470), 3.75, 7.46   # compose.py's panel; it fades as line 3 starts
FADE_IN = 0.3
COLOR = ["-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"]
NORM = "scale=1920:1080:flags=lanczos:out_range=tv:out_color_matrix=bt709,format=yuv420p,setsar=1,fps=30"
FF = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error"]


def run(cmd: list) -> str:
    r = subprocess.run([str(c) for c in cmd], capture_output=True, text=True)
    if r.returncode:
        sys.exit(f"failed: {' '.join(map(str, cmd))}\n{r.stderr}")
    return r.stdout


def caption_times(srt: Path) -> list[tuple[float, float]]:
    def sec(t: str) -> float:
        h, m, s = t.replace(",", ".").split(":")
        return int(h) * 3600 + int(m) * 60 + float(s)
    return [(sec(a), sec(b)) for a, b in re.findall(r"([\d:,]+) --> ([\d:,]+)", srt.read_text())]


def keyframes(video: Path) -> list[int]:
    out = run(["ffprobe", "-v", "error", "-select_streams", "v", "-skip_frame", "nokey", "-show_entries", "frame=pts_time",
               "-of", "json", video])
    return [round(float(f["pts_time"]) * FPS) for f in json.loads(out)["frames"]]


def opening(srt: Path, dst: Path) -> None:
    caps = [c for c in caption_times(srt)[:3]]
    ox = ["-i", DATA / "clips/s1-home-v4.mp4", "-i", DATA / "clips/s2-flag-v3.mp4",
          "-loop", "1", "-framerate", FPS, "-i", DATA / "open-v4/panel-457.png"]
    for i in range(len(caps)):
        ox += ["-loop", "1", "-framerate", FPS, "-i", DATA / f"open-v4/c{i + 1:02d}.png"]
    end = CUT_FRAME / FPS
    g = [f"[0:v]{NORM},trim=end={HOME_END},setpts=PTS-STARTPTS[h]",
         f"[1:v]{NORM},split[x][y]",
         f"[x]trim=start={SHOP_FROM}:end={SHOP_FROM + SYNC - HOME_END},setpts=PTS-STARTPTS[a]",
         f"[y]trim=start={SYNC}:end={end + 0.5},setpts=PTS-STARTPTS[b]",
         "[h][a][b]concat=n=3:v=1:a=0[base]",
         f"[2:v]format=rgba,fade=t=in:st={PANEL_IN}:d=0.25:alpha=1,fade=t=out:st={PANEL_OUT}:d=0.3:alpha=1[p]",
         f"[base][p]overlay={PANEL_XY[0]}:{PANEL_XY[1]}:enable='between(t,{PANEL_IN},{PANEL_OUT + 0.35})',"
         f"fade=t=in:st=0:d={FADE_IN}[v0]"]
    for i, (a, b) in enumerate(caps):
        g.append(f"[v{i}][{i + 3}:v]overlay=0:0:format=auto:enable='gte(t,{a:.3f})*lt(t,{b:.3f})'[v{i + 1}]")
    g.append(f"[v{len(caps)}]scale=out_range=tv:out_color_matrix=bt709,format=yuv420p[v]")
    run([*FF, *ox, "-filter_complex", ";".join(g), "-map", "[v]", "-frames:v", CUT_FRAME, "-r", FPS,
         "-c:v", "libx264", "-preset", "medium", "-crf", "17", *COLOR, "-an", dst])


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", default=str(DATA / "bad-seed-v3-voice.mp4"))
    ap.add_argument("--out", required=True)
    args = ap.parse_args()
    src, out = Path(args.src).expanduser(), Path(args.out).expanduser()
    if out.resolve().with_suffix("") == src.resolve().with_suffix(""):
        sys.exit("--out must not have the source video's name (its .srt would be overwritten too)")
    if CUT_FRAME not in keyframes(src):
        sys.exit(f"{src.name} has no keyframe at frame {CUT_FRAME}, so it cannot be joined there without a re-encode")
    tmp = out.parent / f"tmp-{out.stem}"
    tmp.mkdir(parents=True, exist_ok=True)
    head, tail = tmp / "head.mp4", tmp / "tail.mp4"
    opening(src.with_suffix(".srt"), head)
    run([*FF, "-ss", f"{CUT_FRAME / FPS:.6f}", "-i", src, "-map", "0:v", "-c", "copy", tail])
    (tmp / "list.txt").write_text(f"file '{head}'\nfile '{tail}'\n")
    run([*FF, "-f", "concat", "-safe", "0", "-i", tmp / "list.txt", "-i", src, "-map", "0:v", "-map", "1:a", "-c", "copy",
         *COLOR, "-movflags", "+faststart", out])
    shutil.copyfile(src.with_suffix(".srt"), out.with_suffix(".srt"))
    print(out)


if __name__ == "__main__":
    main()
