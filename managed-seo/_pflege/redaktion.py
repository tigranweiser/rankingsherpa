"""Gemeinsame Artikelvorlage für Zubehörvergleiche und Ratgeber."""
from html import escape
from pathlib import Path
from string import Template
import re
import json
from html import unescape
from mausgroesse import groessenvergleich
from angebote import platzcheck


PFLEGE = Path(__file__).resolve().parent
RATGEBER = "/ratgeber/"
MARKER = "<!-- pcscout:ratgeber-erganzungen -->"
END_MARKER = "<!-- /pcscout:ratgeber-erganzungen -->"
SLOT = re.compile(r"@@(bild|angebot):([a-z0-9]+)@@")


def ratgeber_daten(lesen, check_slug):
    for path in sorted((PFLEGE / "ratgeber").glob("*.json")):
        check_slug(path.stem)
        yield dict(lesen(path), route=RATGEBER + path.stem + "/")


def fps_werkzeug(item, katalog):
    gruppen = {rate: [] for rate in item.get("hertz", ())}
    for auswahl in item["auswahl"]:
        monitor = katalog[auswahl["produkt"]]
        link = f'<a href="#{escape(monitor["anker"])}">{escape(monitor["name"])}</a>'
        gruppen.setdefault(monitor["bildwiederholrate"], []).append(link)

    raten = []
    for hz, links in sorted(gruppen.items()):
        modelle = ' <span aria-hidden="true">·</span> '.join(links)
        produktlinks = f'<div class="fps-models">{modelle}</div>' if links else ''
        raten.append(
            f'<li class="fps-rate" data-hz="{hz}">'
            f'<div class="fps-rate-top"><strong>{hz} Hz</strong><span data-fps-share></span></div>'
            '<div class="fps-track" aria-hidden="true"><span data-fps-bar></span></div>'
            '<p class="fps-count" data-fps-count></p>'
            f'{produktlinks}</li>'
        )

    beispiele = (60, 120, 144, 240) if item.get("hertz") else dict.fromkeys((60, 144, 240, max(gruppen)))
    tasten = ''.join(
        f'<button type="button" data-fps-example="{fps}" aria-pressed="false">{fps} FPS</button>'
        for fps in beispiele
    )
    vorlage = Template((PFLEGE / "vorlagen/fps-check.tpl").read_text(encoding="utf-8"))
    if item.get("hertz"):
        vorlage = Template(re.sub(r'    <p><strong>FPS sind.*?</p>\n','',vorlage.template)
            .replace('Bildwiederholraten der Monitore im Artikel','Bildwiederholraten im Vergleich'))
    return vorlage.substitute(raten='\n'.join(raten), beispiele=tasten)


def artikel(item, katalog, photo, bild, button):
    details = item["redaktion"]
    raw = (PFLEGE / "redaktion" / details["fragment"]).read_text(encoding="utf-8")

    def ausfuellen(match):
        kind, key = match.groups()
        product = katalog[key]
        return bild(product) if kind == "bild" else button(
            product,
            "Beim Hersteller ansehen" if product["angebot"]["shop"] == "Hersteller" else None,
        )

    body = SLOT.sub(ausfuellen, raw)
    if "@@fps-check@@" in body:
        body = body.replace("@@fps-check@@", fps_werkzeug(item, katalog))
    for slot in ("webcam", "monitorformat", "speicherbedarf"):
        if f"@@{slot}@@" in body:
            tool = (PFLEGE / "vorlagen" / f"{slot}.tpl").read_text(encoding="utf-8").strip()
            body = body.replace(f"@@{slot}@@", tool)
    if "@@mausformen@@" in body:
        body = body.replace("@@mausformen@@", groessenvergleich(item["maeuse"]))
    if "@@platzcheck@@" in body:
        check = platzcheck(item["komponenten"])
        if not check:
            raise ValueError("Keine Grafikkarten mit Maß für den Platzcheck")
        body = body.replace("@@platzcheck@@", check)
    if "@@" in body:
        raise ValueError(f'Offener Baustein in {details["fragment"]}')
    # In den Kaufhilfen gehört der Vorspann zusammen. Die Lesespalte
    # beginnt mit der ersten Zwischenüberschrift, auch auf kleinen Geräten.
    einleitung = f'<p>{escape(item["einleitung"])}</p>'
    if item.get("thema"):
        vorspann, titel, rest = body.partition("<h2")
        if titel and vorspann.strip() and re.fullmatch(r"(?:\s*<p>[^<]*</p>\s*)+", vorspann):
            einleitung += vorspann.strip()
            body = titel + rest
    erweiterung = ' pc-guide' if item.get("thema") else ''
    fotoklasse = ' class="guide-cutout"' if item.get('produktfoto') else ''
    anzeigetitel = escape(item["h1"]).replace("Weihnachtsgeschenke", "Weihnachts&shy;geschenke")
    return (
        f'<article class="wrap mouse-page gear-article{erweiterung}">'
        f'<header class="mouse-hero gear-hero"><div class="mouse-heading">'
        f'<span class="cmp-label">{escape(details["rubrik"])}</span>'
        f'<h1>{anzeigetitel}</h1>{einleitung}</div>'
        f'<figure{fotoklasse}>{photo}</figure></header>'
        f'<div class="gear-prose">{body}</div>'
        '</article>'
    )


