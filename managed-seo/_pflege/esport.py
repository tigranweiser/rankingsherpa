"""Darstellung der Spielvergleiche aus dem gemeinsamen Mauskatalog."""
from html import escape as q
from mausgroesse import groessenvergleich

ROOT = '/vergleiche/gaming-maeuse/'

def rangfolge(picks):
    vorher, platz = None, 0
    for pos, pick in enumerate(picks, 1):
        if pick['anzahl'] != vorher:
            platz = pos
        yield platz, pick
        vorher = pick['anzahl']

def textblock(kennung, titel, text, verweis=None):
    inhalt = q(text)
    if verweis:
        wort, ziel = q(verweis['text']), q(verweis['pfad'])
        if inhalt.count(wort) != 1 or not ziel.startswith(('/vergleiche/', '/ratgeber/')):
            raise ValueError('Ungültiger Querverweis in der Kaufberatung')
        inhalt = inhalt.replace(wort, f'<a href="{ziel}">{wort}</a>')
    return f'<section class="mouse-section mouse-content" id="{kennung}"><h2>{q(titel)}</h2><p>{inhalt}</p></section>'

def diagramm(item, katalog):
    e, gesamt = item['esport'], item['esport']['gesamt']
    rows = []
    for platz, pick in rangfolge(item['auswahl']):
        p = katalog[pick['produkt']]
        anteil = pick['anzahl'] * 100 / gesamt
        prozent = f'{anteil:.2f}'.rstrip('0').rstrip('.').replace('.', ',')
        rows.append(f'<li><span class="es-rank">{platz}.</span><div class="es-plot-row">'
                    f'<a href="#{q(p["anker"])}">{q(p["name"])}</a><span class="es-value">{prozent} %</span>'
                    f'<span class="es-track" aria-hidden="true"><i style="width:{anteil:.3f}%"></i></span></div></li>')
    return (f'<section class="mouse-section es-stat" id="nutzung"><h2>Welche Mäuse benutzen die {q(e["spiel"])}-Pros?</h2>'
            '<p>Das sind die fünf häufigsten Mäuse in den erfassten Spielerprofilen. '
            'Über den Modellnamen kommst du direkt zur Kaufempfehlung.</p><figure class="es-plot"><figcaption>'
            'Anteil der erfassten Spieler</figcaption>'
            '<ol class="es-bars">'+''.join(rows)+'</ol></figure></section>')

def modellkarte(platz, pick, p, bild, button):
    profiles=[]
    for spieler in pick['spieler']:
        name=q(spieler['name'])
        profiles.append('<li>'+ (f'<a href="{q(spieler["url"])}">{name}</a>' if spieler.get('url') else name) +'</li>')
    s=p['esport']
    merkmale=''.join(f'<li>{q(s[k])}</li>' for k in ('gewicht','abfragerate','verbindung') if s.get(k))
    ansicht = ' data-freigestellt' if p.get('freigestellt') else ''
    fokus = f' style="--bildfokus:{q(p["bildfokus"])}"' if p.get('bildfokus') else ''
    return (f'<section class="es-model" data-mouse-model="{q(pick["produkt"])}" id="{q(p["anker"])}">'
            f'<figure class="es-picture"{ansicht}{fokus}>{bild(p)}</figure>'
            f'<div class="es-model-title"><span class="cmp-label">Platz {platz}</span>'
            f'<h3>{q(p["name"])}</h3><ul class="es-specs">{merkmale}</ul></div>'
            f'<aside class="es-pros" aria-label="Spieler mit diesem Modell"><h4>Wer spielt damit?</h4>'
            f'<ul>{"".join(profiles)}</ul></aside>'
            f'<div class="es-model-body"><p>{q(pick["kommentar"])}</p>'
            f'<dl class="es-trade"><dt>Stärken</dt><dd>{q(s["plus"])}</dd>'
            f'<dt>Gut zu wissen</dt><dd>{q(s["hinweis"])}</dd></dl>{button(p)}</div></section>')

def zusatzmodell(p, bild, button):
    return (f'<div class="es-extra"><figure class="es-small-picture">{bild(p)}</figure>'
            f'<div><h3>{q(p["name"])}</h3>{button(p)}</div></div>')

