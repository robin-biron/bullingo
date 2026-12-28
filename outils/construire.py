#!/usr/bin/env python3
"""Fabrique Keskidi : dist/web (site), dist/android (pages de l'application) et dist/maj.json (mise à jour à distance).

Les réglages viennent des variables d'environnement, ou de config.local.json (jamais envoyé sur GitHub).
Sans aucun réglage, Keskidi fonctionne sans base de données : la progression reste sur l'appareil.

  python3 outils/construire.py            site seul
  python3 outils/construire.py --android  site + pages Android
  python3 outils/construire.py --pages    site pour GitHub Pages (règles de sécurité dans la page)
"""
import base64, gzip, hashlib, json, os, pathlib, re, shutil, subprocess, sys

R = pathlib.Path(__file__).resolve().parent.parent
SRC, DIST = R / 'src', pathlib.Path(os.environ.get('KESKIDI_DIST') or R / 'dist')
COURS = ['content', 'content2', 'a1', 'a2', 'b1', 'b2', 'c1', 'th', 'de1', 'de2']
NOMS = {
    'site': 'KESKIDI_SITE',        # https://mon-projet.web.app
    'base': 'KESKIDI_BASE',        # https://mon-projet-default-rtdb.europe-west1.firebasedatabase.app
    'cleApi': 'KESKIDI_CLE_API',   # clé web de Firebase
    'projet': 'KESKIDI_PROJET',    # identifiant du projet Firebase
    'contact': 'KESKIDI_CONTACT',  # qui donne les liens familiaux : « Camille »
    'voix': 'KESKIDI_VOIX',        # adresse du dossier voix2, si elle n'est pas sur le site
    'famille': 'KESKIDI_FAMILLE',  # code secret de la famille (Android seulement)
    'cle': 'KESKIDI_CLE',          # clé de chiffrement de la famille (Android seulement)
}
SECRETS = ('famille', 'cle')


def reglages():
    f = R / 'config.local.json'
    c = json.loads(f.read_text()) if f.exists() else {}
    c.update({k: os.environ[v].strip() for k, v in NOMS.items() if os.environ.get(v, '').strip()})
    c = {k: str(c.get(k, '')).rstrip('/') for k in NOMS}
    for k in ('site', 'base', 'voix'):
        if c[k] and not re.fullmatch(r'https://[\w.-]+(/[\w./-]*)?', c[k]):
            sys.exit(f'Réglage « {k} » incorrect : il doit commencer par https://')
    if c['famille'] and not re.fullmatch(r'[a-z0-9]{20,60}', c['famille']):
        sys.exit('Réglage « famille » incorrect : 20 à 60 lettres minuscules et chiffres')
    if c['cle'] and not re.fullmatch(r'[\w-]{43}', c['cle']):
        sys.exit('Réglage « cle » incorrect : 43 caractères attendus')
    return c


def page(c, version):
    """La page complète, styles et programme compris."""
    lire = lambda n: (SRC / n).read_text(encoding='utf8')
    public = {k: v for k, v in c.items() if k not in SECRETS and v}
    js = lire('app.js')
    for repere, valeur in (
        ('/*@ANIMAUX@*/', lire('animaux.js')),
        ('/*@JUGE@*/', lire('homophones.js') + lire('juge.js')),
        ('@CFG@', json.dumps(public, ensure_ascii=False).replace('\\', '\\\\').replace("'", "\\'").replace('<', '\\x3c')),
        ('@VN@', '.'.join(version.split('.')[:2]) if version.endswith('.0') else version),
    ):
        assert js.count(repere) == 1, f'repère {repere} introuvable ou en double'
        js = js.replace(repere, valeur)
    t = lire('index.html')
    for n in ('base.css', 'app.css'):
        t = t.replace(f'<link rel="stylesheet" href="{n}">', f'<style>{lire(n)}</style>')
    return t.replace('<script src="app.js"></script>', f'<script>\n{js}</script>')


def empreintes(t):
    return ' '.join("'sha256-" + base64.b64encode(hashlib.sha256(s.encode()).digest()).decode() + "'"
                    for s in re.findall(r'<script>(.*?)</script>', t, re.S))


def csp_web(t):
    return ("default-src 'none'; script-src 'self' https://apis.google.com " + empreintes(t) +
            "; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; media-src blob: data:; "
            "connect-src 'self' https://*.firebasedatabase.app https://*.firebaseio.com https://upload.wikimedia.org https://identitytoolkit.googleapis.com "
            "https://securetoken.googleapis.com; frame-src 'self'; base-uri 'none'; form-action 'none'")


def scripts(d):
    for n in COURS:
        shutil.copy(SRC / 'cours' / f'{n}.js', d)
    for n in ('voix.js', 'son.js', 'fonts.css'):
        shutil.copy(SRC / n, d)
    shutil.copytree(SRC / 'polices', d / 'fonts')


