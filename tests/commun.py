"""Outils partagés par les tests : fabrication, petit serveur local, fausse base Firebase, faux téléphone Android."""
import functools, http.server, json, os, pathlib, re, subprocess, sys, tempfile, threading

R = pathlib.Path(__file__).resolve().parent.parent
BASE = 'https://essai-default-rtdb.europe-west1.firebasedatabase.app'
CODE, CLE = 'essaiessaiessaiessai1', 'k' * 43
AVEC_BASE = dict(BULLINGO_SITE='https://essai.web.app', BULLINGO_BASE=BASE, BULLINGO_CLE_API='essai', BULLINGO_PROJET='essai')


@functools.lru_cache(None)
def fabrique(avec_base):
    d = tempfile.mkdtemp(prefix='bullingo-')
    env = {k: v for k, v in os.environ.items() if not k.startswith('BULLINGO_')}
    env.update(BULLINGO_DIST=d + '/dist', **(AVEC_BASE if avec_base else {}))
    subprocess.run([sys.executable, str(R / 'outils/construire.py'), '--android'], env=env, check=True, capture_output=True)
    return pathlib.Path(d) / 'dist'


def serveur(dist):
    """Sert le site avec les mêmes en-têtes de sécurité qu'en ligne."""
    regles = json.loads((dist / 'web/firebase.json').read_text())['hosting']['headers']
    accueil = {h['key']: h['value'] for r in regles if r['source'] == '/' for h in r['headers']}

    class H(http.server.SimpleHTTPRequestHandler):
        def __init__(s, *a): super().__init__(*a, directory=str(dist / 'web/public'))
        def log_message(s, *a): pass
        def end_headers(s):
            if s.path.split('?')[0] in ('/', '/index.html'):
                for k, v in accueil.items(): s.send_header(k, v)
            super().end_headers()
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return f'http://127.0.0.1:{s.server_port}/'


class Base:
    """Fausse base Firebase, en mémoire."""
    def __init__(s): s.profils, s.ecritures = {}, 0
    def route(s, r):
        H = {'access-control-allow-origin': '*', 'access-control-allow-methods': '*'}
        m = re.search(r'/profils(?:/([\w-]+))?\.json', r.request.url)
        if r.request.method == 'OPTIONS' or not m: return r.fulfill(status=200, headers=H, body='null')
        if r.request.method == 'PUT':
            s.profils[m[1]] = json.loads(r.request.post_data); s.ecritures += 1
            return r.fulfill(body='{}', headers=H)
        if 'event-stream' in r.request.headers.get('accept', ''): return r.abort()
        r.fulfill(body=json.dumps(s.profils or None), headers=H)


def chrome(p, options=()):
    x = os.environ.get('CHROME') or next((c for c in ('/usr/bin/google-chrome',) if os.path.exists(c)), None)
    return p.chromium.launch(executable_path=x, args=['--autoplay-policy=no-user-gesture-required', *options])


VUS = pathlib.Path(os.environ.get('BULLINGO_VUS') or tempfile.gettempdir() + '/bullingo-boutons.txt')
NOTE_CLICS = """addEventListener('click',e=>{const a=e.target.closest?.('[data-a]');if(a&&!a.disabled)window.__vu?.(a.dataset.a)},true)"""


def suit(c):
    """Note chaque bouton touché : test_zz_boutons.py vérifie ensuite qu'aucun n'a été oublié."""
    def vu(a):
        with VUS.open('a') as f: f.write(a + '\n')
    c.expose_function('__vu', vu); c.add_init_script(NOTE_CLICS)


def page(b, erreurs, largeur=1100, hauteur=800, **k):
    c = b.new_context(viewport={'width': largeur, 'height': hauteur}, **k)
    suit(c)
    c.set_default_timeout(6000)
    g = c.new_page()
    g.on('pageerror', lambda e: erreurs.append(str(e)[:300]))
    g.on('console', lambda m: erreurs.append(m.text[:200]) if 'Content Security' in m.text else 0)
    return g


def profil(langues=('en',), **k):
    return {'p1abc': {'v': 3, 'name': 'Zoé', 'langs': list(langues), 'start': {l: l + '-a1' for l in langues}, 'done': {}, 'pass': {},
                      'cran': {}, 'g': 0, 's': 0, 'log': {}, 'miss': [], 'rev': 1, **k}}


def depose(g, prefixe='tablee.', **valeurs):
    """Range des données dans l'appareil avant la première ouverture."""
    g.add_init_script("if(!localStorage.getItem('essai')){localStorage.setItem('essai','1');" + ''.join(
        f"localStorage.setItem('{prefixe}{k}',{json.dumps(json.dumps(v))});" for k, v in valeurs.items()) + '}')


