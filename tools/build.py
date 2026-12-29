#!/usr/bin/env python3
"""Builds Keskidi: dist/web (site) and, with --android, dist/android (pages packed in the app).

Settings come from environment variables or from config.local.json, which never leaves your computer.
With no settings at all, Keskidi works without a database: progress stays on the device.

  python3 tools/build.py            site only
  python3 tools/build.py --android  site + Android pages
  python3 tools/build.py --pages    site for GitHub Pages (security policy inside the page)
"""
import base64, hashlib, json, os, pathlib, re, shutil, subprocess, sys

R = pathlib.Path(__file__).resolve().parent.parent
SRC, DIST = R / 'src', pathlib.Path(os.environ.get('KESKIDI_DIST') or R / 'dist')
COURSES = ['base1', 'base2', 'a1', 'a2', 'b1', 'b2', 'c1', 'thai', 'german1', 'german2']
SETTINGS = {
    'site': 'KESKIDI_SITE',               # https://my-project.web.app
    'database': 'KESKIDI_DATABASE',       # https://my-project-default-rtdb.europe-west1.firebasedatabase.app
    'apiKey': 'KESKIDI_API_KEY',          # Firebase web key
    'project': 'KESKIDI_PROJECT',         # Firebase project id
    'contact': 'KESKIDI_CONTACT',         # who hands out family links, e.g. "Camille"
    'voices': 'KESKIDI_VOICES_URL',       # address of the voix2 folder, when it is not on the site
    'familyCode': 'KESKIDI_FAMILY_CODE',  # Android only
    'familyKey': 'KESKIDI_FAMILY_KEY',    # Android only
}
SECRETS = ('familyCode', 'familyKey')
# Former names, refused so that an old setup fails loudly instead of building without its database or its key
FORMER_NAMES = {'KESKIDI_BASE', 'KESKIDI_CLE_API', 'KESKIDI_PROJET', 'KESKIDI_VOIX', 'KESKIDI_FAMILLE', 'KESKIDI_CLE', 'CLE_ANDROID', 'CLE_ANDROID_MDP'}
# Names the game reads in the page
PAGE_NAMES = {'site': 'site', 'database': 'base', 'apiKey': 'cleApi', 'project': 'projet', 'contact': 'contact', 'voices': 'voix'}


def local_settings():
    f = R / 'config.local.json'
    c = json.loads(f.read_text()) if f.exists() else {}
    if unknown := set(c) - set(SETTINGS):
        sys.exit(f'Unknown settings in config.local.json: {", ".join(sorted(unknown))}. See config.example.json for the current names.')
    return c


def settings():
    c = local_settings()
    if former := FORMER_NAMES & set(os.environ):
        sys.exit(f'Former setting names: {", ".join(sorted(former))}. See docs/releasing.md for the current ones.')
    c.update({k: os.environ[v].strip() for k, v in SETTINGS.items() if os.environ.get(v, '').strip()})
    c = {k: str(c.get(k, '')).rstrip('/') for k in SETTINGS}
    for k in ('site', 'database', 'voices'):
        if c[k] and not re.fullmatch(r'https://[\w.-]+(/[\w./-]*)?', c[k]):
            sys.exit(f'Wrong "{k}" setting: it must start with https://')
    if c['familyCode'] and not re.fullmatch(r'[a-z0-9]{20,60}', c['familyCode']):
        sys.exit('Wrong "familyCode" setting: 20 to 60 lowercase letters and digits')
    if c['familyKey'] and not re.fullmatch(r'[\w-]{43}', c['familyKey']):
        sys.exit('Wrong "familyKey" setting: 43 characters expected')
    return c


def page(c, version):
    """The whole page, with styles and program inlined."""
    read = lambda n: (SRC / n).read_text(encoding='utf8')
    public = {name: c[k] for k, name in PAGE_NAMES.items() if c[k]}
    js = read('app.js')
    for marker, value in (
        ('/*@ANIMALS@*/', read('animals.js')),
        ('/*@SPEECH_JUDGE@*/', read('homophones.js') + read('speech_judge.js')),
        ('@CFG@', json.dumps(public, ensure_ascii=False).replace('\\', '\\\\').replace("'", "\\'").replace('<', '\\x3c')),
        ('@VN@', '.'.join(version.split('.')[:2]) if version.endswith('.0') else version),
    ):
        assert js.count(marker) == 1, f'marker {marker} missing or duplicated'
        js = js.replace(marker, value)
    t = read('index.html')
    for n in ('base.css', 'app.css'):
        t = t.replace(f'<link rel="stylesheet" href="{n}">', f'<style>{read(n)}</style>')
    return t.replace('<script src="app.js"></script>', f'<script>\n{js}</script>')


def script_hashes(t):
    return ' '.join("'sha256-" + base64.b64encode(hashlib.sha256(s.encode()).digest()).decode() + "'"
                    for s in re.findall(r'<script>(.*?)</script>', t, re.S))


def web_policy(t):
    return ("default-src 'none'; script-src 'self' https://apis.google.com " + script_hashes(t) +
            "; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; media-src blob: data:; "
            "connect-src 'self' https://*.firebasedatabase.app https://*.firebaseio.com https://identitytoolkit.googleapis.com "
            "https://securetoken.googleapis.com; frame-src 'self'; base-uri 'none'; form-action 'none'")


