"""Bandeau « À l'affiche » de l'accueil : moitié gauche Doctor Doom, moitié droite Paul Atréides (crâne rasé).

Usage : python scripts/make_affiche.py <affiche_doom> <affiche_dune>   (affiches Letterboxd en grand format)
"""
import random
import sys
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parent.parent
W, H, MID = 2400, 1000, 1200
ACCENT = (179, 18, 46)


def ramp(size, x0, x1, horizontal=True):
    """Masque : 0 avant x0, 255 après x1 (ou l'inverse si x1 < x0)."""
    n = size[0] if horizontal else size[1]
    vals = []
    for i in range(n):
        t = min(max((i - x0) / (x1 - x0), 0), 1)
        vals.append(int(255 * t * t * (3 - 2 * t)))
    m = Image.new("L", (n, 1) if horizontal else (1, n))
    m.putdata(vals)
    return m.resize(size)


def place(im, unit, x, y):
    """Pose l'affiche (coordonnées en 600 x 900) à l'échelle `unit` px, coin haut-gauche en x, y."""
    return im.resize((round(600 * unit), round(900 * unit)), Image.LANCZOS), round(x), round(y)


doom = ImageOps.mirror(Image.open(sys.argv[1]).convert("RGB"))
dune = Image.open(sys.argv[2]).convert("RGB")

# Moitié gauche : Doom, le nez contre la coupure, la capuche fondue dans le noir
U = 1.3
im, x, y = place(doom, U, MID - 600 * U, 425 - 245 * U)
mask = ImageChops.multiply(ramp(im.size, 0, 260), ramp(im.size, 0, 170, False))
left = Image.new("RGB", (MID, H), (5, 7, 6))
left.paste(im, (x, y), mask)

# Moitié droite : Paul, coupé au milieu du nez, le fond prolongé vers la droite
U = 2.25
im, x, y = place(dune, U, -297 * U, 28 - 90 * U)
sand = im.crop((im.width - 260, 0, im.width - 20, 330)).resize((1, 1), Image.BOX).getpixel((0, 0))
right = Image.new("RGB", (W - MID, H), sand)
right.paste(im, (x, y), ramp(im.size, im.width - 6, im.width - 330))

canvas = Image.new("RGB", (W, H))
canvas.paste(left, (0, 0))
canvas.paste(right, (MID, 0))
canvas = ImageEnhance.Contrast(canvas).enhance(1.05)

# Grain commun, puis la coupure : trait blanc et trait rouge, comme sur la couverture de l'article
random.seed(7)
canvas = Image.blend(canvas, Image.effect_noise((W, H), 26).convert("RGB"), 0.05)
d = ImageDraw.Draw(canvas)
d.rectangle([MID - 4, 0, MID + 3, H], fill=(250, 248, 244))
d.rectangle([MID + 4, 0, MID + 8, H], fill=ACCENT)

out = ROOT / "assets/affiche/doomsday-dune-3.jpg"
out.parent.mkdir(parents=True, exist_ok=True)
canvas.save(out, quality=86, optimize=True, progressive=True)
print(out, out.stat().st_size // 1024, "Ko", "sable", sand)
