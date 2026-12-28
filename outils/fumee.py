#!/usr/bin/env python3
"""Vérifie un site qui vient d'être déposé : python3 outils/fumee.py <adresse> [--sans-voix]"""
import json, pathlib, sys, time, urllib.request

R = pathlib.Path(__file__).resolve().parent.parent
url, version = sys.argv[1].rstrip('/') + '/', (R / 'VERSION').read_text().strip()


def lire(n):
    q = urllib.request.Request(f'{url}{n}?{time.time():.0f}', headers={'Cache-Control': 'no-cache'})
    with urllib.request.urlopen(q, timeout=30) as r:
        return r.read()


for essai in range(6):
    try:
        v = json.loads(lire('version.json'))['version']
        assert v == version, f'version {v} en ligne au lieu de {version}'
        page = lire('').decode()
        assert '<title>' in page and 'juger' in page, 'page incomplète'
        for n in ('content.js', 'th.js', 'de2.js', 'son.js', 'voix.js'):
            assert len(lire(n)) > 2000, n
        if '--sans-voix' not in sys.argv:
            for n in ('en-a1-0-n', 'th-c1-29-l', 'de-b2-15-f'):
                assert len(lire(f'voix2/{n}.bin')) > 5000, 'voix ' + n
        print('Site vérifié :', version)
        sys.exit()
    except Exception as e:
        print('Essai', essai + 1, ':', e)
        time.sleep(10)
sys.exit('Le site ne répond pas comme prévu')
