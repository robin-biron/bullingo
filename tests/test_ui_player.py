"""Tout ce qu'un joueur peut faire, sans base de données : profil, leçons, erreurs, aide, coffres, énergie, tests, réglages, sauvegarde."""
from playwright.sync_api import sync_playwright
from common import *

with sync_playwright() as p:
    b, err, url = chrome(p), [], serveur(fabrique(False))

    def ouvre(**k):
        g = page(b, err, permissions=['clipboard-read', 'clipboard-write'], largeur=k.pop('largeur', 420), hauteur=860)
        g.add_init_script(MICRO); depose(g, **k)
        g.goto(url); g.wait_for_timeout(350); return g

    print(' profil')
    g = ouvre()
    clic(g, 'nop'); clic(g, 'new')
    verifie(g.is_disabled('#wn'), 'un prénom est obligatoire')
    g.fill('#nm', '  Zoé <b>x</b> '); 
    for a in ('cheval', 'vache', 'poule', 'dindon', 'mouton', 'cochon'):
        clic(g, 'wani', a); verifie(g.get_attribute('[data-a=wani][aria-pressed=true]', 'data-v') == a and g.input_value('#nm').strip() == 'Zoé <b>x</b>', f'choisir l’animal : {a}')
    clic(g, 'wani', 'dindon'); clic(g, 'wcol', 2)
    verifie(g.locator('[data-a=wcol]').count() == 6 and '#6d4a7f' in g.inner_html('[data-v=dindon]'), 'la couleur choisie se voit sur l’animal'); g.click('#wn')
    verifie(g.is_disabled('#wn'), 'une langue est obligatoire')
    clic(g, 'wlang', 'en'); clic(g, 'wlang', 'de'); clic(g, 'wlang', 'de'); clic(g, 'wlang', 'it'); clic(g, 'wback')
    verifie(g.input_value('#nm').strip() == 'Zoé <b>x</b>', 'retour sans perdre la saisie')
    g.click('#wn'); g.click('#wn'); clic(g, 'wlev', 'en-a1'); g.click('#wn'); g.fill('#sc', '75'); g.press('#sc', 'Enter'); g.wait_for_timeout(200)
    m = moi(g)
    verifie(m['langs'] == ['en', 'it'] and m['ani'] == 'dindon' and m['col'] == 2 and m['start']['it'] == 'it-b1', 'deux langues, animal, couleur et niveau selon un score')
    va(g, 'edit'); verifie(g.locator('[data-a=nop][data-s=glou]').count() == 1, 'mon animal est sur mon profil'); verifie(not g.query_selector('h1 b') and '<b>x</b>' in g.inner_text('body'), 'un prénom bizarre est affiché sans danger')
    clic(g, 'modif'); verifie(g.get_attribute('[data-a=wani][aria-pressed=true]', 'data-v') == 'dindon', 'mon animal est gardé'); clic(g, 'wani', 'poule'); g.fill('#nm', 'Zoé'); g.press('#nm', 'Enter'); clic(g, 'wlang', 'th'); g.click('#wn')
    while g.query_selector('#wn'):
        if g.is_disabled('#wn'): g.locator('[data-a=wlev]').first.click()
        g.click('#wn'); g.wait_for_timeout(60)
    verifie(moi(g)['name'] == 'Zoé' and moi(g)['ani'] == 'poule' and 'th' in moi(g)['langs'] and len(range_(g, 'profiles')) == 1, 'prénom, animal et langues modifiés, sans doublon')

    print(' chemin')
    va(g, 'path') if g.query_selector('[data-a=go][data-v=path]') else None
    clic(g, 'track', 'it'); verifie('B1' in g.inner_text('.lv [aria-pressed=true]'), 'changer de langue')
    clic(g, 'lev', 'it-c1'); clic(g, 'here'); g.wait_for_timeout(900)
    verifie('B1' in g.inner_text('.lv [aria-pressed=true]') and g.evaluate("(()=>{const r=document.querySelector('.pl.now').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight})()"), 'revenir à ma leçon')
    g.evaluate('scrollTo(0,9e9)'); g.wait_for_timeout(500); verifie(g.is_visible('#here'), 'bouton « Ma leçon en cours » quand on s’éloigne'); g.click('#here'); g.wait_for_timeout(700)
    clic(g, 'track', 'en'); clic(g, 'sheet', 'theme,0'); verifie('tu sauras' in g.inner_text('.sheet'), 'fiche du thème'); g.locator('.sheet [data-a=close]').last.click()
    g.locator('.pl.lock').first.click(); verifie(not g.query_selector('[data-a=start]') and bool(g.query_selector('.sheet [data-a=here]')), 'une leçon fermée ne se lance pas'); g.keyboard.press('Escape')
    verifie(not g.query_selector('.sheet'), 'Échap ferme la fiche')

    print(' leçon : quitter et reprendre')
    g.click('.pl.now'); clic(g, 'start'); g.wait_for_timeout(200)
    repond(g); g.click('#cont') if g.query_selector('#cont') else None; g.wait_for_timeout(100)
    etat = lambda: (lambda L: (L['i'], L['h'], [x['k'] for x in L['q']]))(lecon(g))
    e = etat()
    def reprise(nom, sortir):
        sortir(); g.wait_for_timeout(250); verifie(bool(g.query_selector('.pl')) and not g.query_selector('.les'), nom + ' : on sort')
        clic(g, 'resume'); g.wait_for_timeout(250); verifie(etat() == e, nom + ' : on reprend à la même question')
    reprise('bouton Quitter', lambda: g.click('.quit'))
    reprise('touche Échap', lambda: g.keyboard.press('Escape'))
    reprise('bouton Retour', lambda: g.go_back())
    g.set_viewport_size({'width': 1200, 'height': 800}); reprise('clic à côté', lambda: g.mouse.click(40, 400)); g.set_viewport_size({'width': 420, 'height': 860})
    g.reload(); g.wait_for_timeout(500); verifie(bool(g.query_selector('.les')) and etat() == e, 'page rechargée : la leçon revient seule')
    g2 = g.context.new_page(); g2.add_init_script(MICRO); g.close(); g = g2; g.goto(url); g.wait_for_timeout(500); verifie(etat() == e, 'onglet fermé puis rouvert : même question')

    print(' leçon : finir')
    finit(g); verifie(bool(g.query_selector('[data-a=chest]')), 'fin de leçon : un coffre'); avant = moi(g)
    clic(g, 'chest'); g.wait_for_timeout(150); verifie('pièces' in g.inner_text('body') and avant['g'] > 0, f"coffre ouvert, {avant['g']} pièces")
    verifie(moi(g)['done']['en-a1']['0'] == 1, 'leçon enregistrée'); clic(g, 'next'); g.wait_for_timeout(200); verifie(lecon(g)['n'] == 1, 'leçon suivante')
    g.click('.quit')

    print(' erreurs, aide et réponses')
    faits = {'en-a1': {str(i): 8 for i in range(30)}, 'en-a2': {'0': 3}}
    PLEIN = dict(langues=['en'], done=faits, cran={'en': 50}, g=100, start={'en': 'en-a1'})
    def neuve(sorte=0, theme=1, **k):
        pr = {**PLEIN, **k}; g = ouvre(profiles=profil(pr.pop('langues'), **pr), me='p1abc')
        clic(g, 'lev', 'en-a1'); clic(g, 'sheet', f'les,{theme},{sorte}'); clic(g, 'start'); g.wait_for_timeout(150); return g
    attendus = {'pic', 'match', 'read', 'hear', 'gap', 'tr', 'type', 'dict', 'speak', 'say', 'listen'}
    types = set()
    for sorte in [*range(8)] * 3:
        if sorte > 7 or attendus <= types: break
        g = neuve(sorte, sorte + 1)
        for _ in range(60):
            if not g.query_selector('.les') or not lecon(g): break
            if g.query_selector('#cont'): g.click('#cont'); g.wait_for_timeout(20); continue
            k = exercice(g)['k']
            if k in types or k == 'match' or lecon(g)['h'] < 3:
                repond(g); types |= {k} & {'match'}; continue
            types.add(k); g.wait_for_timeout(20); h = lecon(g)['h']
            if g.query_selector('[data-a=play]'): clic(g, 'play'); clic(g, 'slow'); clic(g, 'acc', 'fr'); clic(g, 'acc', 'nat')
            if 'pick' in exercice(g): clic(g, 'tile', 0); clic(g, 'un', 0); verifie(exercice(g)['pick'] == [], f'{k} : enlever un mot') if not lecon(g)['st'] else None
            while g.query_selector('[data-a=hint]') and not lecon(g)['st']: clic(g, 'hint')
            verifie(bool(g.query_selector('.hint')) or bool(exercice(g).get('off')), f'{k} : aide affichée')
            repond(g, juste=False)
            if k in ('speak', 'say'): verifie(lecon(g)['h'] == h, f'{k} : première erreur gratuite'); repond(g, juste=False)
            verifie((lecon(g)['st'] or {}).get('stage') == 'wrong' and lecon(g)['h'] == h - 1, f'{k} : erreur corrigée, un cœur en moins')
            clic(g, 'retry'); repond(g, juste=False) if k not in ('pic', 'read', 'hear', 'gap') or lecon(g)['h'] < 2 else None
            if (lecon(g)['st'] or {}).get('stage') == 'wrong': clic(g, 'reveal')
            elif g.query_selector('[data-a=reveal]'): clic(g, 'reveal')
            verifie((lecon(g)['st'] or {}).get('seen') == 1, f'{k} : voir la réponse'); g.click('#cont'); g.wait_for_timeout(20)
        verifie(not g.query_selector('.les'), f'leçon {sorte + 1} : terminée ou plus de cœurs')
        g.context.close()
    verifie(attendus <= types, f'les {len(attendus)} sortes d’exercices sont testées {attendus - types or ""}')

    print(' only language gone')
    alone = profil(('sv',), done={'sv-a1': {'0': 8}}, g=77)
    def opens_on_choice(): return 'Quelle langue veux-tu apprendre' in g.inner_text('h1')
    g = ouvre(profiles=alone, me='p1abc'); verifie(opens_on_choice() and 'Suédois' not in g.inner_text('body'), 'a player whose only language left picks a new one')
    clic(g, 'wback'); verifie(g.input_value('#nm') == 'Zoé', 'their name is still there'); clic(g, 'wback'); verifie(bool(g.query_selector('[data-a=new]')), 'they can still change player')
    g.reload(); g.wait_for_timeout(300); verifie(opens_on_choice() and moi(g)['langs'] == ['sv'], 'closing without choosing changes nothing')
    clic(g, 'wlang', 'it'); g.click('#wn'); clic(g, 'wlev', 'it-a1'); g.click('#wn'); g.wait_for_timeout(250)
    x = moi(g); verifie(bool(g.query_selector('.pl.now')) and x['langs'] == ['it', 'sv'] and x['done']['sv-a1'] == {'0': 8} and x['g'] == 77, 'new language started, coins and old progress kept')
    va(g, 'edit'); clic(g, 'modif'); g.click('#wn'); clic(g, 'wlang', 'en'); g.click('#wn'); g.click('#wn'); clic(g, 'wlev', 'en-a1'); g.click('#wn'); g.wait_for_timeout(250)
    verifie(sorted(moi(g)['langs']) == ['en', 'it', 'sv'], 'changing languages later keeps the hidden one'); g.context.close()

    print(' cœurs, énergie, micro et son')
    g = neuve(0)
    while g.query_selector('.les') and lecon(g):
        if exercice(g)['k'] == 'match' and not lecon(g)['st']: repond(g)
        elif g.query_selector('[data-a=retry]'): clic(g, 'retry')
        elif g.query_selector('#cont'): g.click('#cont')
        else: repond(g, juste=False)
        g.wait_for_timeout(20)
    verifie('Plus de cœurs' in g.inner_text('h1'), 'plus de cœurs : la leçon s’arrête'); clic(g, 'again'); g.wait_for_timeout(150); verifie(lecon(g)['h'] == 5, 'recommencer avec 5 cœurs'); g.click('.quit')
    auj = g.evaluate("Object.keys(JSON.parse(localStorage.getItem('tablee.profiles')).p1abc)")
    for _ in range(12):
        clic(g, 'sheet', 'nrj'); t = g.inner_text('.sheet'); g.locator('.sheet [data-a=close]').last.click()
        if 'plus d’énergie' in t: break
        clic(g, 'resume') if g.query_selector('[data-a=resume]') else (clic(g, 'sheet', 'les,2,0'), clic(g, 'start')); g.wait_for_timeout(80)
        while g.query_selector('.les') and lecon(g):
            if exercice(g)['k'] == 'match' and not lecon(g)['st']: repond(g)
            elif g.query_selector('[data-a=retry]'): clic(g, 'retry')
            elif g.query_selector('#cont'): g.click('#cont')
            else: repond(g, juste=False)
        va(g, 'path')
    clic(g, 'sheet', 'les,3,0'); clic(g, 'start'); verifie('plus d’énergie' in g.inner_text('.sheet'), 'plus d’énergie : la leçon ne démarre pas')
    n = g.evaluate("document.querySelector('.top').innerText"); clic(g, 'charge'); g.wait_for_timeout(80); verifie('Il te reste 1 cran' in g.inner_text('.sheet') and g.evaluate("document.querySelector('.top').innerText") != n, 'recharger avec des pièces'); g.keyboard.press('Escape')
    g = neuve(2); clic(g, 'nomic'); verifie(not any(x['k'] in ('speak', 'say') for x in lecon(g)['q'][lecon(g)['i']:][:1]), 'sans micro : on écrit')
    g = neuve(2); g.evaluate('REFUS=1'); clic(g, 'mic'); g.wait_for_timeout(120); verifie(exercice(g)['k'] in ('dict', 'type') and not lecon(g)['st'], 'micro refusé : on écrit, rien n’est compté juste')
    g = neuve(2); repond(g, False); repond(g, False); h = lecon(g)['h']; i = lecon(g)['i']; clic(g, 'passe'); g.wait_for_timeout(80); verifie(lecon(g)['h'] == h + 1 and lecon(g)['i'] == i + 1, 'micro qui comprend mal : passer sans perdre de cœur')
    g = neuve(1)
    for _ in range(20):
        if g.query_selector('[data-a=nosound]'): break
        g.click('#cont') if g.query_selector('#cont') else repond(g)
    clic(g, 'nosound'); verifie(exercice(g)['k'] not in ('hear', 'listen', 'dict'), 'je ne peux pas écouter : autre exercice')

    print(' révision, tests de niveau')
    g = ouvre(profiles=profil(['en'], **{**{k: v for k, v in PLEIN.items() if k != 'langues'}, 'miss': ['en-a1:0:1']}), me='p1abc')
    va(g, 'rev'); verifie('1 phrase à revoir' in g.inner_text('body'), 'phrases ratées à revoir'); clic(g, 'review', 'en'); g.wait_for_timeout(150); finit(g); verifie(moi(g)['miss'] == [], 'une phrase revue sort de la liste')
    g = ouvre(profiles=profil(['en'], start={'en': 'en-a1'}, done={'en-a1': {'0': 8}}), me='p1abc'); verifie(g.locator('[data-a=exam]').is_disabled(), 'le test est fermé avant 30 thèmes')
    g = ouvre(profiles=profil(['en'], start={'en': 'en-a1'}, done={'en-a1': {str(i): 8 for i in range(30)}}), me='p1abc')
    clic(g, 'lev', 'en-a1'); clic(g, 'exam'); g.wait_for_timeout(150); verifie(len(lecon(g)['q']) == 20 and not g.query_selector('[data-a=hint]'), 'test : 20 exercices, sans aide')
    while g.query_selector('.les') and lecon(g):
        if g.query_selector('#cont'): g.click('#cont')
        else: repond(g, juste=exercice(g)['k'] == 'match')
        g.wait_for_timeout(15)
    verifie('Pas encore' in g.inner_text('h1') and not moi(g).get('pass'), 'test raté : le niveau reste fermé'); va(g, 'path') if g.query_selector('[data-a=go][data-v=path]') else None
    clic(g, 'lev', 'en-a1'); clic(g, 'exam'); g.wait_for_timeout(150); droit = 0
    for _ in range(90):
        if not g.query_selector('.les') or not lecon(g): break
        if g.query_selector('[data-a=right]') and not droit: clic(g, 'right'); droit = 1
        elif g.query_selector('#cont'): g.click('#cont')
        else: repond(g, juste=droit or 'v' not in exercice(g))
        g.wait_for_timeout(15)
    verifie('A2 ouvert' in g.inner_text('h1') and moi(g)['pass'].get('en-a1'), 'test réussi : le niveau A2 s’ouvre'); verifie(bool(droit), '« Ma réponse était juste aussi »')

    print(' classement, réglages, joueurs')
    deux = {**profil(['en'], g=30, log={}), 'p2abc': {**profil(['it'])['p1abc'], 'name': 'Max', 'g': 90}}
    g = ouvre(profiles=deux, me='p1abc'); va(g, 'rank')
    for k in g.locator('[data-a=rk]').evaluate_all('l=>l.map(x=>x.dataset.v)'): clic(g, 'rk', k); verifie(g.locator('.row').count() == 2, f'classement « {k} »')
    va(g, 'edit'); clic(g, 'sheet', 'snd')
    t = g.inner_text('#sheet') if g.query_selector('#sheet') else g.inner_text('body'); verifie(not any(x in t for x in ('Miserere', 'Rorate', 'Piano', 'Tetris')), 'les quatre musiques retirées ont disparu')
    for i in g.locator('[data-a=smus]').evaluate_all('l=>l.map(x=>x.dataset.v)'): clic(g, 'smus', i); g.wait_for_timeout(60)
    clic(g, 'smus', 2); clic(g, 'sfx', ''); clic(g, 'acc', 'fr'); g.reload(); g.wait_for_timeout(400); s = range_(g, 'sons'); verifie(s['mus'] == 2 and s['fx'] is False and s['acc'] == 'fr', 'sons, musique et accent gardés')
    g.evaluate("()=>{const k=Object.keys(localStorage).find(k=>k.endsWith('sons'));const o=JSON.parse(localStorage[k]);o.mus=7;localStorage[k]=JSON.stringify(o)}"); g.reload(); g.wait_for_timeout(300); va(g, 'edit'); clic(g, 'sheet', 'snd'); verifie(g.get_attribute('[data-a=smus][aria-pressed=true]', 'data-v') == '1', 'musique retirée remplacée par la première'); g.reload(); g.wait_for_timeout(300)
    va(g, 'edit'); clic(g, 'who'); clic(g, 'pick', 'p2abc'); g.wait_for_timeout(100); verifie(range_(g, 'me') == 'p2abc', 'changer de joueur')
    va(g, 'edit'); clic(g, 'del'); verifie(not range_(g, 'profiles')['p2abc'].get('del'), 'supprimer demande une confirmation'); clic(g, 'del'); g.wait_for_timeout(100)
    verifie('Max' not in g.inner_text('body') and 'Zoé' in g.inner_text('body') and range_(g, 'profiles')['p1abc']['g'] == 30, 'profil supprimé, les autres intacts')

    print(' sauvegarde')
    g = ouvre(profiles=profil(['en'], g=77, done={'en-a1': {'0': 5}}), me='p1abc'); va(g, 'edit'); va(g, 'sav'); clic(g, 'copy'); g.wait_for_timeout(100)
    t = g.evaluate('navigator.clipboard.readText()'); verifie(t.startswith('KESKIDI1:'), 'sauvegarde copiée')
    g = ouvre(); clic(g, 'go', 'sav'); g.fill('#imp', t[:60]); clic(g, 'import'); verifie('incomplet' in g.inner_text('#er') and not range_(g, 'profiles'), 'sauvegarde abîmée refusée')
    g.fill('#imp', 'Ma sauvegarde :\n' + t); clic(g, 'import'); g.wait_for_timeout(150); verifie(moi(g)['g'] == 77 and moi(g)['done']['en-a1']['0'] == 5, 'sauvegarde restaurée sur un autre appareil')
    verifie(not err, f'aucune erreur {err[:2]}')
