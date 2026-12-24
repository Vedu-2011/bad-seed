# Cuts the plants out of the cleaned plates, so a drawing can sit on a colored field with no paper box around it.
# Nothing is redrawn: paper turns see-through, and the figure numbers and small side sketches are left out.
# usage: python3 scripts/cut-plates.py   (needs pillow, numpy, scipy) -> public/clips/plates-cut/*.webp and *-s.webp
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
from scipy import ndimage as nd

SRC, OUT = Path("public/clips/plates-clean"), Path("public/clips/plates-cut")
WIDTHS = {"": 900, "-s": 440}
OUTER, INNER = 30, 13  # how far from the paper color still counts as paper: around the plant, and in the gaps inside it
GAP = 260              # px: smaller specks of paper color inside the plant stay (they are highlights)
# Side sketches that touch the plant, in the plate's own pixels
SKETCHES = {
    "western-azalea": [[(40, 760), (195, 812), (188, 905), (150, 1000), (190, 1085), (285, 1205), (228, 1330), (205, 1428), (0, 1428), (0, 1180)],
                       [(322, 1212), (400, 1288), (530, 1262), (572, 1428), (225, 1428), (225, 1336), (272, 1328)]],
    "foxglove": [[(560, 1322), (604, 1292), (650, 1228), (675, 1225), (675, 1483), (500, 1483), (505, 1340)]],
    "yellow-flag-iris": [[(188, 738), (298, 738), (322, 792), (445, 792), (445, 860), (330, 960), (310, 1140), (215, 1140), (190, 900)]],
}
# White and pale pink petals read as paper, so for these two only the marked parts can be gaps
GAPS_ONLY_IN = {
    "western-azalea": [[(285, 620), (370, 620), (350, 800), (480, 802), (520, 1000), (290, 1000)], [(385, 1100), (520, 1120), (440, 1145), (400, 1200)]],
    "foxglove": [[(285, 0), (900, 0), (900, 1483), (150, 1483), (150, 1080), (285, 1000)], [(165, 160), (215, 160), (235, 420), (170, 420), (150, 260)]],
}

def inside(polys: list, size: tuple[int, int]) -> np.ndarray:
    m = Image.new("1", size)
    for poly in polys: ImageDraw.Draw(m).polygon(poly, fill=1)
    return np.asarray(m)

def cut(name: str) -> None:
    im = Image.open(SRC / f"{name}.webp").convert("RGB")
    a = np.asarray(im).astype(int)
    paper = np.median(np.concatenate([a[:12].reshape(-1, 3), a[:, :8].reshape(-1, 3), a[:, -8:].reshape(-1, 3)]), axis=0)
    far = np.abs(a - paper).max(axis=2)
    outer, _ = nd.label(far < OUTER)
    edge = set(np.concatenate([outer[0], outer[-1], outer[:, 0], outer[:, -1]])) - {0}
    away = np.isin(outer, list(edge))
    inner, n = nd.label(nd.uniform_filter(far.astype(float), 3) < INNER)
    size = nd.sum(np.ones_like(inner), inner, range(1, n + 1))
    gaps = nd.binary_dilation(np.isin(inner, 1 + np.flatnonzero(size > GAP)), iterations=2) & (far < OUTER)
    away |= gaps & inside(GAPS_ONLY_IN[name], im.size) if name in GAPS_ONLY_IN else gaps
    away |= inside(SKETCHES.get(name, []), im.size)
    plant = ~away
    parts, n = nd.label(nd.binary_opening(plant))
    size = nd.sum(np.ones_like(parts), parts, range(1, n + 1))
    keep = nd.binary_dilation(parts == 1 + int(np.argmax(size)), iterations=2) & plant
    keep = nd.binary_erosion(keep, border_value=1)
    out = im.convert("RGBA")
    out.putalpha(Image.fromarray((keep * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(0.9)))
    for tag, w in WIDTHS.items():
        out.resize((w, round(out.height * w / out.width)), Image.LANCZOS).save(OUT / f"{name}{tag}.webp", quality=80, alpha_quality=85, method=6)
    print(name, out.size, f"{keep.mean():.2f}")

OUT.mkdir(exist_ok=True)
for plate in ("scotch-broom", "western-azalea", "foxglove", "giant-reed", "yellow-flag-iris"): cut(plate)
