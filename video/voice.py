"""RETIRED — do not run. No AI voices in any Bad Seed video (Vedhanth's standing rule, Dec 22 2026, 10:32 PM PT).

This file used to make a synthetic voice track. It is kept only so the git history makes sense; main() refuses to run.
The old WAVs in ~/Hackathons/_data/cracklehacks/video/voice/ must never be used in a cut, draft or preview. Their lengths
were used once as timing targets (the 'sec' field in video/narration.json).

The voice is Vedhanth's own recording: docs/story/RECORDING-SCRIPT.md has his lines, and
`python3 video/compose.py --voice <his files>` drops them into the video.
"""


def main() -> None:
    raise SystemExit("voice.py is retired: no AI voices. Record the lines in docs/story/RECORDING-SCRIPT.md and run compose.py --voice.")


if __name__ == "__main__":
    main()
