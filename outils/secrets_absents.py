#!/usr/bin/env python3
"""Refuse tout secret dans le dépôt : clés, liens familiaux, adresses de vraies bases, e-mails personnels."""
import pathlib, re, subprocess, sys

R = pathlib.Path(__file__).resolve().parent.parent
MOTIFS = {
    'clé Google / Firebase': r'AIza[\w-]{30,}',
    'compte de service': r'"private_key"\s*:|-----BEGIN [A-Z ]*PRIVATE KEY',
    'lien ou code familial': r'familles/(?!CODE|essai|autrefamille)[a-z0-9]{20,60}',
    'lien web familial': r'#[a-z0-9]{20,60}\.[\w-]{43}\b',
    'vraie base Firebase': r'https://(?!essai|mon-projet)[\w-]+\.(?:[\w-]+\.)?(?:firebasedatabase\.app|firebaseio\.com)',
    'vrai site Firebase': r'https://(?!essai|mon-projet)[\w-]+\.(?:web|firebaseapp)\.(?:app|com)',
    'adresse e-mail': r'[\w.+-]+@(?:gmail|outlook|hotmail|yahoo|icloud|orange|free)\.\w+',
    'jeton GitHub': r'gh[pousr]_[A-Za-z0-9]{30,}',
}
INTERDITS = re.compile(r'\.(p12|jks|keystore|pem|key)$|config\.local\.json$|maj\.json$|\.apk$')
if __name__ == '__main__':
    noms = subprocess.run(['git', 'ls-files', '-co', '--exclude-standard'], cwd=R, capture_output=True, text=True, check=True).stdout.splitlines()
    ko = [f'{n} : fichier interdit' for n in noms if INTERDITS.search(n)]
    for n in noms:
        f = R / n
        if not f.is_file() or f.stat().st_size > 5e6: continue
        t = f.read_bytes().decode('utf8', 'ignore')
        ko += [f'{n} : {k}' for k, m in MOTIFS.items() if n != 'outils/secrets_absents.py' and re.search(m, t)]
    print('\n'.join('  RATÉ ' + x for x in ko) if ko else f'  ok   {len(noms)} fichiers sans secret')
    sys.exit(bool(ko))
