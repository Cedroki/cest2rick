"""Habillage d'actualité du site : Paul Atréides (crâne rasé) au bord gauche de l'écran, Doctor Doom au bord droit.

Usage : python scripts/make_affiche.py <plan_doom 16:9> <masque_doom> <affiche_dune 2000x3000> <masque_dune>
Masques (blanc = personnage) : outil rembg, modèle birefnet-general-lite, même taille que l'image.
Aucun halo ni décor : seuls les personnages restent. Sorties : WebP transparents dans assets/affiche/.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageChops, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets/affiche"
OUT.mkdir(parents=True, exist_ok=True)


def fade(size, a, b):
    """Fondu horizontal : 0 en a, 255 en b (a > b : fondu inversé)."""
    vals = [int(255 * (t := min(max((i - a) / (b - a), 0), 1)) ** 2 * (3 - 2 * t)) for i in range(size[0])]
    m = Image.new("L", (size[0], 1))
    m.putdata(vals)
    return m.resize(size)


def cutout(im, mask):
    """Resserre le masque d'environ 1 px et remplace la couleur du contour par celle de l'intérieur (pas de liseré)."""
    a = np.asarray(im).astype(float)
    solid = (np.asarray(mask.filter(ImageFilter.MinFilter(5))) > 250).astype(float)
    num, den = a * solid[..., None], solid
    box = ImageFilter.BoxBlur(4)
    den_b = np.asarray(Image.fromarray((den * 255).astype("uint8")).filter(box)).astype(float) / 255
    num_b = np.asarray(Image.fromarray(num.clip(0, 255).astype("uint8")).filter(box)).astype(float)
    edge = (solid == 0) & (den_b > .04)
    a[edge] = (num_b[edge] / den_b[edge][:, None]).clip(0, 255)
    out = Image.fromarray(a.astype("uint8"))
    alpha = mask.point(lambda v: min(255, max(0, round((v - 70) * 255 / 165))))
    out.putalpha(alpha)
    return out


def erase(im, box, thr):
    """Efface des lettres claires et fines dans `box` en diffusant les pixels voisins."""
    a = np.asarray(im.crop(box)).astype(float)
    g = im.crop(box).convert("L")
    m = np.asarray(g).astype(int) - np.asarray(g.filter(ImageFilter.GaussianBlur(37))).astype(int) > thr
    m = np.asarray(Image.fromarray((m * 255).astype("uint8")).filter(ImageFilter.MaxFilter(11))) > 0
    for c in range(3):
        a[..., c][m] = a[..., c][~m].mean()
    for _ in range(1800):
        p = np.pad(a, ((1, 1), (1, 1), (0, 0)), mode="edge")
        a[m] = ((p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) / 4)[m]
    a[m] += np.random.default_rng(3).normal(0, 7, (m.sum(), 1))
    im.paste(Image.fromarray(a.clip(0, 255).astype("uint8")), box[:2])


# Doom : le nez au bord droit (coordonnées du plan ramené à 1400 px de large), agrandi pour les écrans haute densité
src, mask = Image.open(sys.argv[1]).convert("RGB"), Image.open(sys.argv[2]).convert("L")
S = src.width / 1400
box = (round(378 * S), 0, round(678 * S), src.height)
im, mask = src.crop(box), mask.crop(box)
size = (round(im.width * 1.7), round(im.height * 1.7))
im = im.resize(size, Image.LANCZOS).filter(ImageFilter.UnsharpMask(2.2, 70, 2))
im = im.point(lambda v: round(255 * (v / 255) ** .88))
cutout(im, mask.resize(size, Image.BICUBIC)).save(OUT / "doom.webp", quality=92, method=6)

# Paul : le nez au bord gauche (moitié droite de l'affiche, coordonnées 600 x 900)
src, mask = Image.open(sys.argv[3]).convert("RGB"), Image.open(sys.argv[4]).convert("L")
S = src.width / 600
for b in ((276, 576, 392, 606), (276, 766, 376, 790), (276, 534, 325, 804)):  # PART THREE, reflet, D U N E
    erase(src, tuple(round(v * S) for v in b), 42)
box = (round(299 * S), 0, src.width, round(880 * S))
part = src.crop(box)
# en bas, entre les rochers, le masque garde un bout de la toile claire du fond : on l'enlève
clear = np.asarray(part.convert("L").filter(ImageFilter.GaussianBlur(5))) > 140
clear[:round(790 * S)] = False
clear = Image.fromarray((clear * 255).astype("uint8")).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1.5))
im = cutout(part, ImageChops.subtract(mask.crop(box), clear))
# le voile sort de l'affiche à droite : court fondu, pour ne pas le couper net
im.putalpha(ImageChops.multiply(im.getchannel("A"), fade(im.size, im.width, round(im.width - 45 * S))))
im.save(OUT / "paul.webp", quality=86, method=6)

for f in ("doom.webp", "paul.webp"):
    print(f, Image.open(OUT / f).size, (OUT / f).stat().st_size // 1024, "Ko")
