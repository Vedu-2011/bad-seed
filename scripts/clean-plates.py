"""Clean display copies of the Thomé seed-packet drawings for the home page. The plates in public/clips/plates/ are never changed.

The scans have brown, shaded edges (the book's fold and page rim). For each plate this finds the paper's color around every spot, divides it
out so the paper is one even cream (the packet's own color), and trims the outer rim. The drawing itself is not redrawn or recolored by hand.

Sources: Wikimedia Commons File:Illustration_<name>.jpg (Otto Wilhelm Thomé, 1885, public domain), names in docs/DESIGN.md.
usage: python3 -I scripts/clean-plates.py <folder with the Commons jpgs>   ->  public/clips/plates-clean/<plant>.webp and <plant>-s.webp
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

PAPER = np.array([0xFB, 0xF3, 0xD4], float)  # --packet in app/home.css
OUT = Path("public/clips/plates-clean")
LARGE, SMALL = 900, 440  # widths in px
# plant: (Commons name, crop as shares of the page: left, top, right, bottom). Crops keep the whole plant and drop the printed caption and the rim.
PLATES = {
    "foxglove": ("Digitalis_purpurea0", (.045, .02, .955, .905)),
    "scotch-broom": ("Cytisus_scoparius0", (.045, .02, .955, .905)),
    "giant-reed": ("Arundo_donax0", (.045, .02, .955, .905)),
    "yellow-flag-iris": ("Iris_pseudacorus0", (.045, .02, .955, .905)),
    "english-ivy": ("Hedera_helix0", (.045, .02, .955, .905)),
    "gorse": ("Ulex_europaeus0", (.045, .02, .955, .905)),
    "english-holly": ("Ilex_aquifolium0", (.045, .02, .955, .905)),
    "western-azalea": ("Flore_des_serres_v14_105a", (.03, .015, .965, .925)),  # Flore des Serres vol. 14, public domain; the native swap
    "fennel": ("Foeniculum_vulgare0", (.045, .02, .955, .905)),
}


def clean(img: Image.Image) -> Image.Image:
    a = np.asarray(img.convert("RGB"), float)
    small = np.asarray(img.convert("RGB").resize((img.width // 6, img.height // 6), Image.BOX), float)
    # paper = the brightest color near each spot; the drawing is darker or more colorful, so a high percentile skips it
    size = max(9, small.shape[1] // 7)
    field = np.stack([nd.percentile_filter(small[..., c], 88, size=(size, max(5, size // 2)), mode="nearest") for c in range(3)], -1)
    field = nd.gaussian_filter(field, (size / 2.5, size / 5, 0), mode="nearest")
    paper = np.stack([np.asarray(Image.fromarray(field[..., c].astype("float32")).resize(img.size, Image.BICUBIC)) for c in range(3)], -1)
    ratio = np.clip(a / np.maximum(paper, 60), 0, 1.06)
    # what is almost paper becomes exactly paper, so the plate has no visible box on the packet
    near = np.clip((ratio.min(-1) - .84) / .10, 0, 1)[..., None]
    out = PAPER * np.minimum(ratio, 1) * (1 - near) + PAPER * near
    return Image.fromarray(np.clip(out, 0, 255).astype("uint8"))


def main(src: Path) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for plant, (name, (l, t, r, b)) in PLATES.items():
        page = Image.open(src / f"{name}.jpg")
        w, h = page.size
        done = clean(page.crop((int(l * w), int(t * h), int(r * w), int(b * h))))
        for width, tail in ((LARGE, ""), (SMALL, "-s")):
            done.resize((width, round(done.height * width / done.width)), Image.LANCZOS).save(OUT / f"{plant}{tail}.webp", quality=80, method=6)
        print(plant, done.size)


if __name__ == "__main__":
    main(Path(sys.argv[1]))
