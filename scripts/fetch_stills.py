"""Télécharge un grand plan (backdrop) pour chaque film critiqué, depuis la page de ta critique
Letterboxd (/cest2rick/film/<slug>/) : c'est là qu'apparaît la bannière que tu as choisie.

Écrit assets/stills/<slug>.jpg et data/stills.json ({"Titre (Année)": "assets/stills/x.jpg"}).
Usage : python scripts/fetch_stills.py [--all]   (--all : re-télécharge aussi les films déjà traités)
"""
import json
import re
import sys
import time
import unicodedata
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UA = {"User-Agent": "Mozilla/5.0"}


def slugify(text):
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
        return r.read()


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    data = json.loads((ROOT / "assets" / "data.js").read_text(encoding="utf-8")[19:-2])
    lb = {f["name"]: f["slug"] for f in json.loads((ROOT / "data" / "films_lb.json").read_text(encoding="utf-8"))}
    out_dir = ROOT / "assets" / "stills"
    out_dir.mkdir(parents=True, exist_ok=True)
    store_path = ROOT / "data" / "stills.json"
    store = json.loads(store_path.read_text(encoding="utf-8")) if store_path.exists() else {}
    for f in data["films"]:  # films récents absents de films_lb : slug tiré du lien Letterboxd
        if f["key"] not in lb:
            m = re.search(r"/film/([^/]+)/", " ".join([f.get("url") or ""] + [r.get("url") or "" for r in f["reviews"]]))
            if m:
                lb[f["key"]] = m.group(1)
    redo = "--all" in sys.argv
    todo = [f for f in data["films"] if f["reviews"] and (redo or f["key"] not in store) and f["key"] in lb]
    print(len(todo), "films à traiter")
    for n, f in enumerate(todo, 1):
        try:
            page = get(f"https://letterboxd.com/cest2rick/film/{lb[f['key']]}/").decode("utf-8", "ignore")
            m = re.search(r'data-backdrop="([^"?]+)', page)
            if m:
                dest = out_dir / f"{slugify(f['key'])}.jpg"
                dest.write_bytes(get(m.group(1)))
                store[f["key"]] = f"assets/stills/{dest.name}"
            else:
                store.setdefault(f["key"], None)
        except Exception as e:  # noqa: BLE001
            print("KO", f["key"], e)
        if n % 25 == 0:
            store_path.write_text(json.dumps(store, ensure_ascii=False, indent=1), encoding="utf-8")
            print(n, "/", len(todo))
        time.sleep(1)
    store_path.write_text(json.dumps(store, ensure_ascii=False, indent=1), encoding="utf-8")
    print("fini :", sum(1 for v in store.values() if v), "plans")


if __name__ == "__main__":
    main()
