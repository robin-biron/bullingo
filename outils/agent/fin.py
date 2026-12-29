#!/usr/bin/env python3
"""Hook Stop : renvoie l'agent au travail si le style, le code mort ou un secret ne passe pas."""
import json, pathlib, subprocess, sys

R = pathlib.Path(__file__).resolve().parent.parent.parent
lance = lambda *c: subprocess.run(c, cwd=R, capture_output=True, text=True)
if json.load(sys.stdin).get('stop_hook_active') or not lance('git', 'status', '--porcelain').stdout.strip():
    sys.exit()  # déjà renvoyé une fois, ou rien n'a changé
ko = [f'{" ".join(c)}\n{(x.stdout + x.stderr)[-1500:]}' for c in (['npm', 'run', '--silent', 'lint'], [sys.executable, 'outils/secrets_absents.py'])
      if (x := lance(*c)).returncode]
if ko: print(json.dumps({'decision': 'block', 'reason': 'À corriger avant de finir :\n' + '\n'.join(ko)}, ensure_ascii=False))
