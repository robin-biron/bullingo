#!/usr/bin/env python3
"""Signed remote update: python3 tools/make_update.py <build number> <key.p12> <password.txt> -> dist/update.json

Phones accept a package only if it is signed with the key of their app and newer than theirs.
"""
import base64, gzip, json, os, pathlib, subprocess, sys

R = pathlib.Path(__file__).resolve().parent.parent
DIST = pathlib.Path(os.environ.get('KESKIDI_DIST') or R / 'dist')
A = DIST / 'android/assets'
v, key, password = int(sys.argv[1]), sys.argv[2], sys.argv[3]
o = b''
for n in ['index.html', 'base1.js', 'base2.js', 'a1.js', 'a2.js', 'b1.js', 'b2.js', 'c1.js', 'thai.js', 'german1.js', 'german2.js', 'voices.js', 'sound.js']:
    d = (A / n).read_bytes()
    o += f'{n}\t{len(d)}\n'.encode() + d
z = base64.b64encode(gzip.compress(o, 9, mtime=0)).decode()
pem = DIST / 'key/k.pem'
pem.parent.mkdir(parents=True, exist_ok=True)
pem.touch(mode=0o600)
try:
    p = subprocess.run(['openssl', 'pkcs12', '-in', key, '-passin', f'file:{password}', '-nocerts', '-nodes'], capture_output=True, check=True).stdout
    pem.write_bytes(subprocess.run(['openssl', 'pkey'], input=p, capture_output=True, check=True).stdout)
    s = subprocess.run(['openssl', 'dgst', '-sha256', '-sign', str(pem)], input=f'{v}|{z}'.encode(), capture_output=True, check=True).stdout
finally:
    os.remove(pem)
(DIST / 'update.json').write_text(json.dumps({'v': v, 's': base64.b64encode(s).decode(), 'z': z}))
print('Remote update no.', v, len(z) // 1024, 'KB')
