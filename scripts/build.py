"""Construit assets/data.js à partir de toutes les sources locales.

Sources (dossier data/) :
  export/            export Letterboxd (CSV + listes)
  rss.json           entrées récupérées par sync.py (flux RSS public, les plus récentes)
  films_lb.json      films vus + note actuelle + affiche choisie (récupéré via ta session Letterboxd)
  poster_paths.json  ancien relevé d'affiches (critiques uniquement), en secours
  directors.json     photos des réalisateurs (fetch_directors.py)

Usage : python scripts/build.py
"""
import csv
import json
import re
import sys
import time
import unicodedata
import urllib.request
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
EXPORT = DATA / "export"
POSTERS = ROOT / "assets" / "posters"
LB_IMG = "https://a.ltrbxd.com/resized/"


def read_csv(path):
    with open(path, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def load_json(name, default):
    p = DATA / name
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else default


def slugify(text):
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def num(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


def read_list(path):
    lines = path.read_text(encoding="utf-8").splitlines()
    meta = next(csv.DictReader(lines[1:3]))
    start = next(i for i, l in enumerate(lines) if l.startswith("Position,"))
    return {
        "slug": path.stem,
        "title": meta["Name"].strip(),
        "description": meta.get("Description", "").strip(),
        "films": [f'{f["Name"]} ({f["Year"]})' for f in csv.DictReader(lines[start:])],
    }


class Films:
    def __init__(self):
        self.by_key = {}

    def get(self, title, year):
        key = f"{title} ({year})"
        if key not in self.by_key:
            self.by_key[key] = {
                "key": key, "title": title, "year": str(year), "url": None,
                "ratings": [],  # (date, note) : la plus récente gagne
                "reviews": [], "theater": False, "watched": None, "poster_src": None,
            }
        return self.by_key[key]


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    films = Films()

    # --- Export Letterboxd ---
    for r in read_csv(EXPORT / "watched.csv"):
        f = films.get(r["Name"], r["Year"])
        f["url"] = r["Letterboxd URI"]
        f["watched"] = r["Date"]
    for r in read_csv(EXPORT / "ratings.csv"):
        f = films.get(r["Name"], r["Year"])
        f["url"] = f["url"] or r["Letterboxd URI"]
        if num(r["Rating"]) is not None:
            f["ratings"].append((r["Date"], num(r["Rating"])))
    for r in read_csv(EXPORT / "diary.csv"):
        f = films.get(r["Name"], r["Year"])
        d = r["Watched Date"] or r["Date"]
        if num(r["Rating"]) is not None:
            f["ratings"].append((d, num(r["Rating"])))
        if "au cinema" in r["Tags"].lower():
            f["theater"] = True
        f["watched"] = max(f["watched"] or "", d)
    for r in read_csv(EXPORT / "reviews.csv"):
        text = r["Review"].replace("\r", "").strip()
        if not text:
            continue
        f = films.get(r["Name"], r["Year"])
        d = r["Watched Date"] or r["Date"]
        theater = "au cinema" in r["Tags"].lower()
        f["theater"] |= theater
        f["reviews"].append({"date": d, "rating": num(r["Rating"]), "text": text,
                             "rewatch": r["Rewatch"] == "Yes", "theater": theater, "url": r["Letterboxd URI"]})

    # --- Flux RSS (entrées plus récentes que l'export) ---
    for e in load_json("rss.json", []):
        f = films.get(e["title"], e["year"])
        d = e["watched"]
        f["watched"] = max(f["watched"] or "", d)
        f["url"] = f["url"] or e["link"]
        if e["rating"] is not None:
            f["ratings"].append((d, e["rating"]))
        f["theater"] |= e.get("theater", False)
        if e.get("poster") and not f["poster_src"]:
            f["poster_src"] = e["poster"]
        if e["text"] and not any(rv["date"] == d for rv in f["reviews"]):
            m = re.search(r"(\d+)$", e.get("guid") or "")  # id Letterboxd croissant = ordre de publication
            f["reviews"].append({"date": d, "rating": e["rating"], "text": e["text"], "rewatch": e["rewatch"],
                                 "theater": e.get("theater", False), "url": e["link"],
                                 "seq": int(m.group(1)) if m else 0})

    # --- Relevé via ta session : note actuelle + affiche choisie ---
    lb_file = DATA / "films_lb.json"
    lb_date = datetime.fromtimestamp(lb_file.stat().st_mtime).strftime("%Y-%m-%d") if lb_file.exists() else ""
    for e in load_json("films_lb.json", []):
        if e["name"] not in films.by_key:
            continue  # film absent de l'export et du RSS : ignoré
        f = films.by_key[e["name"]]
        if e.get("rating") is not None:
            f["ratings"].append((lb_date, e["rating"]))
        if e.get("poster"):
            f["poster_src"] = LB_IMG + e["poster"] + "-0-600-0-900-crop.jpg"
    for name, path in load_json("poster_paths.json", {}).items():
        if name in films.by_key and not films.by_key[name]["poster_src"]:
            films.by_key[name]["poster_src"] = LB_IMG + path + "-0-600-0-900-crop.jpg"

    # --- Affiches : téléchargées une fois, re-téléchargées si l'affiche choisie change ---
    POSTERS.mkdir(parents=True, exist_ok=True)
    sources = load_json("poster_sources.json", {})
    downloaded = 0
    for f in films.by_key.values():
        f["slug"] = slugify(f["key"])
        src = f.pop("poster_src")
        dest = POSTERS / f'{f["slug"]}.jpg'
        if src and (not dest.exists() or sources.get(f["key"]) not in (None, src)):
            try:
                req = urllib.request.Request(src, headers={"User-Agent": "Mozilla/5.0"})
                with urllib.request.urlopen(req, timeout=20) as resp:
                    dest.write_bytes(resp.read())
                downloaded += 1
                time.sleep(0.1)
            except Exception as ex:  # noqa: BLE001
                print("affiche KO :", f["key"], ex)
        if src:
            sources[f["key"]] = src
        f["poster"] = f"assets/posters/{dest.name}" if dest.exists() else None
    (DATA / "poster_sources.json").write_text(json.dumps(sources, ensure_ascii=False, indent=1), encoding="utf-8")

    # --- Critiques structurées (data/structured/*.json) et plans de film ---
    structured = {}
    for p in sorted((DATA / "structured").glob("*.json")):
        structured.update(json.loads(p.read_text(encoding="utf-8")))
    # Traductions anglaises (data/translations/*.json) : même clé « Titre (Année)|date »,
    # valeurs {t: texte, b, a, p, m} (le verdict reste celui de la critique française)
    english = {}
    for p in sorted((DATA / "translations").glob("*.json")):
        english.update(json.loads(p.read_text(encoding="utf-8")))
    stills = load_json("stills.json", {})

    # --- Mise en forme finale ---
    out = []
    for f in films.by_key.values():
        f["reviews"].sort(key=lambda r: (r["date"], r.get("seq", 0)), reverse=True)
        for r in f["reviews"]:
            s = structured.get(f'{f["key"]}|{r["date"]}')
            if s:
                r["s"] = s
            e = english.get(f'{f["key"]}|{r["date"]}')
            if e:
                r["en"] = {"t": e.get("t")}
                if any(k in e for k in ("b", "a", "p", "m")):
                    r["en"]["s"] = {k: e[k] for k in ("b", "a", "p", "m") if k in e}
        f["verdict"] = next((r["s"]["v"] for r in f["reviews"] if "s" in r), None)
        f["still"] = stills.get(f["key"])
        f["rating"] = max(f.pop("ratings"), default=(None, None))[1]
        f["last"] = f["reviews"][0]["date"] if f["reviews"] else (f["watched"] or "")
        seq = f["reviews"][0].get("seq", 0) if f["reviews"] else 0  # départage les critiques du même jour
        for r in f["reviews"]:
            r.pop("seq", None)
        out.append((seq, f))
    out = [f for _, f in sorted(out, key=lambda t: (t[1]["last"], t[0]), reverse=True)]

    lists = [l for l in (read_list(p) for p in sorted((EXPORT / "lists").glob("*.csv"))) if l["films"]]
    directors = load_json("directors.json", {})
    for l in lists:
        if l["slug"] in directors:
            l["director"] = directors[l["slug"]]

    data = {
        "updated": datetime.now().strftime("%Y-%m-%d"),
        "stats": {
            "watched": len(out),
            "reviews": sum(len(f["reviews"]) for f in out),
            "theater": sum(f["theater"] for f in out),
        },
        "films": out,
        "lists": lists,
    }
    (ROOT / "assets" / "data.js").write_text("window.SITE_DATA = " + json.dumps(data, ensure_ascii=False) + ";\n", encoding="utf-8")
    write_feed(out)
    print(f"{len(out)} films, {data['stats']['reviews']} critiques, {len(lists)} listes, "
          f"{sum(1 for f in out if f['poster'])} affiches ({downloaded} nouvelles)")


SITE = "https://cedroki.github.io/cest2rick/"


def write_feed(films, n=20):
    """Flux RSS du site (feed.xml) : dernières critiques + articles. Brevo s'en sert pour prévenir les inscrits."""
    from email.utils import format_datetime
    from xml.sax.saxutils import escape

    def rfc822(d):
        return format_datetime(datetime.strptime(d, "%Y-%m-%d").replace(hour=20).astimezone())

    items = []
    for f in [f for f in films if f["reviews"]][:n]:
        r = f["reviews"][0]
        en = r.get("en", {})  # flux en anglais, comme le site (texte français si pas encore traduit)
        txt = (en.get("s", {}).get("b") or r["s"]["b"]) if "s" in r else re.sub(r"\s+", " ", en.get("t") or r["text"]).strip()
        if len(txt) > 300:
            txt = txt[:300].rsplit(" ", 1)[0] + "…"
        note = f" — {r['rating']:g}/5" if r["rating"] is not None else ""
        items.append((r["date"], f"Review: {f['title']} ({f['year']}){note}", SITE + "#/film/" + f["slug"],
                      f"film/{f['slug']}/{r['date']}", txt, f.get("poster")))
    arts = (ROOT / "assets" / "articles.js").read_text(encoding="utf-8")
    S = r'"((?:[^"\\]|\\.)*)"'  # chaîne JS entre guillemets
    pat = (r'slug: "([^"]+)",.*?title: T\(' + S + r',\s*' + S + r'\),\s*subtitle: T\(' + S + r',\s*' + S +
           r'\),\s*date: "([^"]+)",(?:.*?cover: "([^"?]+))?')
    for m in re.finditer(pat, arts, re.S):
        slug, _, title, _, sub, d, cover = m.groups()
        items.append((d, f"Article: {title}", SITE + "#/article/" + slug, "article/" + slug, sub, cover))
    items.sort(key=lambda i: i[0], reverse=True)

    def item(d, title, link, guid, desc, img):
        enc = f'\n      <enclosure url="{escape(SITE + img)}" length="0" type="image/jpeg"/>' if img else ""
        return (f"    <item>\n      <title>{escape(title)}</title>\n      <link>{escape(link)}</link>\n"
                f'      <guid isPermaLink="false">{escape(guid)}</guid>\n      <pubDate>{rfc822(d)}</pubDate>\n'
                f"      <description>{escape(desc)}</description>{enc}\n    </item>")

    xml = ('<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">\n  <channel>\n'
           "    <title>cest2rick — Film diary</title>\n"
           f"    <link>{SITE}</link>\n    <description>Film reviews and articles by cest2rick.</description>\n"
           "    <language>en</language>\n" + "\n".join(item(*i) for i in items) + "\n  </channel>\n</rss>\n")
    (ROOT / "feed.xml").write_text(xml, encoding="utf-8")

if __name__ == "__main__":
    main()
