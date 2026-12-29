"""Le contenu des cours est complet : 4 langues, 5 niveaux, au moins 30 thèmes, des mots et des phrases partout."""
from playwright.sync_api import sync_playwright
from common import *

with sync_playwright() as p:
    b, err = chrome(p), []
    g = page(b, err)
    g.goto(serveur(fabrique(False))); g.wait_for_timeout(400)
    r = g.evaluate('''()=>BLOCS.map(c=>({id:c.id,n:c.units.length,ko:c.units.flatMap((u,i)=>[
      ...(u.w.length<5?[i+': '+u.w.length+' mots']:[]),...(u.s.length<4?[i+': '+u.s.length+' phrases']:[]),
      ...u.w.filter(w=>!w.a?.trim()||!w.b?.trim()).map(()=>i+': mot vide'),...u.s.filter(s=>!s.a?.[0]?.trim()||!s.b?.[0]?.trim()).map(()=>i+': phrase vide')])}))''')
    levels = ('a1', 'a2', 'b1', 'b2', 'c1')
    attendu = {f'{l}-{n}' for l in ('en', 'de', 'it', 'th') for n in levels}
    verifie(attendu == {c['id'] for c in r}, f'{len(attendu)} cours présents, et seulement eux')
    clic(g, 'new'); g.fill('#nm', 'Zoé'); g.click('#wn')
    offered = set(g.evaluate("[...document.querySelectorAll('[data-a=wlang]')].map(e=>e.dataset.v)"))
    verifie(offered == {l for l in {c['id'][:2] for c in r} if all(any(c['id'] == f'{l}-{n}' and c['n'] >= 30 for c in r) for n in levels)}, f'the game offers only complete languages: {sorted(offered)}')
    for c in r:
        if c['n'] < 30 or c['ko']: verifie(False, f"{c['id']} : {c['n']} thèmes, {c['ko'][:3]}")
    verifie(True, f"{sum(c['n'] for c in r)} thèmes complets")
    verifie(not err, f'aucune erreur {err[:2]}')
