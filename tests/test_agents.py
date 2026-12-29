"""Le cadre des agents se teste comme du code : les garde-fous bloquent ce qu'ils doivent, et laissent travailler."""
import json, pathlib, re, subprocess, sys, tempfile

R = pathlib.Path(__file__).resolve().parent.parent
rates = 0


def verifie(ok, quoi):
    global rates
    rates += not ok
    print('  ok  ' if ok else '  RATÉ', quoi)


def garde(outil, cwd, **entree):
    return subprocess.run([sys.executable, R / 'outils/agent/garde.py'], capture_output=True, text=True,
                          input=json.dumps({'tool_name': outil, 'cwd': str(cwd), 'tool_input': entree})).returncode


with tempfile.TemporaryDirectory() as d:
    def branche(nom): subprocess.run(['git', 'checkout', '-q', '-B', nom], cwd=d, check=True)
    subprocess.run(['git', 'init', '-q', d], check=True)
    branche('chantier/essai')
    for c in ('git push origin dev', 'git push origin HEAD:prod', 'git push -f origin chantier/essai', 'git push --force-with-lease',
              'cd src && git push origin +chantier/essai', 'git -C . push origin preprod', 'git push origin --delete prod', 'git push --all',
              'git commit --no-verify -m x', 'npx firebase-tools@16 deploy --project x', 'firebase database:set /x y.json'):
        verifie(garde('Bash', d, command=c) == 2, f'refusé : {c}')
    for c in ('git push -u origin chantier/essai', 'git push', 'git commit -m "prod plus sûre"', 'git fetch origin dev', 'python3 tests/tout.py rapide',
              'npx firebase-tools@16 emulators:exec --only database "deploy"'):
        verifie(garde('Bash', d, command=c) == 0, f'permis : {c}')
    branche('dev')
    for c in ('git commit -m x', 'git push', 'git push origin HEAD'):
        verifie(garde('Bash', d, command=c) == 2, f'refusé sur dev : {c}')
    cle = 'AI' + 'za' + 'x' * 35
    verifie(garde('Write', d, file_path='src/app.js', content=f"cle = '{cle}'") == 2, 'refusé : écrire une clé dans le code')
    verifie(garde('Edit', d, file_path='src/app.js', new_string=cle) == 2, 'refusé : ajouter une clé par une retouche')
    verifie(garde('Write', d, file_path='cle.p12', content='x') == 2, 'refusé : créer une clé de signature')
    verifie(garde('Write', d, file_path='config.local.json', content=cle) == 0, 'permis : la configuration locale, ignorée par Git')
    verifie(garde('Write', d, file_path='src/app.js', content='const a = 1;') == 0, 'permis : du code normal')

regles = (R / 'AGENTS.md').read_text()
verifie(len(regles.splitlines()) <= 60, f'AGENTS.md tient sur une page ({len(regles.splitlines())} lignes)')
textes = {f: f.read_text() for f in [R / 'AGENTS.md', *R.glob('.claude/**/*.md')]}
cites = {c for t in textes.values() for c in re.findall(r'\b(?:docs|outils|tests|src)/[\w/.-]+\.\w+', t)} - {'src/fichier.js'}
cites |= {'tests/' + c for t in textes.values() for c in re.findall(r'(?<![/\w])test_\w+\.py', t)}
verifie(not (absents := sorted(c for c in cites if not (R / c).exists())), f'les {len(cites)} fichiers cités existent {absents or ""}')
crochets = json.loads((R / '.claude/settings.json').read_text())['hooks']
verifie(crochets['PreToolUse'][0]['hooks'][0].get('onFailure') == 'block', 'un garde-fou en panne bloque au lieu de laisser passer')
sys.exit(bool(rates))
