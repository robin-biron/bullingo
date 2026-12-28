#!/usr/bin/env python3
"""Télécharge les voix indiquées dans voix.json et vérifie leur empreinte : python3 outils/voix.py <dossier>

Les voix pèsent 276 Mo : elles sont dans une « release » GitHub, pas dans le code. voix.json dit laquelle utiliser,
donc revenir à une ancienne version de Keskidi ramène aussi ses voix.
"""
import hashlib, json, os, pathlib, re, subprocess, sys, tarfile, urllib.error, urllib.request

R = pathlib.Path(__file__).resolve().parent.parent
v = json.loads((R / 'voix.json').read_text())
but = pathlib.Path(sys.argv[1])
garde = pathlib.Path(os.environ.get('VOIX_CACHE') or R / 'dist/cache')
garde.mkdir(parents=True, exist_ok=True)
tar = garde / f"{v['sha256']}.tar"
somme = lambda f: hashlib.file_digest(open(f, 'rb'), 'sha256').hexdigest()
if not tar.exists() or somme(tar) != v['sha256']:
    print('Téléchargement des voix', v['version'])
    m = re.fullmatch(r'https://github\.com/([\w.-]+/[\w.-]+)/releases/download/([\w.-]+)/([\w.-]+)', v['adresse'])
    if m and os.environ.get('GH_TOKEN') and '--facultatif' not in sys.argv:  # marche aussi quand le dépôt est privé
        subprocess.run(['gh', 'release', 'download', m[2], '-R', m[1], '-p', m[3], '-O', str(tar), '--clobber'], check=True)
    else:
        try:
            urllib.request.urlretrieve(v['adresse'], tar)
        except urllib.error.URLError as error:
            if getattr(error, 'code', 404) != 404 or '--facultatif' not in sys.argv:
                raise
            with (but.parent / 'config.js').open('a') as f:
                f.write('window.voixAppareil=true;\n')
            print('Archive indisponible. Utilisation des voix de l’appareil.')
            sys.exit(0)
if somme(tar) != v['sha256']:
    tar.unlink()
    sys.exit('Voix refusées : l’empreinte ne correspond pas à voix.json')
but.mkdir(parents=True, exist_ok=True)
with tarfile.open(tar) as t:
    t.extractall(but, filter='data')
n = len(list(but.glob('*.bin')))
if n != v['paquets']:
    sys.exit(f"{n} paquets de voix au lieu de {v['paquets']}")
print(v['version'], n, 'paquets')
