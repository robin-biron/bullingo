#!/usr/bin/env python3
"""Refuses any secret in the repository: keys, family links, real database addresses, personal e-mails."""
import pathlib, re, subprocess, sys

R = pathlib.Path(__file__).resolve().parent.parent
PATTERNS = {
    'Google / Firebase key': r'AIza[\w-]{30,}',
    'service account': r'"private_key"\s*:|-----BEGIN [A-Z ]*PRIVATE KEY',
    'family link or code': r'familles/(?!CODE|YOUR|essai|autrefamille)[a-z0-9]{20,60}',
    'family code in database rules': r'"[a-z0-9]{28}"\s*:\s*\{',
    'family web link': r'#[a-z0-9]{20,60}\.[\w-]{43}\b',
    'real Firebase database': r'https://(?!essai|my-project)[\w-]+\.(?:[\w-]+\.)?(?:firebasedatabase\.app|firebaseio\.com)',
    'real Firebase site': r'https://(?!essai|my-project)[\w-]+\.(?:web|firebaseapp)\.(?:app|com)',
    'e-mail address': r'[\w.+-]+@(?:gmail|outlook|hotmail|yahoo|icloud|orange|free)\.\w+',
    'GitHub token': r'gh[pousr]_[A-Za-z0-9]{30,}',
}
FORBIDDEN_FILES = re.compile(r'\.(p12|jks|keystore|pem|key)$|config\.local\.json$|(update|maj)\.json$|firebase/regles\.json$|\.apk$')


def problems():
    names = subprocess.run(['git', 'ls-files', '-co', '--exclude-standard'], cwd=R, capture_output=True, text=True, check=True).stdout.splitlines()
    for n in names:
        f = R / n
        if FORBIDDEN_FILES.search(n):
            yield f'{n}: forbidden file'
        if n == 'tools/check_secrets.py' or not f.is_file() or f.stat().st_size > 5e6:
            continue
        text = f.read_bytes().decode('utf8', 'ignore')
        yield from (f'{n}: {kind}' for kind, pattern in PATTERNS.items() if re.search(pattern, text))


if __name__ == '__main__':
    found = list(problems())
    print('\n'.join('  FAIL ' + x for x in found) or '  ok   no secret in the repository')
    sys.exit(bool(found))
