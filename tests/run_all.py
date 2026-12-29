"""Runs the checks: python3 tests/run_all.py          all of them
                 python3 tests/run_all.py quick    without the full journeys (test_ui_…)"""
import os, pathlib, subprocess, sys, tempfile, time

HERE = pathlib.Path(__file__).resolve().parent
seen_buttons = pathlib.Path(tempfile.gettempdir()) / 'keskidi-buttons.txt'
seen_buttons.unlink(missing_ok=True)
SLOW = ('test_ui_', 'test_zz_')
failed, start = [], time.time()
for f in [HERE.parent / 'tools/check_secrets.py', *sorted(HERE.glob('test_*.py'))]:
    if 'quick' in sys.argv and f.name.startswith(SLOW):
        continue
    t = time.time()
    print(f'\n{f.stem}', flush=True)
    if subprocess.run([sys.executable, '-u', str(f)], cwd=HERE, env={**os.environ, 'KESKIDI_SEEN': str(seen_buttons)}).returncode:
        failed.append(f.stem)
    print(f'  {time.time() - t:.0f} s', flush=True)
print(f'\n{time.time() - start:.0f} s:', 'ALL GOOD' if not failed else 'TO FIX: ' + ', '.join(failed))
sys.exit(bool(failed))
