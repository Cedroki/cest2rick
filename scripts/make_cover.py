"""Affiche de l'article « Pourquoi aller au cinéma » : Dune 2 / Lost Highway / Oldboy en trois panneaux obliques."""
import random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageEnhance

ROOT = Path(__file__).resolve().parent.parent
W, H, SL = 1920, 1080, 130          # taille, décalage de l'oblique
ACCENT = (179, 18, 46)
FONTS = Path("C:/Windows/Fonts")

def layer(name, focal_x, zoom=1.0):
    im = Image.open(ROOT / "assets/stills" / f"{name}.jpg").convert("RGB")
    s = H / im.height * zoom
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    return im, focal_x * s

panels = [  # (image, x focal dans l'image d'origine 1200px, zoom, polygone)
    ("dune-part-two-2024", 600, 1.0, [(0, 0), (700, 0), (700 - SL, H), (0, H)]),
    ("lost-highway-1997", 250, 1.06, [(700, 0), (1340, 0), (1340 - SL, H), (700 - SL, H)]),
    ("oldboy-2003", 560, 1.1, [(1340, 0), (W, 0), (W, H), (1340 - SL, H)]),
]

canvas = Image.new("RGB", (W, H))
for name, fx, zoom, poly in panels:
    im, f = layer(name, fx, zoom)
    cx = sum(p[0] for p in poly) / len(poly)
    x, y = round(cx - f), 150 - 60  # commence juste sous le bandeau
    tile = Image.new("RGB", (W, H)); tile.paste(im, (x, y))
    mask = Image.new("L", (W, H)); ImageDraw.Draw(mask).polygon(poly, fill=255)
    canvas.paste(tile, (0, 0), mask)

# étalonnage commun : un peu de contraste, couleurs chaudes resserrées
canvas = ImageEnhance.Contrast(canvas).enhance(1.12)
canvas = ImageEnhance.Color(canvas).enhance(0.9)
warm = Image.new("RGB", (W, H), (40, 12, 8))
canvas = Image.blend(canvas, warm, 0.10)

# vignette + dégradé haut pour le texte
vig = Image.new("L", (W, H), 0)
d = ImageDraw.Draw(vig)
for i in range(60):
    d.rectangle([i * 9, i * 5, W - i * 9, H - i * 5], fill=int(110 + 145 * i / 60))
vig = vig.filter(ImageFilter.GaussianBlur(80))
canvas = Image.composite(canvas, Image.new("RGB", (W, H)), vig)
BAND = 150  # bandeau noir d'affiche en haut
top = Image.new("L", (W, H), 0)
td = ImageDraw.Draw(top)
td.rectangle([0, 0, W, BAND], fill=255)
for yy in range(BAND, BAND + 50):
    td.line([(0, yy), (W, yy)], fill=int(255 * (1 - (yy - BAND) / 50) ** 2))
canvas = Image.composite(Image.new("RGB", (W, H), (12, 11, 10)), canvas, top)

# séparations : trait blanc + trait rouge
d = ImageDraw.Draw(canvas)
for x0 in (700, 1340):
    k = BAND / H  # les traits partent sous le bandeau
    d.line([(x0 - SL * k, BAND), (x0 - SL, H)], fill=(250, 248, 244), width=10)
    d.line([(x0 + 9 - SL * k, BAND), (x0 + 9 - SL, H)], fill=ACCENT, width=5)

# grain argentique
random.seed(7)
noise = Image.effect_noise((W, H), 28).convert("RGB")
canvas = Image.blend(canvas, noise, 0.06)

# typographie d'affiche, en haut
d = ImageDraw.Draw(canvas)
small = ImageFont.truetype(str(FONTS / "segoeuib.ttf"), 22)
bill = ImageFont.truetype(str(FONTS / "georgiab.ttf"), 44)
def spaced(text, font, y, fill, gap):
    widths = [d.textlength(c, font=font) for c in text]
    x = (W - (sum(widths) + gap * (len(text) - 1))) / 2
    for c, w in zip(text, widths):
        d.text((x, y), c, font=font, fill=fill); x += w + gap
spaced("UN MANIFESTE POUR LA SALLE", small, 28, (200, 195, 190), 7)
spaced("DUNE  ·  LOST HIGHWAY  ·  OLDBOY", bill, 66, (255, 255, 255), 8)

out = ROOT / "assets/articles/cinema-cover.jpg"
canvas.save(out, quality=88, optimize=True, progressive=True)
print(out)
