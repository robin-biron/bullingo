"""The rules for agents are tested like code: the guards block what they must, and let normal work through."""
import json, pathlib, re, subprocess, sys, tempfile

R = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(R / 'tools'))
from check_pull_request import problems
from check_secrets import PATTERNS

failures = 0


def check(ok, what):
    global failures
    failures += not ok
    print('  ok  ' if ok else '  FAIL', what)


def guard(tool, folder, **given):
    return subprocess.run([sys.executable, R / 'tools/agent/guard.py'], capture_output=True, text=True,
                          input=json.dumps({'tool_name': tool, 'cwd': str(folder), 'tool_input': given})).returncode


with tempfile.TemporaryDirectory() as d:
    def switch(name):
        subprocess.run(['git', 'checkout', '-q', '-B', name], cwd=d, check=True)

    subprocess.run(['git', 'init', '-q', d], check=True)
    switch('feature/test')
    for c in ('git push origin dev', 'git push origin HEAD:prod', 'git push -f origin feature/test', 'git push --force-with-lease',
              'cd src && git push origin +feature/test', 'git -C . push origin preprod', 'git push origin --delete prod', 'git push --all',
              'git commit --no-verify -m x', 'npx firebase-tools@16 deploy --project x', 'firebase database:set /x y.json'):
        check(guard('Bash', d, command=c) == 2, f'refused: {c}')
    for c in ('git push -u origin feature/test', 'git push', 'git push origin HEAD', 'git commit -m "safer prod"', 'git fetch origin dev',
              'python3 tests/run_all.py quick', 'npx firebase-tools@16 emulators:exec --only database "deploy"'):
        check(guard('Bash', d, command=c) == 0, f'allowed: {c}')
    switch('dev')
    for c in ('git commit -m x', 'git push', 'git push origin HEAD'):
        check(guard('Bash', d, command=c) == 2, f'refused on dev: {c}')
    key = 'AI' + 'za' + 'x' * 35
    check(guard('Write', d, file_path='src/app.js', content=f"key = '{key}'") == 2, 'refused: writing a key in the code')
    check(guard('Edit', d, file_path='src/app.js', new_string=key) == 2, 'refused: adding a key through an edit')
    check(guard('Write', d, file_path='key.p12', content='x') == 2, 'refused: creating a signing key')
    check(guard('Write', d, file_path='config.local.json', content=key) == 0, 'allowed: the local settings, ignored by Git')
    check(guard('Write', d, file_path='src/app.js', content='const a = 1;') == 0, 'allowed: ordinary code')

plans = {'docs/plans/ready.md': '# A\n\nStatus: approved\n', 'docs/plans/almost.md': 'Status: approved? not yet\n', 'docs/plans/waiting.md': '# B\n\nStatus: proposed\n'}
head = 'abc1234' + 'd' * 33
verdict = '\nReviewed commit: abc1234\nReviewer verdict: good\n'
for body, files, accepted, what in (
    ('Plan: docs/plans/ready.md' + verdict, ['src/app.js'], True, 'approved plan and good review'),
    ('Plan: none, because it fixes a typo in a hint' + verdict, ['src/app.js'], True, 'small fix with a reason'),
    ('', ['docs/roadmap.md'], True, 'documentation only'),
    (verdict, ['tools/build.py'], True, 'tools only need the review'),
    ('Plan: docs/plans/waiting.md' + verdict, ['src/app.js'], False, 'plan not approved'),
    ('Plan: docs/plans/missing.md' + verdict, ['src/app.js'], False, 'plan not in dev yet'),
    ('Plan: none' + verdict, ['src/app.js'], False, 'no plan and no reason'),
    ('Plan: docs/plans/ready.md', ['src/app.js'], False, 'no review'),
    ('Plan: docs/plans/ready.md' + verdict + 'Reviewer verdict: to fix', ['src/app.js'], False, 'a later review is not good'),
    (verdict.replace('good', 'good once the bug is fixed'), ['tools/build.py'], False, 'review with a condition'),
    (verdict.replace('abc1234', '9999999'), ['tools/build.py'], False, 'review of an older commit'),
    ('', ['voices.json'], False, 'voices changed without review'),
    ('Plan: docs/plans/almost.md' + verdict, ['src/app.js'], False, 'plan almost approved'),
    ((R / '.github/pull_request_template.md').read_text(), ['src/app.js'], False, 'template left empty'),
):
    check((not list(problems(body, files, plans.get, head))) == accepted, f'{"accepted" if accepted else "refused"} pull request: {what}')

rules_file = '{"rules": {"familles": {"' + 'a1b2' * 7 + '": {'
check(any(re.search(p, rules_file) for p in PATTERNS.values()), 'a family code inside database rules is seen as a secret')
check(not subprocess.run(['git', 'check-ignore', '-q', 'firebase/regles.json'], cwd=R).returncode, 'the private rules of an older family stay ignored')

rules = (R / 'AGENTS.md').read_text()
check(len(rules.splitlines()) <= 60, f'AGENTS.md fits on one page ({len(rules.splitlines())} lines)')
texts = [f.read_text() for f in [R / 'AGENTS.md', *R.glob('.claude/**/*.md')]]
quoted = {c for t in texts for c in re.findall(r'\b(?:docs|tools|tests|src)/[\w/.-]+\.\w+', t)} - {'src/file.js'}
quoted |= {'tests/' + c for t in texts for c in re.findall(r'(?<![/\w])test_\w+\.py', t)}
missing = sorted(c for c in quoted if not (R / c).exists())
check(not missing, f'the {len(quoted)} files they mention exist {missing or ""}')
hooks = json.loads((R / '.claude/settings.json').read_text())['hooks']
check(hooks['PreToolUse'][0]['hooks'][0].get('onFailure') == 'block', 'a broken guard blocks instead of letting everything through')
sys.exit(bool(failures))
