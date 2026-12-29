#!/usr/bin/env python3
"""PreToolUse hook: blocks (exit code 2) what an agent must never do, even if it forgot AGENTS.md.
It is a net against slips. The real barrier is the branch protection on GitHub."""
import json, pathlib, re, shlex, subprocess, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from check_secrets import FORBIDDEN_FILES, PATTERNS

LASTING = ('dev', 'preprod', 'prod')


def current_branch(folder):
    return subprocess.run(['git', 'branch', '--show-current'], cwd=folder or None, capture_output=True, text=True).stdout.strip()


def refuse_git(words, folder):
    while words and words[0].startswith('-'):  # git -C folder -c key=value …
        words = words[2:] if words[0] in ('-C', '-c') else words[1:]
    if not words:
        return
    verb, rest = words[0], words[1:]
    if verb in ('push', 'commit') and '--no-verify' in rest:
        return 'checks are never skipped'
    if verb == 'commit' and current_branch(folder) in LASTING:
        return 'work in a "feature/short-name" branch before you commit'
    if verb != 'push':
        return
    if any(w.startswith('--force') or re.fullmatch(r'-\w*f\w*', w) or w.startswith('+') for w in rest):
        return 'never force a push'
    targets = {w.split(':')[-1].removeprefix('refs/heads/') for w in [w for w in rest if not w.startswith('-')][1:]}
    if not targets or 'HEAD' in targets:
        targets.add(current_branch(folder))
    if {'--all', '--mirror'} & set(rest) or targets & set(LASTING):
        return 'dev, preprod and prod only change through a pull request'


def refuse_command(command, folder):
    for line in re.split(r'&&|\|\||[;|\n]', command):
        try:
            words = shlex.split(line)
        except ValueError:
            words = line.split()
        while words and re.match(r'\w+=', words[0]):
            words = words[1:]
        if words[:1] == ['git'] and (reason := refuse_git(words[1:], folder)):
            return reason
        if re.search(r'firebase(-tools\S*)?\s.*(\bdeploy\b|hosting:clone|database:(set|update|remove))', line) and 'emulators' not in line:
            return 'only GitHub deploys to Firebase'


def refuse_file(path, text):
    if path.endswith(('config.local.json', 'tools/check_secrets.py')):
        return
    if FORBIDDEN_FILES.search(path):
        return f'{path} must not be in a public repository'
    for kind, pattern in PATTERNS.items():
        if re.search(pattern, text):
            return f'{kind} in {path}: this repository is public'


def refuse(call):
    given = call.get('tool_input', {})
    if call.get('tool_name') == 'Bash':
        return refuse_command(given.get('command', ''), call.get('cwd'))
    return refuse_file(given.get('file_path', ''), given.get('content', '') + given.get('new_string', ''))


if __name__ == '__main__':
    if reason := refuse(json.load(sys.stdin)):
        print(f'Refused: {reason}. See AGENTS.md.', file=sys.stderr)
        sys.exit(2)
