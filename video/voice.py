"""Bad Seed video: makes one WAV per narration line with Kokoro-82M (Apache-2.0), voice af_heart.

Run with the venv in ~/Hackathons/_data/cracklehacks/video/.venv:
  ~/Hackathons/_data/cracklehacks/video/.venv/bin/python video/voice.py
Writes ~/Hackathons/_data/cracklehacks/video/voice/<scene>-<i>.wav and durations.json (seconds per line).
Lines whose text did not change are skipped (text hash in hashes.json), so reruns are fast.
"""
import hashlib
import json
import pathlib

import numpy as np
import soundfile as sf
from kokoro import KPipeline

ROOT = pathlib.Path(__file__).resolve().parent
OUT = pathlib.Path.home() / "Hackathons/_data/cracklehacks/video/voice"
VOICE, SPEED, RATE = "af_heart", 1.0, 24000


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    narr = json.loads((ROOT / "narration.json").read_text())
    hashes_file = OUT / "hashes.json"
    hashes = json.loads(hashes_file.read_text()) if hashes_file.exists() else {}
    durations = {}
    pipe = None
    for scene in narr["scenes"]:
        for i, line in enumerate(scene["lines"]):
            key = f"{scene['id']}-{i}"
            wav = OUT / f"{key}.wav"
            h = hashlib.sha256(f"{VOICE}|{SPEED}|{line['say']}".encode()).hexdigest()
            if hashes.get(key) != h or not wav.exists():
                pipe = pipe or KPipeline(lang_code="a")
                parts = [audio.numpy() if hasattr(audio, "numpy") else audio for _, _, audio in pipe(line["say"], voice=VOICE, speed=SPEED)]
                if not parts:
                    raise SystemExit(f"no audio for {key}")
                sf.write(wav, np.concatenate(parts), RATE)
                hashes[key] = h
            durations[key] = round(sf.info(wav).duration, 3)
            print(f"{key}: {durations[key]:.2f}s")
    (OUT / "durations.json").write_text(json.dumps(durations, indent=1))
    hashes_file.write_text(json.dumps(hashes, indent=1))
    print(f"total voice {sum(durations.values()):.1f}s over {len(durations)} lines")


if __name__ == "__main__":
    main()
