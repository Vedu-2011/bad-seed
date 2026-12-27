"""Stop a push if any file this branch adds or changes names a shop from the private key.

Run before every push:  python3 scripts/impact/check-shop-names.py [base]     (base defaults to origin/next)
Checks file names, file text and commit messages for shop names and web addresses. Prints only the seller number, never the name.
Exits 2 if the private key is missing, so a missing key can't look like a pass."""
import json
import re
import subprocess
import sys
from pathlib import Path

PRIVATE = Path.home() / "Hackathons/_data/cracklehacks/research"
KEY = PRIVATE / "seller-key.json"
HOSTS = PRIVATE / "terms/sellers.json"


def fold(text):
    """Lower case, letters and digits only, so spacing and punctuation can't hide a name."""
    return re.sub(r"[^a-z0-9]", "", text.lower().replace("&", "and"))


def needles():
    numbers = json.loads(KEY.read_text())
    hosts = {r["name"]: r["host"] for r in json.loads(HOSTS.read_text()) if r.get("name")}
    out = []
    for name, number in numbers.items():
        site = re.sub(r"^www\.|\.com$", "", hosts.get(name, ""))
        out += [(number, fold(name)), (number, fold(site))]
    return [(n, x) for n, x in out if len(x) >= 6]


def git(*args):
    return subprocess.run(["git", *args], capture_output=True, text=True, check=True).stdout


def find_leaks(texts, wanted):
    """texts: {label: text}. Returns sorted (label, seller number) pairs."""
    return sorted({(label, number) for label, text in texts.items() for number, x in wanted if x in fold(text)})


def main():
    base = sys.argv[1] if len(sys.argv) > 1 else "origin/next"
    if not (KEY.exists() and HOSTS.exists()):
        print("STOP: the private shop key is not on this computer, so nothing was checked.")
        return 2
    names = [n for n in git("diff", "--name-only", "--diff-filter=d", base).splitlines() + git("ls-files", "--others", "--exclude-standard").splitlines()]
    texts = {n: n + "\n" + Path(n).read_bytes().decode("utf-8", "ignore") for n in names if Path(n).is_file()}
    texts["commit messages"] = git("log", "--format=%B", f"{base}..HEAD")
    leaks = find_leaks(texts, needles())
    for label, number in leaks:
        print(f"LEAK: {label} names {number}")
    print(f"checked {len(texts) - 1} files and the commit messages: {len(leaks)} leaks")
    return 1 if leaks else 0


if __name__ == "__main__":
    sys.exit(main())
