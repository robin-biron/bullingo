#!/usr/bin/env python3
"""Checks a site that has just been deployed: python3 tools/smoke_test.py <address> [--no-voices]"""
import json, pathlib, sys, time, urllib.request

R = pathlib.Path(__file__).resolve().parent.parent
url, version = sys.argv[1].rstrip('/') + '/', (R / 'VERSION').read_text().strip()


def read(n):
    q = urllib.request.Request(f'{url}{n}?{time.time():.0f}', headers={'Cache-Control': 'no-cache'})
    with urllib.request.urlopen(q, timeout=30) as r:
        return r.read()


for attempt in range(6):
    try:
        v = json.loads(read('version.json'))['version']
        assert v == version, f'version {v} is online instead of {version}'
        page = read('').decode()
        assert '<title>' in page and 'juger' in page, 'incomplete page'
        for n in ('base1.js', 'thai.js', 'german2.js', 'sound.js', 'voices.js'):
            assert len(read(n)) > 2000, n
        if '--no-voices' not in sys.argv:
            for n in ('en-a1-0-n', 'th-c1-29-l', 'de-b2-15-f'):
                assert len(read(f'voix2/{n}.bin')) > 5000, 'voice ' + n
        print('Site checked:', version)
        sys.exit()
    except Exception as e:
        print('Attempt', attempt + 1, ':', e)
        time.sleep(10)
sys.exit('The site does not answer as expected')
