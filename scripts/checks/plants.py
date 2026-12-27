"""Plant names from USDA's own download (plantlst.txt) and the state lists (lists.json). No AI, no network, and none of the app's own name data."""
import collections, csv, json, os, re, unicodedata
from pathlib import Path

DATA = Path(os.environ.get("CK_DATA_DIR", Path.home() / "Hackathons/_data/cracklehacks"))
RANKS = {"var.": "var.", "ssp.": "ssp.", "subsp.": "ssp.", "f.": "f."}


def sci_name(text):
    """'Pueraria montana (Lour.) Merr. var. lobata (Willd.) Maesen' -> 'pueraria montana var. lobata'. None for a genus on its own."""
    words = text.replace("×", " × ").split()
    out, i = [], 0
    if words[:1] == ["×"]:
        words = words[1:]
    if len(words) < 2:
        return None
    out.append(words[0].lower())
    i = 1
    if words[i] in ("×", "x") and len(words) > i + 1:
        out.append("×")
        i += 1
    if not re.fullmatch(r"[a-zë-]{2,}", words[i]):
        return None
    out.append(words[i])
    for a, b in zip(words[i + 1:], words[i + 2:]):
        if a in RANKS and re.fullmatch(r"[a-zë-]{2,}", b):
            out += [RANKS[a], b]
    return " ".join(out)


def species(name):
    """The species part of a name: 'pueraria montana var. lobata' -> 'pueraria montana'. The × of a hybrid is dropped, because shops and lists often leave it out."""
    return " ".join([w for w in name.split() if w != "×"][:2])


def fold(text):
    """Lowercase words with no accents or marks, and no plural 's'."""
    text = "".join(c for c in unicodedata.normalize("NFKD", text.lower()) if not unicodedata.combining(c))
    words = re.sub(r"[^a-z0-9]+", " ", re.sub(r"['’‘`]", "", text)).split()
    return tuple(w[:-1] if len(w) > 3 and w.endswith("s") and not w.endswith(("ss", "us", "is")) else w for w in words)


class Usda:
    def __init__(self, path=DATA / "data/raw/plantlst.txt"):
        rows = list(csv.reader(open(path, encoding="utf-8", errors="strict", newline="")))[1:]
        self.accepted, self.by_name, self.common = {}, {}, collections.defaultdict(set)
        for symbol, synonym, name, common, _ in rows:
            if not synonym and sci_name(name):
                self.accepted[symbol] = sci_name(name)
                self.by_name[sci_name(name)] = symbol
                if common.strip():
                    self.common[fold(common)].add(symbol)
        for symbol, synonym, name, _, _ in rows:
            if synonym and sci_name(name):
                self.by_name.setdefault(sci_name(name), symbol)

    def accept(self, name):
        """USDA's accepted name for a name or an old name. None if USDA's file doesn't have it."""
        key = sci_name(name)
        return self.accepted.get(self.by_name.get(key)) if key else None

    def is_accepted(self, name):
        key = sci_name(name)
        return key is not None and self.accepted.get(self.by_name.get(key)) == key


def state_rows(path=DATA / "lists/out/lists.json"):
    return json.loads(Path(path).read_text())
