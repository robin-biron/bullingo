#!/usr/bin/env python3
"""Mise à jour à distance signée : python3 outils/paquet.py <numéro> <clé.p12> <mot-de-passe.txt> -> dist/maj.json

Les téléphones n'acceptent un paquet que s'il est signé par la clé de leur application et plus récent que le leur.
"""
import base64, gzip, json, os, pathlib, subprocess, sys

R = pathlib.Path(__file__).resolve().parent.parent
DIST = pathlib.Path(os.environ.get('BULLINGO_DIST') or R / 'dist')
A = DIST / 'android/assets'
v, cle, mdp = int(sys.argv[1]), sys.argv[2], sys.argv[3]
o = b''
for n in ['index.html', 'content.js', 'content2.js', 'a1.js', 'a2.js', 'b1.js', 'b2.js', 'c1.js', 'th.js', 'de1.js', 'de2.js', 'voix.js', 'son.js']:
    d = (A / n).read_bytes()
    o += f'{n}\t{len(d)}\n'.encode() + d
z = base64.b64encode(gzip.compress(o, 9, mtime=0)).decode()
pem = DIST / 'cle/k.pem'
pem.parent.mkdir(parents=True, exist_ok=True)
pem.touch(mode=0o600)
try:
    p = subprocess.run(['openssl', 'pkcs12', '-in', cle, '-passin', f'file:{mdp}', '-nocerts', '-nodes'], capture_output=True, check=True).stdout
    pem.write_bytes(subprocess.run(['openssl', 'pkey'], input=p, capture_output=True, check=True).stdout)
    s = subprocess.run(['openssl', 'dgst', '-sha256', '-sign', str(pem)], input=f'{v}|{z}'.encode(), capture_output=True, check=True).stdout
finally:
    os.remove(pem)
(DIST / 'maj.json').write_text(json.dumps({'v': v, 's': base64.b64encode(s).decode(), 'z': z}))
print('Mise à jour à distance n°', v, len(z) // 1024, 'Ko')
