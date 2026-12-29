"""Plusieurs appareils et les comptes : synchronisation en direct, reprise sur un autre appareil, hors ligne, mots de passe, Google."""
import time
from playwright.sync_api import sync_playwright
from common import *
from services import *

with sync_playwright() as p:
    s, err = Services(), []
    b, url = chrome(p, s.options_chrome()), serveur(fabrique(True)); lien = url + f'#{CODE}.{CLE}'
    print(' services :', 'émulateurs Firebase, vraies règles' if s.reel else 'imitation locale')

    def appareil(adresse=lien, **k):
        g = page(b, err, largeur=420, hauteur=860, permissions=['clipboard-read', 'clipboard-write'], ignore_https_errors=True, **k)
        g.add_init_script(MICRO)
        g.route('**/google.js', lambda r: r.fulfill(content_type='text/javascript', body="window.GOOGLE=async()=>{if(window.GKO)throw{code:window.GKO};return window.GQUI}"))
        g.goto(adresse); g.wait_for_timeout(700); return g

    def attend(f, quoi, t=8):
        fin = time.time() + t
        while time.time() < fin:
            if f(): return verifie(True, quoi)
            g0.wait_for_timeout(80)
        verifie(False, quoi)
    txt = lambda g, q='body': g.inner_text(q)

    print(' rejoindre la famille')
    g0 = appareil(url)
    for faux, dit in (('bonjour', 'pas reconnu'), (f'{BASE}/familles/{CODE}', 'Il manque la fin'), ('https://exemple.com/familles/' + CODE, 'pas reconnu')):
        g0.fill('#fam', faux); clic(g0, 'join'); verifie(dit in txt(g0, '#er'), f'lien refusé : {faux[:24]}…')
    g0.fill('#fam', f'{url}#{CODE}.{CLE}'); clic(g0, 'join'); g0.wait_for_timeout(400); verifie(bool(g0.query_selector('[data-a=new]')), 'bon lien : on entre')

    print(' synchronisation en direct')
    a = appareil(); z = appareil(); nouveau(a, 'Zoé', ['en', 'it'])
    verifie(bool(a.query_selector('#ml')), 'on propose de protéger le profil'); clic(a, 'go', 'path')
    attend(lambda: 'Zoé' in txt(z), 'un profil créé sur A apparaît sur B sans recharger')
    brut = json.dumps(s.contenu(CODE), ensure_ascii=False); verifie('Zoé' not in brut and '"e"' in brut, 'la base ne contient que du texte chiffré')
    a.click('.pl.now'); clic(a, 'start'); a.wait_for_timeout(200)
    for _ in range(5): a.click('#cont') if a.query_selector('#cont') else repond(a)
    a.wait_for_timeout(1300); ea = lecon(a)
    clic(z, 'pick'); z.wait_for_timeout(600); ez = lecon(z)
    verifie(bool(z.query_selector('.les')) and (ez['i'], ez['h']) == (ea['i'], ea['h']) and [x['k'] for x in ez['q']] == [x['k'] for x in ea['q']], f"B reprend la leçon de A à la question {ea['i'] + 1}")
    for _ in range(4): z.click('#cont') if z.query_selector('#cont') else repond(z)
    attend(lambda: lecon(a) and lecon(a)['i'] == lecon(z)['i'], 'A suit B en direct')
    finit(z); attend(lambda: not a.query_selector('.les') and moi(a)['done'].get('en-a1', {}).get('0') == 1, 'leçon finie sur B : terminée aussi sur A')
    clic(z, 'chest'); va(z, 'path'); attend(lambda: moi(a)['g'] == moi(z)['g'] and moi(a)['g'] > 0, 'mêmes pièces sur les deux')

    print(' hors ligne')
    s.en_ligne = False; a.wait_for_timeout(600)
    va(a, 'path') if a.query_selector('[data-a=go][data-v=path]') else None
    a.click('.pl.now'); clic(a, 'start'); a.wait_for_timeout(200); finit(a); gain = moi(a)['g']; verifie(moi(a)['done']['en-a1']['0'] == 2, 'leçon faite sans Internet')
    clic(z, 'track', 'it'); z.click('.pl.now'); clic(z, 'start'); z.wait_for_timeout(200); finit(z); verifie(moi(z)['done']['it-a1']['0'] == 1, 'autre leçon faite sans Internet sur B')
    s.en_ligne = True
    for g in (a, z): g.reload(); g.wait_for_timeout(900)
    for g in (a, z, a): g.evaluate("dispatchEvent(new Event('online'));document.dispatchEvent(new Event('visibilitychange'))"); g.wait_for_timeout(500)
    ok = lambda g: moi(g)['done'].get('en-a1', {}).get('0') == 2 and moi(g)['done'].get('it-a1', {}).get('0') == 1
    if not (ok(a) and ok(z)):
        for g in (a, z, a): g.reload(); g.wait_for_timeout(900)
    attend(lambda: ok(a) and ok(z), 'Internet revient : les deux leçons sont gardées sur les deux appareils')

    print(' protéger son profil')
    for g in (a, z):
        if g.query_selector('.les'): g.click('.quit')
        clic(g, 'chest') if g.query_selector('[data-a=chest]') else None
        va(g, 'path') if g.query_selector('[data-a=go][data-v=path]') else None
    va(a, 'edit'); clic(a, 'protege')
    a.fill('#ml', 'pasunmail'); a.fill('#pw', 'secret123'); clic(a, 'proteger'); a.wait_for_timeout(100); verifie(len(txt(a, '#er')) > 8 and not moi(a).get('compte'), 'adresse incorrecte refusée')
    a.fill('#ml', 'zoe@essai.fr'); a.fill('#pw', '123'); clic(a, 'proteger'); a.wait_for_timeout(100); verifie(not moi(a).get('compte'), 'mot de passe trop court refusé')
    clic(a, 'voir'); verifie(a.get_attribute('#pw', 'type') == 'text', 'afficher le mot de passe'); clic(a, 'voir')
    s.en_ligne = False; a.fill('#pw', 'secret123'); clic(a, 'proteger'); a.wait_for_timeout(700); verifie(not moi(a).get('compte') and len(txt(a, '#er')) > 8, 'sans Internet : rien n’est cassé'); s.en_ligne = True
    a.fill('#ml', 'zoe@essai.fr'); a.fill('#pw', 'secret123'); a.press('#pw', 'Enter'); a.wait_for_timeout(700); verifie(moi(a).get('compte', {}).get('mail') == 'zoe@essai.fr', 'profil protégé')
    verifie('secret123' not in a.evaluate('JSON.stringify(localStorage)'), 'le mot de passe n’est jamais gardé')
    c = appareil(); c.wait_for_timeout(500); clic(c, 'pick'); verifie(bool(c.query_selector('#pw')) and not range_(c, 'me'), 'sur un autre appareil, le mot de passe est demandé')
    clic(c, 'ouvrir'); verifie('Écris' in txt(c, '#er'), 'mot de passe vide'); c.fill('#pw', 'mauvais1'); clic(c, 'ouvrir'); c.wait_for_timeout(500); verifie(not range_(c, 'me') and len(txt(c, '#er')) > 8, 'mauvais mot de passe refusé')
    clic(c, 'oubli'); c.wait_for_timeout(500); verifie(s.courriels == [('zoe@essai.fr', 'fr')] and 'Email envoyé' in txt(c, '#er') and 'zoe@essai.fr' not in txt(c, '#er'), 'mot de passe oublié : e-mail en français, adresse masquée')
    c.keyboard.press('Escape'); clic(c, 'who') if c.query_selector('[data-a=who]') else None; clic(c, 'pick'); c.fill('#pw', 'secret123'); clic(c, 'ouvrir'); c.wait_for_timeout(700)
    verifie(range_(c, 'me') is not None and moi(c)['name'] == 'Zoé' and ok(c), 'bon mot de passe : on retrouve toute sa progression')
    if c.query_selector('.les'): c.click('.quit')
    va(c, 'edit'); clic(c, 'who'); nouveau(c, 'Max'); c.fill('#ml', 'zoe@essai.fr'); c.fill('#pw', 'secret123'); clic(c, 'proteger'); c.wait_for_timeout(700); verifie(not moi(c).get('compte') and 'autre joueur' in txt(c, '#er'), 'une adresse ne protège qu’un joueur')

    print(' Google')
    c.evaluate("GKO='auth/popup-closed-by-user'"); clic(c, 'google'); c.wait_for_timeout(150); verifie('annulée' in txt(c, '#er'), 'connexion Google annulée')
    c.evaluate("GKO=null;GQUI={localId:'googlemax12345',email:'max@essai.fr',jeton:'x'}"); clic(c, 'google'); c.wait_for_timeout(500); verifie(moi(c).get('compte', {}).get('mail') == 'max@essai.fr', 'profil protégé par Google')
    if c.query_selector('[data-a=go][data-v=path]'): va(c, 'path')
    attend(lambda: 'Max' in txt(z) or 'Max' in json.dumps(range_(z, 'profiles')), 'Max arrive sur les autres appareils')
    d = appareil(); d.wait_for_timeout(500); d.locator('[data-a=pick]', has_text='Max').click(); d.evaluate("GQUI={localId:'googleautre123',email:'intrus@essai.fr',jeton:'x'}"); clic(d, 'google'); d.wait_for_timeout(300); verifie(not range_(d, 'me'), 'un autre compte Google n’ouvre pas le profil')
    d.evaluate("GQUI={localId:'googlemax12345',email:'max@essai.fr',jeton:'x'}"); clic(d, 'google'); d.wait_for_timeout(400); verifie(range_(d, 'me') is not None and moi(d)['name'] == 'Max', 'le bon compte Google l’ouvre')
    r = appareil(url + '?app=a' + '0' * 24); r.evaluate("GQUI={localId:'g',email:'g@essai.fr',jeton:'jeton1'}"); r.evaluate("()=>{document.querySelector('[data-a=appG]').click()}"); r.wait_for_timeout(200); verifie('intent://google' in (r.get_attribute('#ret', 'href') or ''), 'page de retour vers l’application Android')

    print(' famille')
    va(d, 'rank'); d.wait_for_timeout(300); verifie(d.locator('.row').count() == 2, 'classement de toute la famille')
    va(d, 'edit'); va(d, 'sav'); clic(d, 'invite'); d.wait_for_timeout(200); verifie(f'#{CODE}.{CLE}' in d.evaluate('navigator.clipboard.readText()'), 'inviter : le lien complet est copié')
    n = len(s.contenu(CODE)); clic(d, 'leave'); d.wait_for_timeout(300); verifie(bool(d.query_selector('#fam')) and len(s.contenu(CODE)) == n, 'quitter la famille n’efface rien')
    c2 = appareil(); c2.wait_for_timeout(500); nouveau(c2, 'Léo'); clic(c2, 'go', 'path'); c2.wait_for_timeout(1200)
    y = appareil(); y.wait_for_timeout(500); y.locator('[data-a=pick]', has_text='Léo').click(); va(y, 'edit'); clic(y, 'modif')
    va(c2, 'edit'); clic(c2, 'del'); clic(c2, 'del'); y.wait_for_timeout(1500); clic(y, 'wback'); y.wait_for_timeout(200)
    verifie(bool(y.query_selector('[data-a=new]')) and 'Léo' not in txt(y), 'profile deleted elsewhere while editing it: back goes to the player list')
    va(c, 'edit'); clic(c, 'del'); clic(c, 'del'); attend(lambda: 'Max' not in txt(z) and not any(q.get('name') == 'Max' for q in range_(z, 'profiles').values()), 'un profil supprimé disparaît partout')
    verifie(any(q.get('name') == 'Zoé' for q in range_(z, 'profiles').values()), 'les autres profils restent')

    print(' données abîmées dans la base')
    if not s.reel:
        s.profils['pintrus1'] = {'rev': 9e12, 'e': 'v1.AAAA'}; s.profils['pintrus2'] = {'rev': 1, 'e': 'v1.' + 'A' * 400}
        e = appareil(); e.wait_for_timeout(400); verifie('Zoé' in txt(e), 'un profil illisible n’empêche pas les autres de s’ouvrir')
    ignorer = [x for x in err if 'net::' not in x and 'Failed to load' not in x]
    verifie(not ignorer, f'aucune erreur {ignorer[:2]}')
