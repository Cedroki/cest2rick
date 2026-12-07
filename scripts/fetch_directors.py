"""Télécharge une photo libre de droits (Wikimedia Commons) pour chaque réalisateur classé.

Écrit assets/directors/<slug>.jpg et data/directors.json (nom, photo, crédit, licence).
"""
import json
import sys
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UA = {"User-Agent": "cest2rick-site-builder/1.0 (personal film review site)"}

# slug de la liste Letterboxd -> page Wikipédia (anglais)
DIRECTORS = {
    "bong-joon-ho-ranking": "Bong Joon Ho",
    "brian-de-palma-ranking": "Brian De Palma",
    "christopher-nolan-ranking": "Christopher Nolan",
    "coen-brothers-ranking": "Coen brothers",
    "damien-chazelle-ranking": "Damien Chazelle",
    "david-fincher-ranking": "David Fincher",
    "denis-villeneuve-ranking": "Denis Villeneuve",
    "francis-ford-coppola-ranking": "Francis Ford Coppola",
    "martin-scorsese-ranking": "Martin Scorsese",
    "park-chan-wook-ranking": "Park Chan-wook",
    "paul-thomas-anderson-ranking": "Paul Thomas Anderson",
    "quentin-tarantino-ranking": "Quentin Tarantino",
    "ridley-scott-ranking": "Ridley Scott",
    "stanley-kubrick-ranking": "Stanley Kubrick",
    "steven-spielberg-ranking": "Steven Spielberg",
}
NAMES_FR = {"Coen brothers": "Joel & Ethan Coen"}


def fetch(url):
    for attempt in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
            time.sleep(10 * (attempt + 1))
    raise RuntimeError("trop de requêtes : " + url)


def get_json(url):
    return json.loads(fetch(url))


def strip_html(s):
    return re.sub(r"<[^>]+>", "", s or "").strip()


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    out_dir = ROOT / "assets" / "directors"
    out_dir.mkdir(parents=True, exist_ok=True)
    result = {}
    for slug, page in DIRECTORS.items():
        pi = get_json(
            "https://en.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=pageimages"
            "&piprop=name&titles=" + urllib.parse.quote(page)
        )
        filename = next(iter(pi["query"]["pages"].values())).get("pageimage")
        if not filename:
            print("pas d'image :", page)
            continue
        info = get_json(
            "https://en.wikipedia.org/w/api.php?action=query&format=json&prop=imageinfo"
            "&iiprop=url|extmetadata&iiurlwidth=500&titles=" + urllib.parse.quote("File:" + filename)
        )
        ii = next(iter(info["query"]["pages"].values()))["imageinfo"][0]
        meta = ii.get("extmetadata", {})
        dest = out_dir / f"{slug.replace('-ranking', '')}.jpg"
        dest.write_bytes(fetch(ii.get("thumburl") or ii["url"]))
        result[slug] = {
            "name": NAMES_FR.get(page, page),
            "photo": f"assets/directors/{dest.name}",
            "credit": strip_html(meta.get("Artist", {}).get("value")),
            "license": strip_html(meta.get("LicenseShortName", {}).get("value")),
            "source": ii.get("descriptionurl", ""),
        }
        print("ok", page, "-", result[slug]["license"])
        time.sleep(3)
    (ROOT / "data" / "directors.json").write_text(json.dumps(result, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
