#!/usr/bin/env python3
"""Fetches the voices listed in voices.json and checks their fingerprint: python3 tools/fetch_voices.py <folder>

The voices weigh 276 MB, so they live outside the code, in chunks kept by the tag "voix-1-sons". voices.json says which set to use,
so going back to an older version of Keskidi also brings back its voices.
"""
import hashlib, json, os, pathlib, shutil, subprocess, sys, tarfile, urllib.request

R = pathlib.Path(__file__).resolve().parent.parent
voices = json.loads((R / 'voices.json').read_text())
target = pathlib.Path(sys.argv[1])
cache = pathlib.Path(os.environ.get('VOICES_CACHE') or R / 'dist/cache')
cache.mkdir(parents=True, exist_ok=True)
tar = cache / f"{voices['sha256']}.tar"


def fingerprint(f):
    with open(f, 'rb') as x:
        return hashlib.file_digest(x, 'sha256').hexdigest()


def in_local_clone(revision):
    """A standard clone already holds the chunks: no download needed."""
    return (len(revision) == 40 and all(c in '0123456789abcdef' for c in revision) and shutil.which('git')
            and subprocess.run(['git', 'cat-file', '-e', revision], cwd=R, stderr=subprocess.DEVNULL).returncode == 0)


def download(url, out):
    for attempt in range(3):
        start = out.tell()
        try:
            with urllib.request.urlopen(url, timeout=120) as r:
                shutil.copyfileobj(r, out, 1 << 20)
            return
        except OSError:  # connection lost: start this chunk again
            out.seek(start)
            out.truncate()
            if attempt == 2:
                raise


if not tar.exists() or fingerprint(tar) != voices['sha256']:
    print('Preparing voices', voices['version'])
    revision, prefix = voices['url'].rsplit('/', 2)[-2:]
    local = in_local_clone(revision)
    with open(tar, 'wb') as out:
        for i in range(voices['chunks']):
            if local:
                subprocess.run(['git', 'cat-file', 'blob', f'{revision}:{prefix}{i}'], cwd=R, stdout=out, check=True)
            else:
                download(f"{voices['url']}{i}", out)
if fingerprint(tar) != voices['sha256']:
    tar.unlink()
    sys.exit('Voices refused: the fingerprint does not match voices.json')
target.mkdir(parents=True, exist_ok=True)
with tarfile.open(tar) as t:
    t.extractall(target, filter='data')
n = len(list(target.glob('*.bin')))
if n != voices['packs']:
    sys.exit(f"{n} voice packs instead of {voices['packs']}")
print(voices['version'], n, 'packs')