def ratgeber_karten(items, foto):
    cards = []
    for item in items:
        topic = escape(item.get("thema", "geschenke"))
        photo = ' data-photo="product"' if item.get("produktfoto") else ''
        cards.append(
            f'<article class="guide-card gear-guide-card" data-topic="{topic}"{photo}><a href="{escape(item["route"])}">'
            f'<div class="guide-pic">{foto(item)}</div>'
            f'<div class="guide-text"><h2>{escape(item.get("kartentitel", item["kurztitel"]))}</h2>'
            f'<p>{escape(item["teaser"])}</p>'
            '<span class="guide-more">Artikel lesen</span></div></a></article>'
        )
    return ''.join(cards)


def ratgeber_uebersicht(site, items, foto, lokal):
    index = site / "ratgeber/index.html"
    text = index.read_text(encoding="utf-8")
    filter_end = '<button type="button" class="chip" data-topic="aktionen" aria-pressed="false">Aktionen</button>'
    gifts = '<button type="button" class="chip" data-topic="geschenke" aria-pressed="false">Geschenkideen</button>'
    if gifts not in text:
        text = text.replace(filter_end, filter_end + gifts, 1)
    zubehoer = '<button type="button" class="chip" data-topic="zubehoer" aria-pressed="false">Zubehör</button>'
    if zubehoer not in text:
        text = text.replace(filter_end, zubehoer + filter_end, 1)
    # Ältere Ratgeber bleiben im HTML. Karten aus den JSON-Dateien bei jedem Lauf aktualisieren.
    text = re.sub(re.escape(MARKER) + r'.*?' + re.escape(END_MARKER), '', text, flags=re.S)
    text = text.replace('class="guide-card featured-guide"','class="guide-card"')
    cards = lokal(ratgeber_karten(items, foto), RATGEBER)
    cards = cards.replace('class="guide-card gear-guide-card"', 'class="guide-card gear-guide-card featured-guide"', 1)
    cards = cards.replace('loading="lazy"', 'loading="eager" fetchpriority="high"', 1)
    grid = '<div class="guide-grid mag-grid">'
    text = text.replace(grid, grid + MARKER + cards + END_MARKER, 1)
    total = text.count('<article class="guide-card')
    # Auch die alten Karten in ihrer sichtbaren Reihenfolge in die ItemList aufnehmen.
    script = re.search(r'<script type="application/ld\+json" id="seiten-schema">(.*?)</script>', text, re.S)
    struktur = json.loads(script[1])
    liste = next(e for e in struktur["@graph"] if e["@type"] == "ItemList")
    eintraege = []
    for href, name in re.findall(r'<article class="guide-card[^>]*>\s*<a href="([^"]+)"[^>]*>.*?<h2[^>]*>(.*?)</h2>', text, re.S):
        url = "https://pcscout.com/ratgeber/" + href
        eintraege.append({"@type": "ListItem", "position": len(eintraege)+1, "url": url,
                          "name": unescape(re.sub("<[^>]+>", "", name)).replace("\xad", "")})
    if len(eintraege) != total:
        raise ValueError(f"Unvollständige Ratgeberübersicht: {len(eintraege)} von {total} Karten.")
    liste.update(numberOfItems=total, itemListElement=eintraege)
    daten = json.dumps(struktur, ensure_ascii=False, separators=(",",":")).replace("<", "\\u003c")
    text = text[:script.start(1)] + daten + text[script.end(1):]
    return re.sub(r'(<span class="guide-count" aria-live="polite">)\d+ Artikel',
                  rf'\g<1>{total} Artikel', text, count=1)
