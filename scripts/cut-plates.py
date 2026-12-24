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
                       [(306, 1226), (400, 1288), (530, 1262), (572, 1428), (225, 1428), (225, 1336), (268, 1330), (284, 1290), (298, 1250)]],
    "foxglove": [[(560, 1322), (604, 1292), (650, 1228), (675, 1225), (675, 1483), (500, 1483), (505, 1340)]],
        # iris, the last two: a blue printing slip, and the petal tip the plate cuts off flat, rounded instead
    "yellow-flag-iris": [[(212, 745), (372, 740), (372, 806), (440, 806), (432, 842), (414, 880), (388, 915), (358, 958), (328, 1020), (300, 1080), (286, 1128), (215, 1140), (190, 900)],
                         [(365, 391), (380, 393), (378, 404), (367, 403)],
                         [(0, 330), (34, 366), (20, 384), (10, 406), (4, 428), (2, 446), (0, 446)]],
}
# White and pale pink petals read as paper, so for these two only the marked parts can be gaps
GAPS_ONLY_IN = {
    "foxglove": [[(285, 0), (900, 0), (900, 1483), (150, 1483), (150, 1080), (285, 1000)], [(165, 160), (215, 160), (235, 420), (170, 420), (150, 260)]],
}
# The azalea's petals are the paper's own color, so its gaps are traced by hand along the ink lines
TRACED = {
    "western-azalea": [
        [(281, 682), (300, 673), (312, 663), (322, 651), (335, 643), (344, 636), (352, 646), (362, 654), (375, 657), (395, 656), (386, 663), (377, 669), (370, 679), (364, 692), (363, 712), (358, 732), (356, 746), (350, 757), (342, 758), (341, 746), (332, 748), (330, 757),
         (334, 765), (345, 775), (357, 781), (364, 789), (373, 796), (384, 799), (395, 798), (406, 793), (404, 812), (401, 829), (390, 822), (372, 811), (350, 798), (330, 788), (310, 782), (295, 782), (297, 772), (297, 755), (288, 761), (281, 769), (283, 745), (282, 720)],
        [(242, 677), (263, 682), (263, 710), (261, 750), (262, 773), (255, 758), (245, 738), (236, 722), (237, 712), (242, 698)],
        [(286, 876), (300, 887), (330, 910), (360, 932), (379, 945), (374, 966), (345, 961), (300, 955), (296, 954), (294, 930), (293, 908), (288, 905)],
        [(400, 960), (420, 975), (441, 991), (425, 985), (410, 979), (398, 974)],
        [(313, 1097), (336, 1100), (321, 1130)],
        [(364, 1101), (400, 1102), (440, 1107), (480, 1113), (492, 1116), (470, 1117), (450, 1120), (435, 1127), (425, 1136), (421, 1144), (400, 1147), (375, 1150), (354, 1150), (370, 1146), (394, 1132), (381, 1114), (362, 1121), (349, 1132), (357, 1113)],
        [(456, 1053), (478, 1060), (488, 1071), (492, 1086), (495, 1099), (484, 1084), (474, 1070)],
    ],
}
INK = 60  # inside a traced gap, anything this far from the paper color is the ink line itself and stays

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
    if name in TRACED: away |= inside(TRACED[name], im.size) & (far < INK)
    else: away |= gaps & inside(GAPS_ONLY_IN[name], im.size) if name in GAPS_ONLY_IN else gaps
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