def inhalt(item, katalog, hero, bild, button):
    e=item['esport']; spiel=e['spiel']; models=[katalog[p['produkt']] for p in item['auswahl']]
    zusatz=[katalog[k] for k in e['zusaetzlich']]
    motiv = item['bild'].get('artikel')
    titelbild = f'<figure>{hero}</figure>'
    if motiv:
        titelbild = (f'<figure class="es-cover" style="--spielakzent:{q(motiv["akzent"])}">{hero}'
                     f'<figcaption><span>{q(motiv.get("spiel", spiel))}</span>'
                     f'<strong>{q(katalog[motiv["produkt"]]["name"])}</strong></figcaption></figure>')
    out=[f'<article class="wrap mouse-page es-page"><header class="mouse-hero"><div class="mouse-heading">'
         f'<span class="cmp-label">Gaming-Mäuse · E-Sport</span><h1>{q(item["h1"])}</h1><p>{q(item["einleitung"])}</p>'
         f'</div>{titelbild}</header>']
    out.append(diagramm(item,katalog))
    out.append(f'<section class="mouse-section" id="modelle"><h2 id="ausstattung">Die fünf beliebtesten Mäuse für {q(spiel)} im Vergleich</h2>')
    if any(p['angebot'].get('affiliate') for p in models+zusatz):
        out.append('<p class="mouse-disclosure">Als Amazon-Partner verdiene ich an qualifizierten Verkäufen. Partnerlinks sind als Werbelink gekennzeichnet.</p>')
    for rang,pick in rangfolge(item['auswahl']):
        out.append(modellkarte(rang,pick,katalog[pick['produkt']],bild,button))
    out.append('</section>')
    for info in e['sondermodelle']:
        p=katalog[info['produkt']]
        out.append(f'<section class="mouse-section" id="{q(p["anker"])}"><h2>{q(info["titel"])}</h2><p>{q(info["text"])} '
                   f'<a href="{q(info["quelle"])}">Zum Spielerprofil</a>.</p>{zusatzmodell(p,bild,button)}</section>')
    out.append(groessenvergleich(models+zusatz))
    out.append(textblock('kaufberatung',f'Worauf kommt es bei einer Maus für {spiel} an?',e['rat'],e.get('rat_verweis')))
    budget=ROOT+'kabellose-gaming-maeuse-bis-50-euro/'
    out.append(f'<section class="mouse-section mouse-content" id="fazit"><h2>Unsere Empfehlung für {q(spiel)}</h2>'
               f'<p>{q(e["fazit"])}</p><p id="budget">{q(e["budgettext"])} '
               f'<a href="{budget}">kabellose Gaming-Mäuse bis 50 Euro</a>.</p></section>')
    out.append(f'<section class="mouse-section" id="fragen"><h2>Häufige Fragen zu {q(spiel)}-Mäusen</h2>')
    for frage, antwort in e['fragen']:
        tipp = e.get('faq_modelle', {}).get(frage)
        produkt = katalog[tipp] if tipp else None
        anker = f' id="{q(produkt["anker"])}"' if produkt else ''
        out.append(f'<details class="mouse-expand"{anker}><summary>{q(frage)}</summary><p>{q(antwort)}</p>'
                   + (button(produkt, f'{produkt["kurz"]} bei {produkt["angebot"]["shop"]} ansehen') if produkt else '') + '</details>')
    out.append('</section><section class="mouse-sources"><h2>Quellen und Methodik</h2>'
               f'<p>Die Rangfolge basiert auf {e["gesamt"]} Spielerprofilen mit bekanntem Mausmodell aus der ProSettings-Auswertung vom {q(e["datenstand"])}. '
               'Dazu gehören auch ehemalige Profis und Creator. Da Spieler ihre Ausrüstung wechseln können, beziehen sich die Zahlen auf diesen Stand. '
               'Für unsere Kaufempfehlungen berücksichtigen wir außerdem die technischen Angaben der Hersteller. Die verlinkten Angebote können das Modell in einer anderen Farbe zeigen als das Produktfoto.</p>'
               f'<ul><li><a href="{q(e["quelle"])}">Mausstatistik für {q(spiel)}</a></li>'
               f'<li><a href="{q(e["liste"])}">Spieler und Setups für {q(spiel)}</a></li>'
               '<li><a href="https://prosettings.net/gear/lists/mice/">Maus-Datenbank von ProSettings</a></li>')
    out.extend(f'<li><a href="{q(quelle["url"])}">{q(quelle["titel"])}</a></li>' for quelle in e.get('profilquellen', []))
    out.append('</ul>')
    out.append('<details class="mouse-expand"><summary>Produkt- und Bildquellen</summary><ul>')
    for p in models+zusatz:
        source=p['quelle'];press=p.get('pressequelle');ansicht=p['draufsicht'].get('quelle')
        out.append(f'<li>{q(p["name"])} · <a href="{q(source["url"])}">Produktdaten</a>'
                   +(f' · <a href="{q(press)}">Pressebild</a>' if press else '')
                   +(f' · <a href="{q(ansicht)}">Draufsicht</a>' if ansicht else '')+'</li>')
    out.append('</ul></details></section><nav class="mouse-sources" aria-label="Weitere Gaming-Maus-Vergleiche"><h2>Weitere Gaming-Maus-Vergleiche</h2><ul>')
    out.extend(f'<li><a href="{q(s["pfad"])}">{q(s["titel"])}</a></li>' for s in item['weiter'])
    return ''.join(out)+'</ul></nav></article>'
