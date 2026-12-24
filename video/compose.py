#!/usr/bin/env python3
"""Bad Seed demo video: builds the full cut from the recorded clips, the cards and burned-in captions.

NO AI VOICE, ever (Vedhanth's rule, Dec 22 2026). The voice is his own recording, or there is none.

Run it with the video venv (it needs numpy):
  PY=~/Hackathons/_data/cracklehacks/video/.venv/bin/python

  $PY video/compose.py
      captions-only cut: clips + cards + captions + a self-made music bed (-14 LUFS)
      + a second audio track "voice (empty)" that is silent, with the line slots in voice-slots.txt
      → ~/Hackathons/_data/cracklehacks/video/bad-seed-v1-captions.mp4

  $PY video/compose.py --voice <folder or one file>
      his recording of docs/story/RECORDING-SCRIPT.md. A folder = one file per line, with the line number in the
      file name ("07.m4a", "line 7.wav"). One long file = every line read in order, each starting with its spoken
      number and a pause. The spoken number and the silence are cut off, every scene stretches to his real line
      lengths, the music ducks under his voice and the mix is normalized to -14 LUFS again.
      → ~/Hackathons/_data/cracklehacks/video/bad-seed-v1-voice.mp4 (and plan-voice.json, so
        record.mjs can re-record clips to the new times if an action lands too early or late)

  $PY video/compose.py --voice <folder> --cut
      files that are already cut and cleaned (NN.wav, 48 kHz mono, 0.15 s of quiet at each end). Nothing is trimmed.

Every cut also gets an .srt with the caption times.

Inputs: video/narration.json (lines, captions, target lengths), clips/<scene>.mp4 from video/record.mjs,
cards.mp4 rendered from video/cards (HyperFrames). Captions are PNGs from video/captions.mjs because this
ffmpeg build has no drawtext/subtitles filter.
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import sys
import wave
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

try:
    import numpy as np
except ImportError:  # pragma: no cover - friendly message instead of a stack trace
    sys.exit("compose.py needs numpy. Run it with ~/Hackathons/_data/cracklehacks/video/.venv/bin/python")

REPO = Path(__file__).resolve().parent.parent
DATA = Path.home() / "Hackathons/_data/cracklehacks/video"
CLIPS = DATA / "clips"
CARDS = DATA / "cards.mp4"
TMP = DATA / "tmp-compose"

FPS = 30
W, H = 1920, 1080
SR = 48000
TARGET_LUFS = -14.0
TRUE_PEAK = -1.5

# Where each card sits inside cards.mp4 (must match the data-start/data-duration in video/cards/index.html).
CARD_WINDOWS = {"s8-proof": (0.0, 18.1), "s11-end": (18.1, 26.9)}
REC_CLIPS = {
    "s2-flag": "s2-flag-v3.mp4", "s3-state": "s3-state-v3.mp4", "s4-advice": "s4-advice-v2.mp4", "s5-fix": "s5-fix-v3.mp4",
    "s6-report": "s6-report.mp4", "s7-canttell": "s7-canttell-v3.mp4", "s9-audit": "s9-audit-v3.mp4",
}
POPUP_SCENE, POPUP_ROW = "s10-proof2", 27  # the popup replaces the /extension page from row 27 on
POPUP_XY, POPUP_PAD = (990, 60), 10
LABEL_XY = (240, 150)

# The 457 panel on the opening shot: from PANEL_IN until line 3 starts, over the plant pictures only.
PANEL_SCENE, PANEL_UNTIL_ROW, PANEL_XY, PANEL_IN = "s2-flag", 3, (820, 470), 0.3
PANEL_HTML = ('<div class="big">457</div><div class="line">plants are listed noxious or invasive in California</div>'
              '<div class="src">4 plant lists, checked Dec 20, 2026</div>')

CAP_X, CAP_BOTTOM = 212, 115  # caption box: left edge, gap to the bottom. Its text stays inside x 240-1680, y 135-945
CAP_HOLD = 0.6  # keep a caption up through a pause shorter than this (no flicker between lines)
CAP_TAIL = 0.35  # otherwise keep it this long after the line ends

COLOR = ["-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"]
FADE_IN, FADE_OUT = 0.3, 0.8
VOICE_LEAD = 0.15  # --cut files carry this much quiet before and after the words
MUSIC_UNDER_VOICE = 0.28  # music gain while he speaks
NUMBER_MAX_SEC = 1.2  # a first sound shorter than this in a voice file is the spoken line number
AUDIO_EXT = {".wav", ".m4a", ".mp3", ".aac", ".caf", ".aiff", ".aif", ".flac", ".ogg", ".opus", ".mp4", ".mov"}


def run(cmd: list[str], capture: bool = False) -> str:
    """Run a command; on failure show its last lines instead of a stack trace."""
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        tail = "\n".join((res.stderr or res.stdout).strip().splitlines()[-15:])
        sys.exit(f"command failed: {' '.join(cmd[:6])} ...\n{tail}")
    return (res.stdout + res.stderr) if capture else ""


def media_duration(path: Path) -> float:
    out = run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)], True)
    return float(out.strip().splitlines()[0])


# ---------- timeline ----------

def build_timeline(narr: dict, durs: dict[int, float]) -> dict:
    """Same rule as video/plan.mjs: scene = pre pad + lines (gap between) + post pad. Times here are absolute."""
    gap, pads = narr["timing"]["gap"], narr["timing"]["pads"]
    t, scenes = 0.0, []
    for s in narr["scenes"]:
        pre, post = pads[s["id"]]
        at, lines = t + pre, []
        for line in s["lines"]:
            d = durs.get(line["n"], line["sec"])
            lines.append({"n": line["n"], "start": round(at, 3), "dur": round(d, 3), "cap": line["cap"], "say": line["say"]})
            at += d + gap
        end = at - gap + post
        scenes.append({"id": s["id"], "shot": s["shot"], "start": round(t, 3), "end": round(end, 3), "lines": lines})
        t = end
    return {"total": round(t, 3), "scenes": scenes}


def all_lines(tl: dict) -> list[dict]:
    return [line for s in tl["scenes"] for line in s["lines"]]


def frame(t: float) -> int:
    return int(round(t * FPS))


# ---------- voice (his recording) ----------

def speech_spans(path: Path, min_silence: float) -> tuple[list[tuple[float, float]], float]:
    """Non-silent spans of an audio file, found with ffmpeg silencedetect."""
    total = media_duration(path)
    log = run(["ffmpeg", "-hide_banner", "-i", str(path), "-af",
               f"silencedetect=noise=-38dB:d={min_silence}", "-f", "null", "-"], True)
    starts = [float(x) for x in re.findall(r"silence_start: (-?[\d.]+)", log)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)]
    spans, cursor = [], 0.0
    for i, s in enumerate(starts):
        if s - cursor > 0.08:
            spans.append((max(cursor, 0.0), s))
        cursor = ends[i] if i < len(ends) else total
    if total - cursor > 0.08:
        spans.append((cursor, total))
    return spans, total


def cut_audio(src: Path, start: float, end: float, dst: Path) -> None:
    run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-ss", f"{max(start, 0):.3f}", "-to", f"{end:.3f}",
         "-i", str(src), "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", str(dst)])


def voice_from_folder(folder: Path, want: list[int], cut: bool = False) -> dict[int, Path]:
    files: dict[int, Path] = {}
    # "line 12 take 2.m4a" -> 12; otherwise the number the name starts with ("07.m4a", "07 take 2.m4a").
    # Hidden files (macOS "._07.m4a" copies) are skipped. Several files for one line: the newest is the retake.
    for f in sorted(folder.iterdir(), key=lambda x: x.stat().st_mtime):
        if f.name.startswith(".") or f.suffix.lower() not in AUDIO_EXT:
            continue
        m = re.search(r"line\s*(\d+)", f.stem, re.I) or re.match(r"\s*(\d+)", f.stem)
        if m and int(m.group(1)) in want:
            files[int(m.group(1))] = f
    missing = [n for n in want if n not in files]
    if missing:
        sys.exit(f"voice folder is missing line(s) {missing}. Start each file name with its line number, like 07.m4a.")
    if cut:
        return files
    out = {}
    for n, f in files.items():
        spans, _ = speech_spans(f, 0.35)
        if not spans:
            sys.exit(f"line {n} ({f.name}) sounds silent.")
        if len(spans) >= 2 and spans[0][1] - spans[0][0] < NUMBER_MAX_SEC:
            spans = spans[1:]  # drop the spoken line number
        dst = TMP / f"voice-{n:02d}.wav"
        cut_audio(f, spans[0][0] - 0.04, spans[-1][1] + 0.08, dst)
        out[n] = dst
    return out


def voice_from_long_file(path: Path, want: list[int]) -> dict[int, Path]:
    """One file: "one ... <line> ... two ... <line>". Short spans are the spoken numbers and start a new line."""
    spans, _ = speech_spans(path, 0.6)
    groups: list[list[tuple[float, float]]] = []
    for span in spans:
        if span[1] - span[0] < NUMBER_MAX_SEC and (not groups or groups[-1]):
            groups.append([])  # a spoken number: the next spans are its line
        elif groups:
            groups[-1].append(span)
    groups = [g for g in groups if g]
    if len(groups) != len(want):
        sys.exit(f"found {len(groups)} lines in {path.name}, expected {len(want)}. "
                 "Please send one file per line instead (named 01, 02, ...).")
    out = {}
    for n, g in zip(want, groups):
        dst = TMP / f"voice-{n:02d}.wav"
        cut_audio(path, g[0][0] - 0.04, g[-1][1] + 0.08, dst)
        out[n] = dst
    return out


def read_mono(path: Path) -> np.ndarray:
    with wave.open(str(path)) as w:
        data = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
    return data


def write_wav(path: Path, data: np.ndarray) -> None:
    """data: (n,) mono or (n, 2) stereo float in -1..1."""
    stereo = data if data.ndim == 2 else np.stack([data, data], axis=1)
    pcm = (np.clip(stereo, -1, 1) * 32767).astype(np.int16)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


# ---------- music (self-made, so no licence questions) ----------

def note_hz(midi: int) -> float:
    return 440.0 * 2 ** ((midi - 69) / 12)


CHORDS = [[50, 54, 57, 61, 64], [47, 50, 54, 57, 62], [43, 47, 50, 54, 59], [45, 50, 52, 54, 57]]  # Dmaj9 Bm7 Gmaj7 A6sus
CHORD_SEC = 8.0
ARP_STEP = 0.5


def make_music(total: float) -> np.ndarray:
    """A quiet pad + soft bell arpeggio + sub bass, deterministic. Returns stereo float (n, 2)."""
    n = int((total + 0.5) * SR)
    out = np.zeros((n, 2), dtype=np.float32)
    k = 0
    while k * CHORD_SEC < total + 0.5:
        chord = CHORDS[k % len(CHORDS)]
        a, b = max(0, int((k * CHORD_SEC - 1.5) * SR)), min(n, int(((k + 1) * CHORD_SEC + 1.5) * SR))
        tt = np.arange(a, b) / SR
        win = np.sin(np.clip((tt - (k * CHORD_SEC - 1.5)) / (CHORD_SEC + 3.0), 0, 1) * np.pi) ** 1.5
        pad = np.zeros_like(tt)
        for i, m in enumerate(chord):
            f = note_hz(m)
            for det in (-0.0013, 0.0, 0.0013):
                pad += np.sin(2 * np.pi * f * (1 + det) * tt + i) / 3
            pad += 0.12 * np.sin(2 * np.pi * 2 * f * tt)
        pad = pad / len(chord) * win * (0.85 + 0.15 * np.sin(2 * np.pi * 0.11 * tt))
        bass = 0.5 * np.sin(2 * np.pi * note_hz(chord[0] - 12) * tt) * win
        out[a:b, 0] += (0.30 * pad + 0.22 * bass).astype(np.float32)
        out[a:b, 1] += (0.30 * np.roll(pad, 240) + 0.22 * bass).astype(np.float32)
        k += 1
    pattern = [0, 2, 1, 3, 2, 4, 1, 3]
    step = 0
    while step * ARP_STEP < total:
        t0 = step * ARP_STEP
        chord = CHORDS[int(t0 // CHORD_SEC) % len(CHORDS)]
        f = note_hz(chord[pattern[step % len(pattern)] % len(chord)] + 12)
        a, b = int(t0 * SR), min(n, int((t0 + 2.2) * SR))
        tt = np.arange(b - a) / SR
        bell = (np.sin(2 * np.pi * f * tt) + 0.25 * np.sin(2 * np.pi * 2 * f * tt)) * np.exp(-tt / 0.55)
        bell *= np.minimum(1.0, tt / 0.006)
        pan = 0.35 if step % 2 else -0.35
        for echo, g in ((0, 1.0), (0.375, 0.32), (0.75, 0.12)):
            ea = a + int(echo * SR)
            if ea >= n:
                continue  # this echo would start after the end of the music
            eb = min(n, ea + len(bell))
            seg = bell[: eb - ea] * 0.09 * g
            out[ea:eb, 0] += (seg * (1 - pan)).astype(np.float32)
            out[ea:eb, 1] += (seg * (1 + pan)).astype(np.float32)
        step += 1
    fade = np.ones(n, dtype=np.float32)
    fi, fo = int(1.5 * SR), int(3.0 * SR)
    fade[:fi] = np.linspace(0, 1, fi)
    end = int(total * SR)
    fade[max(0, end - fo):end] = np.linspace(1, 0, min(fo, end))
    fade[end:] = 0
    return out * fade[:, None]


def place_voice(tl: dict, voice: dict[int, Path], lead: float = 0.0) -> np.ndarray:
    n = int((tl["total"] + 0.5) * SR)
    stem = np.zeros(n, dtype=np.float32)
    for line in all_lines(tl):
        data = read_mono(voice[line["n"]])
        a = int((line["start"] - lead) * SR)
        stem[a:a + len(data)] += data[: n - a]
    return stem


def duck_curve(tl: dict, n: int) -> np.ndarray:
    g = np.ones(n, dtype=np.float32)
    ramp = int(0.25 * SR)
    for line in all_lines(tl):
        a, b = int((line["start"] - 0.15) * SR), int((line["start"] + line["dur"] + 0.15) * SR)
        g[max(0, a):b] = np.minimum(g[max(0, a):b], MUSIC_UNDER_VOICE)
    kernel = np.ones(ramp, dtype=np.float32) / ramp
    return np.convolve(g, kernel, mode="same")


def limit_to_target(src: Path, dst: Path) -> None:
    """Bring a voice mix to TARGET_LUFS with a peak limiter. loudnorm would switch to its dynamic mode here (speech peaks
    leave no room for plain gain) and pump the music between lines. Two rounds, because limiting lowers the level a bit."""
    gain = 0.0
    for _ in range(3):
        run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(src), "-af",
             f"volume={gain:.2f}dB,aresample=192000,alimiter=limit=0.8:attack=3:release=60:level=disabled,aresample={SR}",
             "-c:a", "pcm_s16le", str(dst)])
        gain += TARGET_LUFS - integrated_lufs(dst)


def loudnorm(src: Path, dst: Path) -> None:
    """Two-pass EBU R128 normalization to TARGET_LUFS."""
    spec = f"loudnorm=I={TARGET_LUFS}:TP={TRUE_PEAK}:LRA=11"
    log = run(["ffmpeg", "-hide_banner", "-i", str(src), "-af", spec + ":print_format=json", "-f", "null", "-"], True)
    m = json.loads(log[log.rindex("{"):log.rindex("}") + 1])
    spec2 = (f"{spec}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
             f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(src), "-af", f"{spec2},aresample={SR}",
         "-c:a", "pcm_s16le", str(dst)])


def integrated_lufs(path: Path, stream: int = 0) -> float:
    log = run(["ffmpeg", "-hide_banner", "-i", str(path), "-map", f"0:a:{stream}", "-af", "ebur128", "-f", "null", "-"], True)
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", log)[-1])


# ---------- picture ----------

def encode(inputs: list[str], graph: str, n_frames: int, dst: Path) -> None:
    run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", *inputs, "-filter_complex", graph, "-map", "[v]",
         "-frames:v", str(n_frames), "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", "12", "-pix_fmt", "yuv420p",
         "-r", str(FPS), *COLOR, str(dst)])


def norm(length: float) -> str:
    # one colour range and matrix for every segment: the clips are full range, the cards are TV range
    return (f"scale={W}:{H}:flags=lanczos:out_range=tv:out_color_matrix=bt709,format=yuv420p,setsar=1,fps={FPS},"
            f"tpad=stop_mode=clone:stop_duration={length + 1:.2f}")


def scene_segment(scene: dict, dst: Path, label_png: Path, panel_png: Path) -> None:
    length = scene["end"] - scene["start"]
    n_frames = frame(scene["end"]) - frame(scene["start"])
    sid = scene["id"]
    if sid in CARD_WINDOWS:
        a, b = CARD_WINDOWS[sid]
        encode(["-ss", f"{a}", "-t", f"{b - a}", "-i", str(CARDS)], f"[0:v]{norm(length)},setpts=PTS-STARTPTS[v]", n_frames, dst)
    elif sid == PANEL_SCENE:
        off = next(l["start"] for l in scene["lines"] if l["n"] == PANEL_UNTIL_ROW) - scene["start"]
        graph = (f"[0:v]{norm(length)}[a];[1:v]fps={FPS},format=rgba,fade=t=in:st={PANEL_IN}:d=0.25:alpha=1,"
                 f"fade=t=out:st={off:.3f}:d=0.3:alpha=1[p];"
                 f"[a][p]overlay={PANEL_XY[0]}:{PANEL_XY[1]}:enable='between(t,{PANEL_IN},{off + 0.35:.3f})'[v]")
        encode(["-i", str(CLIPS / REC_CLIPS[sid]), "-loop", "1", "-i", str(panel_png)], graph, n_frames, dst)
    elif sid in REC_CLIPS:
        encode(["-i", str(CLIPS / REC_CLIPS[sid])], f"[0:v]{norm(length)}[v]", n_frames, dst)
    elif sid == POPUP_SCENE:
        split = next(l["start"] for l in scene["lines"] if l["n"] == POPUP_ROW) - scene["start"] - 0.15
        px, py = POPUP_XY
        graph = (
            f"[0:v]{norm(length)},split[x][y];"
            f"[x]trim=end={split:.3f},setpts=PTS-STARTPTS[a];"
            f"[y]trim=start={split:.3f},setpts=PTS-STARTPTS,boxblur=26:2,drawbox=c=0x0C2A1B@0.72:t=fill[bg];"
            f"[1:v]fps={FPS},tpad=stop_mode=clone:stop_duration={length:.2f},"
            f"pad=iw+{2 * POPUP_PAD}:ih+{2 * POPUP_PAD}:{POPUP_PAD}:{POPUP_PAD}:color=0xF1EBD2[p];"
            f"[bg][p]overlay={px}:{py}:shortest=0[b1];[b1][2:v]overlay={LABEL_XY[0]}:{LABEL_XY[1]}[b];"
            f"[a][b]concat=n=2:v=1:a=0[v]"
        )
        encode(["-i", str(CLIPS / "s10-ext.mp4"), "-i", str(CLIPS / "s10-popup.mp4"), "-loop", "1", "-i", str(label_png)],
               graph, n_frames, dst)
    else:
        sys.exit(f"no picture source for scene {sid}")


def render_captions(tl: dict) -> dict[str, list[int]]:
    items = [{"id": f"c{l['n']:02d}", "kind": "cap", "text": l["cap"]} for l in all_lines(tl)]
    items.append({"id": "blank", "kind": "blank", "text": ""})
    items.append({"id": "label-popup", "kind": "label", "text": "The Bad Seed <b>extension</b>"})
    items.append({"id": "panel-457", "kind": "panel", "text": PANEL_HTML})
    job = TMP / "captions-job.json"
    job.write_text(json.dumps({"out": str(TMP / "caps"), "capX": CAP_X, "capBottom": CAP_BOTTOM, "items": items}))
    lines = run(["node", str(REPO / "video/captions.mjs"), str(job)], True).strip().splitlines()
    for warn in (l for l in lines if l.startswith("warning:")):
        print(f"  {warn}")
    return json.loads(next(l for l in reversed(lines) if l.startswith("{")))


def caption_windows(tl: dict) -> list[tuple[int, float, float]]:
    lines = all_lines(tl)
    out = []
    for i, l in enumerate(lines):
        end = l["start"] + l["dur"]
        nxt = lines[i + 1]["start"] if i + 1 < len(lines) else tl["total"]
        stop = nxt - 0.02 if nxt - end < CAP_HOLD else min(end + CAP_TAIL, nxt - 0.02)
        start = max(0.0, l["start"] - 0.08)
        if i + 1 < len(lines):
            stop = min(stop, lines[i + 1]["start"] - 0.08)  # never overlap the next caption's window
        out.append((l["n"], start, min(stop, tl["total"] - 0.05)))
    return out


# ---------- main ----------

def srt_time(t: float) -> str:
    ms = int(round(t * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def write_srt(tl: dict, path: Path) -> None:
    caps = {l["n"]: l["cap"] for l in all_lines(tl)}
    path.write_text("\n".join(f"{i}\n{srt_time(a)} --> {srt_time(b)}\n{caps[n]}\n"
                              for i, (n, a, b) in enumerate(caption_windows(tl), 1)))


def write_slots(tl: dict, path: Path) -> None:
    rows = [f"{l['start']:.3f}\t{l['start'] + l['dur']:.3f}\t{l['n']}. {l['say']}" for l in all_lines(tl)]
    path.write_text("\n".join(rows) + "\n")


def compose(voice_arg: str | None, out: Path, keep: bool = False, cut: bool = False) -> None:
    narr = json.loads((REPO / "video/narration.json").read_text())
    want = [l["n"] for s in narr["scenes"] for l in s["lines"]]
    for need in [CARDS, *(CLIPS / c for c in REC_CLIPS.values()), CLIPS / "s10-ext.mp4", CLIPS / "s10-popup.mp4"]:
        if not need.exists():
            sys.exit(f"missing {need}. Run video/record.mjs (clips) or render video/cards first.")
    shutil.rmtree(TMP, ignore_errors=True)
    TMP.mkdir(parents=True)

    voice = None
    if voice_arg:
        vp = Path(voice_arg).expanduser()
        cut = cut and vp.is_dir()  # one long file is always trimmed here, so it has no quiet lead
        voice = voice_from_folder(vp, want, cut) if vp.is_dir() else voice_from_long_file(vp, want)
    lead = VOICE_LEAD if voice and cut else 0.0
    durs = {n: len(read_mono(p)) / SR - 2 * lead for n, p in voice.items()} if voice else {}
    tl = build_timeline(narr, durs)
    print(f"timeline {tl['total']:.2f}s, {len(tl['scenes'])} scenes")

    render_captions(tl)
    segs = [TMP / f"seg-{i:02d}.mp4" for i in range(len(tl["scenes"]))]
    with ThreadPoolExecutor(max_workers=2) as pool:  # two scenes at a time; the segments are temporary, so a quick preset
        list(pool.map(lambda job: scene_segment(job[0], job[1], TMP / "caps/label-popup.png", TMP / "caps/panel-457.png"),
                      zip(tl["scenes"], segs)))
    for s in tl["scenes"]:
        print(f"  {s['id']:<12} {s['start']:7.2f} → {s['end']:7.2f}")
    (TMP / "list.txt").write_text("".join(f"file '{p}'\n" for p in segs))
    base = TMP / "base.mp4"
    run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(TMP / "list.txt"),
         "-c", "copy", str(base)])

    music = make_music(tl["total"])
    n = len(music)
    if voice:
        stem = place_voice(tl, voice, lead)[:n]
        stem = stem * min(1.0, 0.89 / max(1e-9, float(np.abs(stem).max())))  # a hot phone take would clip at 0 dBFS
        mix = music * duck_curve(tl, n)[:, None] * 0.6 + stem[:, None]
        mix = mix * min(1.0, 0.89 / max(1e-9, float(np.abs(mix).max())))  # loudnorm sets the final level anyway
        write_wav(TMP / "voice.wav", stem)
    else:
        mix = music
        write_wav(TMP / "voice.wav", np.zeros(n, dtype=np.float32))
    write_wav(TMP / "mix-raw.wav", mix)
    (limit_to_target if voice else loudnorm)(TMP / "mix-raw.wav", TMP / "mix.wav")

    # One caption track: full-frame transparent PNGs joined by the concat demuxer, overlaid once.
    # (One ffmpeg input per caption deadlocked ffmpeg 9 at 0% CPU, so do not go back to that.)
    track, cursor = [], 0.0
    for num, a, b in caption_windows(tl):
        # The concat demuxer plays entries back to back, so durations must add up exactly to the planned times;
        # any overlap would push every later caption late.
        if a > cursor:
            track.append((TMP / "caps/blank.png", a - cursor))
        track.append((TMP / "caps" / f"c{num:02d}.png", b - max(a, cursor)))
        cursor = b
    track.append((TMP / "caps/blank.png", tl["total"] - cursor + 1))
    lst = "".join(f"file '{p}'\nduration {d:.3f}\n" for p, d in track) + f"file '{track[-1][0]}'\n"
    (TMP / "caps.txt").write_text(lst)
    # Pre-render the sparse caption list as its own constant-rate alpha video first. Overlaying the concat list
    # directly and then converting frame rate (-r / fps= after the overlay) made ffmpeg 9 drop every caption
    # after about 107 s, so keep this two-stage.
    caps_mov = TMP / "caps.mov"
    run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(TMP / "caps.txt"),
         "-vf", f"fps={FPS},format=argb", "-frames:v", str(frame(tl["total"])), "-c:v", "qtrle", str(caps_mov)])
    inputs = ["-i", str(base), "-i", str(caps_mov), "-i", str(TMP / "mix.wav"), "-i", str(TMP / "voice.wav")]
    graph = (f"[0:v]fade=t=in:st=0:d={FADE_IN},fade=t=out:st={tl['total'] - FADE_OUT:.3f}:d={FADE_OUT}[v0];"
             f"[v0][1:v]overlay=0:0:format=auto,scale=out_range=tv:out_color_matrix=bt709,format=yuv420p[v]")
    last, ai = "v", 2
    mix_title = "mix (voice + music)" if voice else "mix (music only)"
    run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", *inputs, "-filter_complex", graph,
         "-map", f"[{last}]", "-map", f"{ai}:a", *([] if voice else ["-map", f"{ai + 1}:a"]), "-t", f"{tl['total']:.3f}",
         "-c:v", "libx264", "-preset", "medium", "-crf", "17", *COLOR,
         "-c:a", "aac", "-b:a", "192k", "-ar", str(SR),
         "-metadata:s:a:0", f"title={mix_title}", "-disposition:a:0", "default",
         *([] if voice else ["-metadata:s:a:1", "title=voice (empty; slots in voice-slots.txt)", "-disposition:a:1", "0"]),
         "-movflags", "+faststart", str(out)])

    slots = DATA / ("voice-slots-voice.txt" if voice else "voice-slots.txt")
    write_slots(tl, slots)
    write_srt(tl, out.with_suffix(".srt"))
    if voice:
        (DATA / "plan-voice.json").write_text(json.dumps(tl, indent=1))
    lufs = integrated_lufs(out)
    report = {"out": str(out), "runtime": round(media_duration(out), 2), "lufs_mix": lufs, "voice": bool(voice),
              "slots": str(slots), "scenes": [{k: s[k] for k in ("id", "start", "end")} for s in tl["scenes"]]}
    out.with_suffix(".json").write_text(json.dumps(report, indent=1))
    if not keep:
        shutil.rmtree(TMP, ignore_errors=True)
    print(json.dumps({k: report[k] for k in ("out", "runtime", "lufs_mix", "voice", "slots")}, indent=1))


def main() -> None:
    ap = argparse.ArgumentParser(description="Compose the Bad Seed demo video (captions; his voice optional).")
    ap.add_argument("--voice", help="folder with one file per line (01.m4a ...) or one long file")
    ap.add_argument("--cut", action="store_true",
                    help="the voice files are already cut: use them as they are, with 0.15 s of quiet at each end")
    ap.add_argument("--out", help="output mp4 path")
    ap.add_argument("--keep", action="store_true", help="keep the temp files in tmp-compose/ (for debugging)")
    args = ap.parse_args()
    default = "bad-seed-v1-voice.mp4" if args.voice else "bad-seed-v1-captions.mp4"
    compose(args.voice, Path(args.out).expanduser() if args.out else DATA / default, args.keep, args.cut)


if __name__ == "__main__":
    main()