def site(c, t, pages):
    w = DIST / 'web'
    p = w / 'public'
    p.mkdir(parents=True)
    scripts(p)
    shutil.copy(SRC / 'icone.svg', p)
    (p / 'config.js').write_text('window.WEB=1;\n')
    tete = '<link rel="icon" href="icone.svg">'
    if c['base'] and c['cleApi'] and c['site'] and c['projet']:
        subprocess.run([str(R / 'node_modules/.bin/esbuild'), str(SRC / 'google.js'), '--bundle', '--minify', '--format=iife',
                        '--log-level=error', f'--outfile={p / "google.js"}'], check=True, cwd=R)
        t = t.replace('<script src="son.js">', '<script src="google.js" defer></script><script src="son.js">', 1)
    if c['base']:  # site privé : on ne veut pas le voir dans les moteurs de recherche
        tete += '<meta name="robots" content="noindex,nofollow">'
        (p / 'robots.txt').write_text('User-agent: *\nDisallow: /\n')
    t = t.replace('<script src="content.js">', '<script src="config.js"></script><script src="content.js">', 1)
    regle = csp_web(t)
    if pages:
        tete = f'<meta http-equiv="Content-Security-Policy" content="{regle}">' + tete
        (p / '.nojekyll').write_text('')
    t = t.replace('<meta charset="utf-8">', '<meta charset="utf-8">' + tete, 1)
    (p / 'index.html').write_text(t, encoding='utf8', newline='')
    (p / 'version.json').write_text(json.dumps({'version': (R / 'VERSION').read_text().strip(), 'commit': os.environ.get('GITHUB_SHA', 'local')[:12]}))
    e = lambda **k: [{'key': a.replace('_', '-'), 'value': b} for a, b in k.items()]
    commun = dict(X_Content_Type_Options='nosniff', Cache_Control='no-cache', **({'X_Robots_Tag': 'noindex, nofollow'} if c['base'] else {}))
    tous = e(**commun, X_Frame_Options='DENY', Referrer_Policy='no-referrer', Permissions_Policy='camera=(), geolocation=(), microphone=(self)',
             Content_Security_Policy=regle + "; frame-ancestors 'none'")
    (w / 'firebase.json').write_text(json.dumps({
        'hosting': {'public': 'public', 'headers': [
            {'source': '**/*.@(js|css|svg|woff2|txt|json)', 'headers': e(**commun)},
            {'source': '/voix2/**', 'headers': e(Access_Control_Allow_Origin='*', Cache_Control='public, max-age=31536000, immutable', X_Content_Type_Options='nosniff')},
            {'source': '/', 'headers': tous}, {'source': '/index.html', 'headers': tous}]}}, indent=1))


def android(c, t):
    a = DIST / 'android' / 'assets'
    a.mkdir(parents=True)
    scripts(a)
    famille = f"{c['base']}/familles/{c['famille']}" if c['base'] and c['famille'] and c['cle'] else ''
    (a / 'config.js').write_text(f"window.FAMILLE={json.dumps(famille)};\nwindow.CLE={json.dumps(c['cle'] if famille else '')};\n")
    hotes = ' '.join(sorted({re.match(r'https://[^/]+', u)[0] for u in (c['site'], c['voix']) if u}))
    regle = ("default-src 'none'; script-src 'unsafe-inline' file:; style-src 'unsafe-inline' file:; font-src file: data:; img-src data:; "
             "media-src blob: data:; connect-src https://*.firebasedatabase.app https://*.firebaseio.com https://upload.wikimedia.org "
             f"https://identitytoolkit.googleapis.com {hotes}; base-uri 'none'; form-action 'none'; object-src 'none'; frame-src 'none'")
    t = t.replace('<script src="content.js">', '<script src="config.js"></script><script src="content.js">', 1)
    t = t.replace('<meta charset="utf-8">', f'<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="{regle}">', 1)
    (a / 'index.html').write_text(t, encoding='utf8', newline='')


def main():
    c, version = reglages(), (R / 'VERSION').read_text().strip()
    assert re.fullmatch(r'\d+\.\d+\.\d+', version), 'VERSION doit ressembler à 5.2.0'
    shutil.rmtree(DIST, ignore_errors=True)
    DIST.mkdir(parents=True)
    t = page(c, version)
    site(c, t, '--pages' in sys.argv)
    if '--android' in sys.argv:
        android(c, t)
    for f in (DIST / 'web').rglob('*'):  # le site est public : il ne doit jamais contenir la clé de la famille
        if f.is_file():
            b = f.read_bytes()
            for k in SECRETS:
                assert not c[k] or c[k].encode() not in b, f'{f.name} contient le secret « {k} »'
    print('Keskidi', version, '— base de données :', 'oui' if c['base'] else 'non (progression sur l’appareil)')


if __name__ == '__main__':
    main()
