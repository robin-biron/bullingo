"""Lance tous les contrôles : python3 tests/tout.py"""
import pathlib, subprocess, sys, time

D = pathlib.Path(__file__).resolve().parent
rates = []
for f in [D.parent / 'outils/secrets_absents.py', *sorted(D.glob('test_*.py'))]:
    t = time.time(); print(f'\n{f.stem}')
    if subprocess.run([sys.executable, str(f)], cwd=D).returncode: rates.append(f.stem)
    print(f'  {time.time() - t:.0f} s')
print('\nTOUT EST BON' if not rates else '\nÀ CORRIGER : ' + ', '.join(rates))
sys.exit(bool(rates))
