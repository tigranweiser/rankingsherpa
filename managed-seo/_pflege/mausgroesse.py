"""Draufsichten und Maßangaben für die statischen Mausvergleiche."""
from html import escape
import re


def zahl(mm):
    return format(mm, 'g').replace('.', ',')


def masswert(produkt, merkmal):
    masse = produkt.get('masse_mm', {})
    if masse and merkmal == 'Länge × Breite':
        return f'{zahl(masse["laenge"])} × {zahl(masse["breite"])} mm'
    if masse and merkmal == 'Höhe':
        return zahl(masse['hoehe']) + ' mm'
    return produkt['merkmale'].get(merkmal, 'Keine Herstellerangabe')


def groessenvergleich(modelle):
    figuren = []
    legende = []
    gross = len(modelle) > 3
    for idx, p in enumerate(modelle):
        key = escape(p['anker'])
        name = escape(p['kurz'])
        m = p['masse_mm']
        bild = p['draufsicht']
        kontur = bild['kontur']
        punkte = re.findall(r'([0-9.]+) ([0-9.]+)', kontur)
        ausschnitt = ','.join(f'{x}% {y}%' for x, y in punkte)
        farbe = escape(bild['farbe'])
        laenge, breite, hoehe = (m[k] for k in ('laenge', 'breite', 'hoehe'))
        sichtbar = not gross or idx < 2
        hidden = '' if sichtbar else ' hidden'
        figuren.append(
            f'<button type="button" disabled{hidden} class="ms-layer" data-layer="{key}" data-tone="{farbe}" '
            f'data-length="{laenge}" data-width="{breite}" style="--length:{laenge};--width:{breite}" '
            f'aria-label="{name} verschieben" aria-describedby="form-tasten">'
            f'<img src="{escape(bild["bild"])}" alt="" draggable="false" loading="lazy" decoding="async" '
            f'style="clip-path:polygon({ausschnitt})">'
            f'<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">'
            f'<path d="{escape(kontur)}" vector-effect="non-scaling-stroke"/></svg></button>')
        masse = ' × '.join(zahl(v) for v in (laenge, breite, hoehe))
        legende.append(
            f'<li class="ms-key" data-tone="{farbe}"><span class="ms-swatch" aria-hidden="true"></span>'
            f'<span><strong>{name}</strong><span class="ms-dim">{masse} mm</span></span>'
            f'<button type="button" hidden data-model="{key}" aria-label="{name} anzeigen" aria-pressed="{str(sichtbar).lower()}"></button></li>')
    auswahl = ('Wähle bis zu drei Modelle. ' if gross else '')
    return (
        '<section id="groessenvergleich" class="mouse-size" data-mouse-size aria-labelledby="form-titel">'
        '<h2 id="form-titel">Mäuse im Größenvergleich</h2>'
        f'<p class="ms-intro" data-interactive hidden>{auswahl}Du kannst die Fotos frei verschieben. '
        'Mit „Übereinander“ richtest du die Hinterkanten aneinander aus. „Konturen“ zeigt dir die Umrisse.</p>'
        '<div class="ms-panel"><div class="ms-controls" data-interactive hidden>'
        '<div class="ms-presets" role="group" aria-label="Anordnung">'
        '<button type="button" data-preset="separate" aria-pressed="true">'
        '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="2" y="4" width="6" height="12" rx="1.7"/><rect x="12" y="4" width="6" height="12" rx="1.7"/></svg>Nebeneinander</button>'
        '<button type="button" data-preset="overlay" aria-pressed="false">'
        '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="3" width="10" height="11" rx="2"/><rect x="7" y="7" width="10" height="10" rx="2"/></svg>Übereinander</button></div>'
        '<button class="ms-contour" type="button" aria-pressed="false" data-contour><span aria-hidden="true"></span>Konturen</button>'
        '</div><p class="ms-sr" id="form-tasten">Mit den Pfeiltasten verschieben. Mit der Umschalttaste in größeren Schritten. '
        'Mit der Eingabetaste nach vorn holen.</p><div class="ms-field" data-field>'
        + ''.join(figuren) + '<span class="ms-scale" aria-hidden="true">'
        '<span>0</span><span>50</span><span>100 mm</span></span></div>'
        '<div class="ms-legend"><p>Modell <span>· Länge × Breite × Höhe</span></p><ul>' + ''.join(legende) +
        '</ul></div></div></section>')
