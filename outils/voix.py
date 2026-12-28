#!/usr/bin/env python3
"""Télécharge les voix indiquées dans voix.json et vérifie leur empreinte : python3 outils/voix.py <dossier>

Les voix pèsent 276 Mo : elles sont à part, en morceaux, dans la branche « voix-1 » du dépôt. voix.json dit laquelle utiliser,
donc revenir à une ancienne version de Keskidi ramène aussi ses voix.
"""
import hashlib, json, os, pathlib, shutil, sys, tarfile, urllib.request

R = pathlib.Path(__file__).resolve().parent.parent
v = json.loads((R / 'voix.json').read_text())
but = pathlib.Path(sys.argv[1])
garde = pathlib.Path(os.environ.get('VOIX_CACHE') or R / 'dist/cache')
garde.mkdir(parents=True, exist_ok=True)
tar = garde / f"{v['sha256']}.tar"
somme = lambda f: hashlib.file_digest(open(f, 'rb'), 'sha256').hexdigest()
if not tar.exists() or somme(tar) != v['sha256']:
    print('Téléchargement des voix', v['version'])
    with open(tar, 'wb') as sortie:
        for i in range(v['morceaux']):
            for essai in range(3):
                debut = sortie.tell()
                try:
                    with urllib.request.urlopen(f"{v['adresse']}{i}", timeout=120) as r:
                        shutil.copyfileobj(r, sortie, 1 << 20)
                    break
                except OSError:  # coupure : on reprend ce morceau au début
                    sortie.seek(debut); sortie.truncate()
                    if essai == 2: raise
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
