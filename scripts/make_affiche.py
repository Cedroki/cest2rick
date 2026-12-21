"""Habillage d'actualité du site : Doctor Doom au bord gauche de l'écran, Paul Atréides (crâne rasé) au bord droit.

Usage : python scripts/make_affiche.py <affiche_doom> <affiche_dune>   (affiches Letterboxd en grand format)
Les visages sont détourés à la main (coordonnées d'une affiche de 600 x 900) et leurs bords se dissolvent :
aucun fond de couleur. Sorties : WebP transparents de 800 px de large.
"""
import sys
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets/affiche"
OUT.mkdir(parents=True, exist_ok=True)
WIDTH = 800


def spline(pts, steps=30):
    """Courbe lisse passant par tous les points (Catmull-Rom)."""
    p = [pts[0], *pts, pts[-1]]
    out = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        for i in range(steps):
            t = i / steps
            out.append(tuple(0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t
                                    + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in (0, 1)))
    return out + [pts[-1]]


def fade(size, a, b, horizontal=True):
    """0 en a, 255 en b (a > b : fondu inversé)."""
    n = size[0] if horizontal else size[1]
    vals = [int(255 * (t := min(max((i - a) / (b - a), 0), 1)) ** 2 * (3 - 2 * t)) for i in range(n)]
    m = Image.new("L", (n, 1) if horizontal else (1, n))
    m.putdata(vals)
    return m.resize(size)


def cut(path, box, shapes):
    """Découpe `box` et garde seulement les formes [(points, flou)] ; renvoie image, masque, échelle."""
    x0, y0, x1, y1 = box
    im = Image.open(path).convert("RGB")
    k = im.width / 600
    im = im.crop((round(x0 * k), round(y0 * k), round(x1 * k), round(y1 * k)))
    im = im.resize((WIDTH, round(im.height * WIDTH / im.width)), Image.LANCZOS)
    k = WIDTH / (x1 - x0)
    mask = Image.new("L", im.size)
    for pts, blur in shapes:
        pad = 200  # marge, pour que le flou n'entame pas le bord collé à l'écran
        m = Image.new("L", (im.width + 2 * pad, im.height + 2 * pad))
        ImageDraw.Draw(m).polygon([((x - x0) * k + pad, (y - y0) * k + pad) for x, y in pts], fill=255)
        m = m.filter(ImageFilter.GaussianBlur(blur * k)).crop((pad, pad, pad + im.width, pad + im.height))
        mask = ImageChops.lighter(mask, m)
    return im, mask, k


# Doom : contour réel du métal, sans la capuche ni le noir ; ses bords, dans l'ombre sur l'affiche, sont éclaircis
helmet = [(-80, 128), (14, 130)] + spline([(18, 107), (60, 94), (130, 78), (200, 70), (270, 80), (340, 100), (396, 118)]) + \
         spline([(402, 135), (402, 190), (394, 250), (400, 288), (413, 312), (414, 380), (416, 440)]) + \
         spline([(396, 464), (391, 530), (383, 610), (371, 690), (362, 780), (345, 850), (310, 900)]) + [(-80, 900)]
core = spline([(-120, 200), (60, 190), (200, 185), (290, 200), (320, 240), (320, 330), (310, 420), (285, 530), (250, 660), (220, 900)]) + [(-120, 900)]
box = (0, 60, 425, 880)
im, mask, k = cut(sys.argv[1], box, [(helmet, 2)])
inner = cut(sys.argv[1], box, [(core, 35)])[1]
lit = im.point(lambda v: round(255 * (v / 255) ** .52 * .92))
im = Image.composite(im.point(lambda v: round(255 * (v / 255) ** .85)), lit, inner)
im.putalpha(ImageChops.multiply(mask, fade(im.size, im.height, im.height - 200 * k, False)))
im.save(OUT / "doom.webp", quality=84, method=6)

# Paul : tête, cou et voile, sans le fond de l'affiche ; puis retourné, le nez au bord droit de l'écran
head = spline([(200, 90), (297, 87), (345, 94), (388, 122), (416, 162), (428, 215), (430, 276), (444, 278),
               (448, 300), (440, 335), (424, 352), (424, 400)]) + [(200, 400)]
veil = spline([(200, 300), (300, 298), (370, 318), (430, 330), (500, 352), (560, 372), (600, 380)]) + \
       spline([(600, 402), (560, 428), (500, 456), (445, 466), (400, 454), (360, 400)]) + [(200, 400)]
bust = spline([(200, 340), (350, 360), (388, 440), (440, 474), (478, 520), (500, 620)]) + [(200, 620)]
im, mask, k = cut(sys.argv[2], (297, 60, 520, 540), [(head, 1.5), (veil, 2), (bust, 7)])
mask = ImageChops.multiply(mask, fade(im.size, im.height, im.height - 110 * k, False))
mask = ImageChops.multiply(mask, fade(im.size, im.width, im.width - 75 * k))
im.putalpha(mask)
ImageOps.mirror(im).save(OUT / "paul.webp", quality=84, method=6)

for f in ("doom.webp", "paul.webp"):
    print(f, Image.open(OUT / f).size, (OUT / f).stat().st_size // 1024, "Ko")
