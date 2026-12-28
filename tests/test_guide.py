"""Suivre docs/CREER-SA-BASE.md comme un inconnu : copie neuve, sa propre base, son lien, son site et son application Android.
« test_guide.py apk » fabrique aussi l'application (il faut le SDK Android)."""
import shutil
from playwright.sync_api import sync_playwright
from commun import *

for hote in ('mon-projet-default-rtdb.europe-west1.firebasedatabase.app', 'mon-projet-default-rtdb.firebaseio.com'):  # Europe ou Asie, puis États-Unis
    d = pathlib.Path(tempfile.mkdtemp(prefix='keskidi-guide-')) / 'keskidi'
    for f in subprocess.check_output(['git', 'ls-files'], cwd=R, text=True).splitlines():
        if not (R / f).is_file(): continue
        (d / f).parent.mkdir(parents=True, exist_ok=True); shutil.copy(R / f, d / f)
    (d / 'node_modules').symlink_to(R / 'node_modules')
    env = {k: v for k, v in os.environ.items() if not k.startswith('KESKIDI_')}
    lance = lambda *a, **k: subprocess.run(a, cwd=d, env=env, check=True, capture_output=True, text=True, **k).stdout
    dit = lance(sys.executable, 'outils/creer_famille.py', input=f'https://mon-projet.web.app\nhttps://{hote}\nessai\nmon-projet\nCamille\n')
    code, cle = re.search(r'https://mon-projet\.web\.app/#([a-z0-9]{28})\.([\w-]{43})\s', dit).groups()
    regles = (d / 'firebase/regles.json').read_text(); verifie(code in regles and 'CODE_DE_TA_FAMILLE' not in regles, 'le lien et les règles de la base sont créés')
    lance(sys.executable, 'outils/construire.py', '--android')
    page_web = (d / 'dist/web/public/index.html').read_text(); verifie(code not in page_web and cle not in page_web, 'le site public ne contient ni le code ni la clé')
    with sync_playwright() as p:
        b, err, base = chrome(p), [], Base(); url = serveur(d / 'dist')
        def membre(lien):
            g = page(b, err); g.context.route(f'https://{hote}/**', base.route); g.goto(url + lien); g.wait_for_timeout(700); return g
        verifie('Camille' in membre('').inner_text('body'), 'sans lien : on demande à Camille')
        g = membre(f'#{code}.{cle}'); nouveau(g, 'Zoé'); g.wait_for_timeout(1200)
        verifie(base.ecritures > 0 and not [e for e in err if 'Content Security' in e], f'avec le seul lien, le profil est enregistré sur {hote.split(".", 1)[1]}')
        verifie('Zoé' in membre(f'#{code}.{cle}').inner_text('body'), 'un autre membre le voit avec le même lien')
    if 'apk' in sys.argv:
        lance('bash', 'outils/apk.sh'); verifie((d / 'dist/Keskidi.apk').stat().st_size > 1e5, 'l’application Android de la famille est fabriquée')
        import zipfile
        z = zipfile.ZipFile(d / 'dist/Keskidi.apk'); verifie(any(code.encode() in z.read(n) for n in z.namelist() if n.startswith('assets/')), 'elle contient déjà le lien de la famille')