def verifie(ok, message):
    print(('  ok   ' if ok else '  RATÉ ') + message)
    if not ok: sys.exit(1)


# ---- jouer une leçon en touchant vraiment les boutons ----
MICRO = """window.SpeechRecognition=undefined;window.webkitSpeechRecognition=class{start(){setTimeout(()=>{this.onstart?.();
  if(window.REFUS)return this.onerror?.({error:'not-allowed'});this.onresult?.({results:[[{transcript:window.DIT||'',confidence:.9}]]});this.onend?.()},15)}}"""
lecon = lambda g: (json.loads(g.evaluate("localStorage.getItem('tablee.cours')||'null'")) or {}).get('L')
range_ = lambda g, k: json.loads(g.evaluate(f"localStorage.getItem('tablee.{k}')||'null'"))
moi = lambda g: range_(g, 'profiles')[range_(g, 'me')]
clic = lambda g, a, v=None: g.click(f'[data-a="{a}"]' + (f'[data-v="{v}"]' if v is not None else ''))
exercice = lambda g: (lambda L: L['q'][L['i']])(lecon(g))
phrase = lambda g, x: g.evaluate('([c,u,i])=>{const s=BLOCS.find(b=>b.id===c).units[u].s[i];return {a:s.a[0],b:s.b[0],l:BLOCS.find(b=>b.id===c).lang}}', x['ref'])
MOTS = """(t)=>t.split(/[\\s\\u200b]+/).map(m=>m.replace(/^[«"(]+|[.,!?;:»")]+$/g,'')).filter(Boolean)"""


def repond(g, juste=True):
    """Répond à l'exercice affiché. Renvoie son type."""
    x = exercice(g); k = x['k']
    if k == 'match':
        if not juste:
            clic(g, 'pairp', 'a|' + x['l'][0]['a']); clic(g, 'pairp', 'b|' + x['l'][1]['a']); return k
        for w in x['l']:
            for s in 'ab':
                g.locator('.o:not([disabled])').and_(g.locator(f"[data-v={json.dumps(s + '|' + w['a'], ensure_ascii=False)}]")).click()
    elif x.get('opts'):
        v = [(o.get('b') if isinstance(o, dict) else o) == x['ans'] for o in x['opts']]
        clic(g, 'opt', next(i for i, ok in enumerate(v) if ok == bool(juste) and i not in (x.get('off') or [])))
    elif 'pick' in x:
        s = phrase(g, x); mots = g.evaluate(MOTS, s['b'] if x.get('dir') == 'f' else s['a'])
        n = lambda t: t if re.search('[\u0e00-\u0e7f]', t) else t.lower()
        if not juste: mots = [x['tiles'][0]] if n(x['tiles'][0]) != n(mots[0]) or len(mots) > 1 else [x['tiles'][1]]
        pris = []
        for m in mots:
            i = next(j for j, t in enumerate(x['tiles']) if j not in pris and n(t.strip('.,!?')) == n(m)); pris.append(i); clic(g, 'tile', i)
        g.wait_for_timeout(60)
        if not lecon(g)['st'] and g.query_selector('#chk:not([disabled])'): g.click('#chk')
    elif 'v' in x:
        g.fill('#ty', phrase(g, x)['a'] if juste else 'zz'); g.wait_for_timeout(30)
        if not lecon(g)['st'] and g.query_selector('#chk:not([disabled])'): g.click('#chk')
    else:
        g.evaluate('t=>{DIT=t}', phrase(g, x)['a'] if juste else 'xyz'); clic(g, 'mic'); g.wait_for_timeout(80)
    g.wait_for_timeout(40)
    return k


def finit(g, limite=120):
    """Termine la leçon en répondant juste. Renvoie les types d'exercices vus."""
    vus = set()
    for _ in range(limite):
        if not g.query_selector('.les') or not lecon(g): return vus
        if g.query_selector('#cont'): g.click('#cont')
        else: vus.add(repond(g))
        g.wait_for_timeout(30)
    verifie(False, f'leçon sans fin : {exercice(g)}')


def va(g, ou): clic(g, 'go', ou); g.wait_for_timeout(120)


def nouveau(g, nom, langues=('en',), niveau='a1'):
    """Crée un profil comme une vraie personne."""
    clic(g, 'new'); g.fill('#nm', nom); g.click('#wn')
    for l in langues: clic(g, 'wlang', l)
    g.click('#wn')
    for l in langues: clic(g, 'wlev', f'{l}-{niveau}'); g.click('#wn')
    g.wait_for_timeout(250)
