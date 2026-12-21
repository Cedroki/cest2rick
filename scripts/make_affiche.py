"""Habillage d'actualité du site : Doctor Doom au bord gauche de l'écran, Paul Atréides (crâne rasé) au bord droit.

Usage : python scripts/make_affiche.py <plan_doom 1200x675> <affiche_dune 600x900 ou plus>
Chaque personnage est montré en buste ; le décor autour de lui se dissout progressivement (pas de découpe nette,
pas de fond de couleur). Sorties : WebP transparents dans assets/affiche/.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets/affiche"
OUT.mkdir(parents=True, exist_ok=True)


def fade(size, a, b, horizontal=True):
    """0 en a, 255 en b (a > b : fondu inversé)."""
    n = size[0] if horizontal else size[1]
    vals = [int(255 * (t := min(max((i - a) / (b - a), 0), 1)) ** 2 * (3 - 2 * t)) for i in range(n)]
    m = Image.new("L", (n, 1) if horizontal else (1, n))
    m.putdata(vals)
    return m.resize(size)


def shape(size, pts, grow, blur):
    """Silhouette élargie de `grow` px puis floutée de `blur` px, sans fondu sur les bords de l'image."""
    pad = 3 * blur + grow + 10
    m = Image.new("L", (size[0] + 2 * pad, size[1] + 2 * pad))
    d = ImageDraw.Draw(m)
    p = [(x + pad, y + pad) for x, y in pts]
    d.polygon(p, fill=255)
    if grow:
        d.line(p, fill=255, width=2 * grow, joint="curve")
        for x, y in p:
            d.ellipse([x - grow, y - grow, x + grow, y + grow], fill=255)
    return m.filter(ImageFilter.GaussianBlur(blur)).crop((pad, pad, pad + size[0], pad + size[1]))


def dissolve(im, pts, near, far, far_level):
    """Personnage opaque, entouré d'un halo de son propre décor qui s'éteint."""
    halo = shape(im.size, pts, *far).point(lambda v: round(v * far_level))
    return ImageChops.lighter(shape(im.size, pts, *near), halo)


def erase(im, box, thr):
    """Efface des lettres claires et fines dans `box` en diffusant les pixels voisins."""
    a = np.asarray(im.crop(box)).astype(float)
    g = im.crop(box).convert("L")
    m = np.asarray(g).astype(int) - np.asarray(g.filter(ImageFilter.GaussianBlur(28))).astype(int) > thr
    m = np.asarray(Image.fromarray((m * 255).astype("uint8")).filter(ImageFilter.MaxFilter(9))) > 0
    for c in range(3):
        a[..., c][m] = a[..., c][~m].mean()
    for _ in range(1500):
        p = np.pad(a, ((1, 1), (1, 1), (0, 0)), mode="edge")
        a[m] = ((p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) / 4)[m]
    rng = np.random.default_rng(3)
    a[m] += rng.normal(0, 7, (m.sum(), 1))
    im.paste(Image.fromarray(a.clip(0, 255).astype("uint8")), box[:2])


# Doom : moitié éclairée du visage au bord gauche, capuche, épaule et cape
src = Image.open(sys.argv[1]).convert("RGB")
X0, X1, S = 610, 1010, 2
im = src.crop((X0, 0, X1, 675)).resize(((X1 - X0) * S, 675 * S), Image.LANCZOS)
body = [(560, 50), (612, 50), (655, 62), (690, 105), (715, 175), (745, 240), (778, 296), (830, 310), (878, 345),
        (906, 400), (930, 460), (950, 545), (985, 580), (1040, 640), (1060, 760), (560, 760)]
mask = dissolve(im, [((x - X0) * S, y * S) for x, y in body], (2, 5), (30, 60), .75)
mask = ImageChops.multiply(mask, fade(im.size, im.height - 8, im.height - 200, False))
mask = ImageChops.multiply(mask, fade(im.size, im.width, im.width - 200))
im = im.point(lambda v: round(255 * (v / 255) ** .88))
im.putalpha(mask)
im.save(OUT / "doom.webp", quality=86, method=6)

# Paul : le nez au bord droit (moitié droite de l'affiche, retournée), voile et épaule jusqu'en bas
src = Image.open(sys.argv[2]).convert("RGB").resize((1500, 2250), Image.LANCZOS)
S = 2.5
for box in ((690, 1440, 980, 1515), (690, 1915, 940, 1975), (690, 1335, 812, 2010)):  # PART THREE, reflet, D U N E
    erase(src, box, 42)
X0 = 299
im = src.crop((round(X0 * S), 0, 1500, 2200))
body = [(200, 88), (299, 87), (345, 94), (388, 122), (416, 162), (430, 215), (432, 276), (448, 300), (442, 332), (520, 330),
        (600, 250), (700, 250), (700, 470), (560, 450), (470, 480), (530, 520), (580, 570), (604, 640), (590, 760), (560, 950), (200, 950)]
mask = dissolve(im, [((x - X0) * S, y * S) for x, y in body], (4, 14), (50, 70), .7)
mask = ImageChops.multiply(mask, fade(im.size, im.height, im.height - 420, False))
mask = ImageChops.multiply(mask, fade(im.size, im.width, im.width - 260))
im.putalpha(mask)
im = ImageOps.mirror(im)
im.save(OUT / "paul.webp", quality=80, method=6)

for f in ("doom.webp", "paul.webp"):
    print(f, Image.open(OUT / f).size, (OUT / f).stat().st_size // 1024, "Ko")
