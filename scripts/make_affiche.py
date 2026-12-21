"""Habillage d'actualité du site : Doctor Doom au bord gauche de l'écran, Paul Atréides (crâne rasé) au bord droit.

Usage : python scripts/make_affiche.py <affiche_doom> <affiche_dune>   (affiches Letterboxd en grand format)
Les coordonnées sont celles d'une affiche de 600 x 900. Sorties : WebP de 900 px de large, fondus en haut et en bas.
"""
import sys
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets/affiche"
OUT.mkdir(parents=True, exist_ok=True)


def crop(path, x0, y0, x1, y1, width=900):
    im = Image.open(path).convert("RGB")
    k = im.width / 600
    im = im.crop((round(x0 * k), round(y0 * k), round(x1 * k), round(y1 * k)))
    return im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)


def fade(size, a, b, horizontal=True):
    n = size[0] if horizontal else size[1]
    vals = [int(255 * (t := min(max((i - a) / (b - a), 0), 1)) ** 2 * (3 - 2 * t)) for i in range(n)]
    m = Image.new("L", (n, 1) if horizontal else (1, n))
    m.putdata(vals)
    return m.resize(size)


def soften(im, top, bottom):
    """Efface le haut et le bas (en px), pour fondre l'image dans la couleur unie de la marge."""
    a = fade(im.size, 0, top, False)
    b = fade(im.size, im.height, im.height - bottom, False) if bottom else None
    im.putalpha(ImageChops.multiply(a, b) if b else a)
    return im


# fade() avec a > b donne un fondu inversé ; le fondu latéral vers la page est fait en CSS (mask-image)

# Doom : le nez au bord gauche de l'écran ; le logo du film est noyé dans le noir de la capuche
im = crop(sys.argv[1], 0, 0, 520, 900)
k = im.width / 520
logo = Image.new("L", im.size)
ImageDraw.Draw(logo).rectangle([352 * k, 778 * k, im.width, 885 * k], fill=255)
im.paste((3, 4, 4), (0, 0), logo.filter(ImageFilter.GaussianBlur(14)))
soften(im, 70 * k, 90 * k).save(OUT / "doom.webp", quality=84, method=6)

# Paul : coupé au milieu du nez par le bord droit. Moitié droite de l'affiche, retournée : le crâne y est dégagé
im = ImageOps.mirror(crop(sys.argv[2], 297, 0, 514, 535))
k = im.width / 217
soften(im, 90 * k, 90 * k).save(OUT / "paul.webp", quality=80, method=6)

for f in ("doom.webp", "paul.webp"):
    print(f, Image.open(OUT / f).size, (OUT / f).stat().st_size // 1024, "Ko")
