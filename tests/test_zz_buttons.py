"""Aucun bouton oublié : chaque action du programme doit avoir été touchée pour de vrai par les tests « ui » et « android »."""
from common import *

js = (R / 'src/app.js').read_text()
bloc = js[js.index('const A = {'):js.index('addEventListener(', js.index('const A = {'))]
actions = set(re.findall(r'^    (?:async )?([a-zA-Z]+)\(\w*\) \{', bloc, re.M)) - {'entrer'}  # « entrer » n'est pas un bouton : pick et ouvrir l'appellent
ajouts = set(re.findall(r'data-a="([a-zA-Z]+)"', js)) | set(re.findall(r"btn\('([a-zA-Z]+)'", js))
verifie(ajouts <= actions, f'chaque bouton a une action {sorted(ajouts - actions)}')
if not VUS.exists(): verifie(False, 'lance d’abord python3 tests/run_all.py')
vus = set(VUS.read_text().split())
verifie(actions <= vus, f'{len(actions & vus)} boutons sur {len(actions)} testés ; oubliés : {sorted(actions - vus) or "aucun"}')
