"""Lance les contrôles : python3 tests/tout.py            tous
                       python3 tests/tout.py rapide     sans les parcours complets (test_ui_…)"""
import os, pathlib, subprocess, sys, tempfile, time

D = pathlib.Path(__file__).resolve().parent
vus = pathlib.Path(tempfile.gettempdir()) / 'bullingo-boutons.txt'
vus.unlink(missing_ok=True)
lents = ('test_ui_', 'test_zz_')
rates, debut = [], time.time()
for f in [D.parent / 'outils/secrets_absents.py', *sorted(D.glob('test_*.py'))]:
    if 'rapide' in sys.argv and f.name.startswith(lents): continue
    t = time.time(); print(f'\n{f.stem}', flush=True)
    if subprocess.run([sys.executable, '-u', str(f)], cwd=D, env={**os.environ, 'BULLINGO_VUS': str(vus)}).returncode: rates.append(f.stem)
    print(f'  {time.time() - t:.0f} s', flush=True)
print(f'\n{time.time() - debut:.0f} s :', 'TOUT EST BON' if not rates else 'À CORRIGER : ' + ', '.join(rates))
sys.exit(bool(rates))
