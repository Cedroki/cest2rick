"""Met le site à jour depuis le flux RSS public de Letterboxd, puis reconstruit les données.

Le flux contient tes ~50 dernières entrées de journal (notes, critiques, revisionnages).
Usage : python scripts/sync.py
"""
import html
import json
import re
import subprocess
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RSS_URL = "https://letterboxd.com/cest2rick/rss/"
STORE = ROOT / "data" / "rss.json"


def tag(item, name):
    m = re.search(rf"<{name}(?:\s[^>]*)?>(.*?)</{name}>", item, re.S)  # <guid isPermaLink="false"> a des attributs
    return html.unescape(m.group(1).strip()) if m else ""


def review_text(desc):
    desc = re.sub(r"^\s*<!\[CDATA\[|\]\]>\s*$", "", desc.strip())
    desc = re.sub(r"<p>\s*<img[^>]*>\s*</p>", "", desc)
    if re.fullmatch(r"\s*<p>Watched on [^<]*</p>\s*", desc):
        return ""
    desc = re.sub(r"<br\s*/?>", "\n", desc)
    paras = [re.sub(r"<[^>]+>", "", p).strip() for p in re.split(r"</p>\s*<p>", desc)]
    return html.unescape("\n\n".join(p for p in paras if p))


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    req = urllib.request.Request(RSS_URL, headers={"User-Agent": "Mozilla/5.0"})
    feed = urllib.request.urlopen(req, timeout=30).read().decode("utf-8")
    store = json.loads(STORE.read_text(encoding="utf-8")) if STORE.exists() else []
    for e in store:  # anciennes entrées enregistrées sans guid (bug corrigé)
        if not e.get("guid") and e.get("link"):
            e["guid"] = e["link"]
    known = {e["guid"] for e in store if e["guid"]}
    seen = {(e["title"], e["year"], e["watched"], e["rating"]) for e in store}
    added = []
    for item in feed.split("<item>")[1:]:
        guid = tag(item, "guid")
        title = tag(item, "letterboxd:filmTitle")
        if not title or guid in known:
            continue
        rk = (title, tag(item, "letterboxd:filmYear"), tag(item, "letterboxd:watchedDate") or "",
              float(tag(item, "letterboxd:memberRating")) if tag(item, "letterboxd:memberRating") else None)
        if rk in seen:
            continue
        desc = re.search(r"<description>(.*?)</description>", item, re.S)
        desc = desc.group(1) if desc else ""
        poster = re.search(r'<img src="([^"?]+)', desc)
        rating = tag(item, "letterboxd:memberRating")
        entry = {
            "guid": guid,
            "title": title,
            "year": tag(item, "letterboxd:filmYear"),
            "watched": tag(item, "letterboxd:watchedDate") or "",
            "rating": float(rating) if rating else None,
            "rewatch": tag(item, "letterboxd:rewatch") == "Yes",
            "text": review_text(desc),
            "link": tag(item, "link"),
            "poster": poster.group(1) if poster else None,
        }
        store.append(entry)
        added.append(entry)
    STORE.write_text(json.dumps(store, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(added)} nouvelle(s) entrée(s) RSS")
    for e in added[:15]:
        print(f"  {e['watched']}  {e['title']} ({e['year']})  {e['rating'] or ''}  {'critique' if e['text'] else ''}")
    subprocess.run([sys.executable, "-I", str(ROOT / "scripts" / "build.py")], check=True)


if __name__ == "__main__":
    main()
