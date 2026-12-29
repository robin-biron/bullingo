"""L'essentiel marche aussi dans Firefox et dans Safari (moteur WebKit, taille iPhone) : profil, leçon entière, reprise."""
from playwright.sync_api import sync_playwright
from common import *

with sync_playwright() as p:
    url, faits = serveur(fabrique(False)), 0
    for nom in ('firefox', 'webkit'):
        try: b = getattr(p, nom).launch()
        except Exception:
            if os.environ.get('CI'): verifie(False, nom + ' est absent')
            print('  passé : ' + nom + ' n’est pas installé'); continue
        err = []; k = {**p.devices['iPhone 14']} if nom == 'webkit' else {'viewport': {'width': 1200, 'height': 800}}
        k.pop('default_browser_type', None); c = b.new_context(**k); c.set_default_timeout(8000); suit(c); g = c.new_page(); g.on('pageerror', lambda e: err.append(str(e)[:200]))
        g.goto(url); g.wait_for_timeout(500); nouveau(g, 'Zoé', ['en', 'th']); verifie(moi(g)['name'] == 'Zoé', nom + ' : profil créé')
        g.click('.pl.now'); clic(g, 'start'); g.wait_for_timeout(300)
        for _ in range(3): g.click('#cont') if g.query_selector('#cont') else repond(g)
        i = lecon(g)['i']; g.reload(); g.wait_for_timeout(700); verifie(bool(g.query_selector('.les')) and lecon(g)['i'] == i, nom + ' : leçon reprise')
        finit(g); clic(g, 'chest'); verifie(moi(g)['done']['en-a1']['0'] == 1, nom + ' : leçon terminée')
        verifie(g.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), nom + ' : rien ne dépasse'); verifie(not err, f'{nom} : aucune erreur {err[:2]}'); b.close(); faits += 1
