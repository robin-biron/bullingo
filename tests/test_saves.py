"""On ne perd jamais sa progression : anciens profils lus, leçon reprise, données chiffrées, partage entre appareils."""
from playwright.sync_api import sync_playwright
from common import *

with sync_playwright() as p:
    b, err, base = chrome(p), [], Base()
    lire = lambda g, k: json.loads(g.evaluate(f"localStorage.getItem('tablee.{k}')"))

    # sans base de données : tout reste sur l'appareil
    url = serveur(fabrique(False))
    g = page(b, err); g.goto(url); g.wait_for_timeout(500)
    g.click('[data-a=new]'); g.fill('#nm', 'Zoé'); g.click('#wn'); g.click('[data-v=en]'); g.click('#wn'); g.click('[data-v=en-a1]'); g.click('#wn'); g.wait_for_timeout(300)
    verifie(any(x['name'] == 'Zoé' for x in lire(g, 'profiles').values()), 'profil créé sans base de données')

    # un profil d'une ancienne version garde ses leçons et ses pièces
    g = page(b, err)
    depose(g, profiles=profil(done={'en-a1': {'0': 8, '1': 3}, 'en-a2': {'0': 10}}, g=321), me='p1abc')
    g.goto(url); g.wait_for_timeout(600)
    x = lire(g, 'profiles')['p1abc']
    verifie(x['g'] == 321 and x['done']['en-a1']['1'] == 3 and x['done']['en-a1']['0'] == 8, 'ancien profil intact')
    g.click('.pl.now'); g.click('[data-a=start]'); g.wait_for_timeout(300)
    avant = lire(g, 'cours')['L']; g.reload(); g.wait_for_timeout(600)
    apres = lire(g, 'cours')['L']
    verifie(bool(g.query_selector('.les')) and apres['q'] == avant['q'] and apres['i'] == avant['i'], 'leçon reprise au même endroit après fermeture')

    # un appareil pas encore à jour ne connaît pas les animaux : son retour ne doit pas effacer le choix
    import base64
    g = page(b, err); depose(g, profiles=profil(ani='mouton', col=3, g=5), me='p1abc'); g.goto(url); g.wait_for_timeout(400)
    vieux = {**profil(col=3, g=9)['p1abc'], 'rev': 99}
    clic(g, 'go', 'edit'); clic(g, 'go', 'sav'); g.fill('#imp', 'BULLINGO1:' + base64.b64encode(json.dumps({'id': 'p1abc', 'p': vieux}).encode()).decode()); clic(g, 'import'); g.wait_for_timeout(300)
    x = lire(g, 'profiles')['p1abc']; verifie(x['ani'] == 'mouton' and x['g'] == 9, 'une sauvegarde d’avant le nouveau nom est lue, et l’animal survit à un appareil pas à jour')

    # avec une base : chiffré avant de partir, lisible sur un 2e appareil de la famille seulement
    url = serveur(fabrique(True))
    def appareil(cle=CLE):
        g = page(b, err); g.context.route(BASE + '/**', base.route)
        g.goto(url + f'#{CODE}.{cle}'); g.wait_for_timeout(700); return g
    g = page(b, err); g.context.route(BASE + '/**', base.route); g.goto(url); g.wait_for_timeout(500)
    verifie(bool(g.query_selector('#fam')), 'sans lien familial, on n’entre pas')
    g = appareil(); g.click('[data-a=new]'); g.fill('#nm', 'Zoé'); g.click('#wn'); g.click('[data-v=it]'); g.click('#wn'); g.click('[data-v=it-a1]'); g.click('#wn'); g.wait_for_timeout(1200)
    verifie(base.ecritures > 0 and 'Zoé' not in json.dumps(base.profils, ensure_ascii=False) and all(set(v) == {'rev', 'e'} for v in base.profils.values()), 'profil chiffré dans la base')
    verifie('Zoé' in appareil().inner_text('body'), 'un 2e appareil de la famille voit le profil')
    copie = json.dumps(base.profils); i = appareil('x' * 43)
    verifie('Zoé' not in i.inner_text('body') and json.dumps(base.profils) == copie, 'une mauvaise clé ne lit rien et n’abîme rien')
    verifie(not err, f'aucune erreur {err[:2]}')