def copy_assets(d):
    for n in COURSES:
        shutil.copy(SRC / 'courses' / f'{n}.js', d)
    for n in ('voices.js', 'sound.js', 'fonts.css'):
        shutil.copy(SRC / n, d)
    shutil.copytree(SRC / 'fonts', d / 'fonts')


def with_config(t):
    return t.replace('<script src="base1.js">', '<script src="config.js"></script><script src="base1.js">', 1)


def build_site(c, t, for_pages):
    w = DIST / 'web'
    p = w / 'public'
    p.mkdir(parents=True)
    copy_assets(p)
    shutil.copy(SRC / 'icon.svg', p)
    (p / 'config.js').write_text('window.WEB=1;\n')
    head = '<link rel="icon" href="icon.svg">'
    if c['database'] and c['apiKey'] and c['site'] and c['project']:
        subprocess.run([str(R / 'node_modules/.bin/esbuild'), str(SRC / 'google.js'), '--bundle', '--minify', '--format=iife',
                        '--log-level=error', f'--outfile={p / "google.js"}'], check=True, cwd=R)
        t = t.replace('<script src="sound.js">', '<script src="google.js" defer></script><script src="sound.js">', 1)
    if c['database']:  # a family site is private: keep it out of search engines
        head += '<meta name="robots" content="noindex,nofollow">'
        (p / 'robots.txt').write_text('User-agent: *\nDisallow: /\n')
    t = with_config(t)
    policy = web_policy(t)
    if for_pages:
        head = f'<meta http-equiv="Content-Security-Policy" content="{policy}">' + head
        (p / '.nojekyll').write_text('')
    t = t.replace('<meta charset="utf-8">', '<meta charset="utf-8">' + head, 1)
    (p / 'index.html').write_text(t, encoding='utf8', newline='')
    (p / 'version.json').write_text(json.dumps({'version': (R / 'VERSION').read_text().strip(), 'commit': os.environ.get('GITHUB_SHA', 'local')[:12]}))
    headers = lambda **k: [{'key': a.replace('_', '-'), 'value': b} for a, b in k.items()]
    shared = dict(X_Content_Type_Options='nosniff', Cache_Control='no-cache', **({'X_Robots_Tag': 'noindex, nofollow'} if c['database'] else {}))
    for_page = headers(**shared, X_Frame_Options='DENY', Referrer_Policy='no-referrer', Permissions_Policy='camera=(), geolocation=(), microphone=(self)',
                       Content_Security_Policy=policy + "; frame-ancestors 'none'")
    (w / 'firebase.json').write_text(json.dumps({
        'hosting': {'public': 'public', 'headers': [
            {'source': '**/*.@(js|css|svg|woff2|txt|json)', 'headers': headers(**shared)},
            {'source': '/voix2/**', 'headers': headers(Access_Control_Allow_Origin='*', Cache_Control='public, max-age=31536000, immutable', X_Content_Type_Options='nosniff')},
            {'source': '/', 'headers': for_page}, {'source': '/index.html', 'headers': for_page}]}}, indent=1))


def build_android(c, t):
    a = DIST / 'android' / 'assets'
    a.mkdir(parents=True)
    copy_assets(a)
    family = f"{c['database']}/familles/{c['familyCode']}" if c['database'] and c['familyCode'] and c['familyKey'] else ''
    (a / 'config.js').write_text(f"window.FAMILLE={json.dumps(family)};\nwindow.CLE={json.dumps(c['familyKey'] if family else '')};\n")
    hosts = ' '.join(sorted({re.match(r'https://[^/]+', u)[0] for u in (c['site'], c['voices']) if u}))
    policy = ("default-src 'none'; script-src 'unsafe-inline' file:; style-src 'unsafe-inline' file:; font-src file: data:; img-src data:; "
              "media-src blob: data:; connect-src https://*.firebasedatabase.app https://*.firebaseio.com "
              f"https://identitytoolkit.googleapis.com {hosts}; base-uri 'none'; form-action 'none'; object-src 'none'; frame-src 'none'")
    t = with_config(t).replace('<meta charset="utf-8">', f'<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="{policy}">', 1)
    (a / 'index.html').write_text(t, encoding='utf8', newline='')


def main():
    c, version = settings(), (R / 'VERSION').read_text().strip()
    assert re.fullmatch(r'\d+\.\d+\.\d+', version), 'VERSION must look like 5.2.0'
    shutil.rmtree(DIST, ignore_errors=True)
    DIST.mkdir(parents=True)
    t = page(c, version)
    build_site(c, t, '--pages' in sys.argv)
    if '--android' in sys.argv:
        build_android(c, t)
    for f in (DIST / 'web').rglob('*'):  # the site is public: it must never contain the family key
        if f.is_file():
            b = f.read_bytes()
            for k in SECRETS:
                assert not c[k] or c[k].encode() not in b, f'{f.name} contains the secret "{k}"'
    print('Keskidi', version, '- database:', 'yes' if c['database'] else 'no (progress stays on the device)')


if __name__ == '__main__':
    main()
