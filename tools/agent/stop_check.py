#!/usr/bin/env python3
"""Stop hook: sends the agent back to work when style, dead code or a secret does not pass."""
import json, pathlib, subprocess, sys

R = pathlib.Path(__file__).resolve().parent.parent.parent
run = lambda *c: subprocess.run(c, cwd=R, capture_output=True, text=True)
if json.load(sys.stdin).get('stop_hook_active') or not run('git', 'status', '--porcelain').stdout.strip():
    sys.exit()  # already sent back once, or nothing changed
failures = [f'{" ".join(c)}\n{(r.stdout + r.stderr)[-1500:]}'
            for c in (['npm', 'run', '--silent', 'lint'], [sys.executable, 'tools/check_secrets.py']) if (r := run(*c)).returncode]
if failures:
    print(json.dumps({'decision': 'block', 'reason': 'Fix before you finish:\n' + '\n'.join(failures)}, ensure_ascii=False))
