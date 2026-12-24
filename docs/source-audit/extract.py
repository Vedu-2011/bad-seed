"""raw/<key>.bin -> text/<key>.txt. 4 workers. PDFs: layout-sorted text, page markers."""
import json, glob, os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); os.makedirs(HERE + "/text", exist_ok=True)
def one(meta):
    m = json.load(open(meta)); f = meta[:-5] + ".bin"; head = open(f, "rb").read(8)
    if head.startswith(b"%PDF"):
        import fitz
        d = fitz.open(f); info = d.metadata
        t = f"[pdf meta] created={info.get('creationDate')} modified={info.get('modDate')} pages={len(d)}\n"
        t += "".join(f"\n[page {i+1}]\n" + p.get_text(sort=True) for i, p in enumerate(d))
    elif head.startswith(b"PK") and "spreadsheet" in m["content_type"]:
        import openpyxl
        wb = openpyxl.load_workbook(open(f, "rb"), read_only=True, data_only=True); t = ""
        for ws in wb: t += f"\n[sheet {ws.title}]\n" + "\n".join(" | ".join("" if c is None else str(c) for c in r) for r in ws.iter_rows(values_only=True))
    elif head.startswith(b"PK") or head.startswith(b"\xd0\xcf"):
        t = subprocess.run(["textutil", "-convert", "txt", "-stdout", f], capture_output=True, text=True).stdout
    elif "html" in m["content_type"]:
        from bs4 import BeautifulSoup
        s = BeautifulSoup(open(f, "rb").read(), "html.parser")
        for x in s(["script", "style", "noscript"]): x.decompose()
        for tr in s("tr"):
            tr.append("\n")
            for c in tr(["td", "th"]): c.insert_after(" | ")
        t = "\n".join(l.strip() for l in s.get_text("\n" if not s.find("tr") else " ").splitlines() if l.strip()) if not s.find("tr") else "\n".join(l.strip() for l in s.get_text().splitlines() if l.strip())
    else: t = open(f, encoding="utf-8", errors="replace").read()
    open(f"{HERE}/text/{m['key']}.txt", "w").write(t); return m["key"], len(t), m["url"]
if __name__ == "__main__":
    with ProcessPoolExecutor(4) as ex:
        for r in ex.map(one, sorted(x for x in glob.glob(HERE + "/raw/*.json"))):
            if r[1] < 1500: print(*r)
