#!/usr/bin/env python3
"""Hook PreToolUse : bloque (code 2) ce qu'un agent ne doit jamais faire, même s'il a oublié AGENTS.md.
C'est un filet contre les étourderies. La vraie barrière reste la protection des branches sur GitHub."""
import json, pathlib, re, shlex, subprocess, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from secrets_absents import INTERDITS, MOTIFS

DURABLES = ('dev', 'preprod', 'prod')


def branche(dossier):
    return subprocess.run(['git', 'branch', '--show-current'], cwd=dossier or None, capture_output=True, text=True).stdout.strip()


def refus_git(mots, dossier):
    while mots and mots[0].startswith('-'):  # git -C dossier -c clé=valeur …
        mots = mots[2:] if mots[0] in ('-C', '-c') else mots[1:]
    if not mots: return
    verbe, reste = mots[0], mots[1:]
    if verbe in ('push', 'commit') and '--no-verify' in reste: return 'les vérifications ne se sautent pas'
    if verbe == 'commit' and branche(dossier) in DURABLES: return 'pars dans une branche « chantier/nom-court » avant d’enregistrer'
    if verbe != 'push': return
    if any(m.startswith('--force') or re.fullmatch(r'-\w*f\w*', m) or m.startswith('+') for m in reste): return 'on ne force pas une poussée'
    cibles = [m.split(':')[-1].removeprefix('refs/heads/') for m in reste if not m.startswith('-')][1:]
    if {'--all', '--mirror'} & set(reste) or set(cibles or [branche(dossier)]) & set(DURABLES) or ('HEAD' in cibles and branche(dossier) in DURABLES):
        return 'dev, preprod et prod ne changent que par une proposition (pull request)'


def refus_commande(commande, dossier):
    for ligne in re.split(r'&&|\|\||[;|\n]', commande):
        try: mots = shlex.split(ligne)
        except ValueError: mots = ligne.split()
        while mots and re.match(r'\w+=', mots[0]): mots = mots[1:]
        if mots[:1] == ['git']:
            if r := refus_git(mots[1:], dossier): return r
        if re.search(r'firebase(-tools\S*)?\s.*(\bdeploy\b|hosting:clone|database:(set|update|remove))', ligne) and 'emulators' not in ligne:
            return 'seul GitHub dépose sur Firebase'


def refus_fichier(chemin, texte):
    if INTERDITS.search(chemin) and not chemin.endswith('config.local.json'): return f'fichier interdit dans un dépôt public : {chemin}'
    if chemin.endswith(('config.local.json', 'outils/secrets_absents.py')): return
    for nom, motif in MOTIFS.items():
        if re.search(motif, texte): return f'{nom} dans {chemin} : le dépôt est public'


def refus(appel):
    e = appel.get('tool_input', {})
    if appel.get('tool_name') == 'Bash': return refus_commande(e.get('command', ''), appel.get('cwd'))
    return refus_fichier(e.get('file_path', ''), e.get('content', '') + e.get('new_string', ''))


if __name__ == '__main__':
    if r := refus(json.load(sys.stdin)):
        print(f'Refusé : {r}. Voir AGENTS.md.', file=sys.stderr)
        sys.exit(2)
