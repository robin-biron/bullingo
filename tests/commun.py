"""Outils partagés par les tests : fabrication, petit serveur local, fausse base Firebase, faux téléphone Android."""
import functools, http.server, json, os, pathlib, re, subprocess, sys, tempfile, threading

R = pathlib.Path(__file__).resolve().parent.parent
BASE = 'https://essai-default-rtdb.europe-west1.firebasedatabase.app'
CODE, CLE = 'essaiessaiessaiessai1', 'k' * 43
AVEC_BASE = dict(BULLINGO_SITE='https://essai.web.app', BULLINGO_BASE=BASE, BULLINGO_CLE_API='', BULLINGO_PROJET='essai')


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


def chrome(p):
    x = os.environ.get('CHROME') or next((c for c in ('/usr/bin/google-chrome',) if os.path.exists(c)), None)
    return p.chromium.launch(executable_path=x, args=['--autoplay-policy=no-user-gesture-required'])


def page(b, erreurs, **k):
    c = b.new_context(viewport={'width': 1100, 'height': 800}, **k)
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
