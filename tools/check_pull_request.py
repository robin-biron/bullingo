#!/usr/bin/env python3
"""Checks that a pull request to dev followed the method: an approved plan before the code, and a review by a fresh agent.

  python3 tools/check_pull_request.py <owner/repo> <number>     (GH_TOKEN is optional on a public repository)
"""
import base64, json, os, re, sys, urllib.error, urllib.request

GAME = ('src/', 'android/')
CODE = GAME + ('tools/', 'tests/', 'firebase/', '.github/workflows/', '.claude/', 'play.py')


def problems(body, files, read_on_base):
    """read_on_base(path) gives the text of a file on the target branch, or None."""
    body = re.sub(r'<!--.*?-->', '', body or '', flags=re.S)
    if any(f.startswith(GAME) for f in files):
        plan = re.search(r'^Plan:[ \t]*(.*)$', body, re.M)
        text = plan.group(1).strip() if plan else ''
        path = re.search(r'docs/plans/[\w-]+\.md', text)
        if path:
            content = read_on_base(path[0])
            if content is None:
                yield f'{path[0]} is not in dev yet: merge the plan first, then the code'
            elif not re.search(r'^Status: approved', content, re.M):
                yield f'{path[0]} is not approved: its "Status" line must say "approved"'
        elif not re.match(r'none, because \S.{9,}', text):
            yield 'the game changes: write "Plan: docs/plans/name.md", or "Plan: none, because …" for a small fix'
    if any(f.startswith(CODE) for f in files) and not re.search(r'^Reviewer verdict:[ \t]*good\b', body, re.M | re.I):
        yield 'ask the "reviewer" agent, paste its report, and end with "Reviewer verdict: good"'


def main(repo, number):
    def get(path):
        headers = {'Accept': 'application/vnd.github+json'}
        if os.environ.get('GH_TOKEN'):
            headers['Authorization'] = 'Bearer ' + os.environ['GH_TOKEN']
        with urllib.request.urlopen(urllib.request.Request(f'https://api.github.com/repos/{repo}/{path}', headers=headers), timeout=30) as r:
            return json.load(r)

    def read_on_base(path):
        try:
            return base64.b64decode(get(f'contents/{path}?ref={request["base"]["ref"]}')['content']).decode()
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            raise

    request, files, page = get(f'pulls/{number}'), [], 1
    while batch := get(f'pulls/{number}/files?per_page=100&page={page}'):
        files += [f['filename'] for f in batch]
        page += 1
    found = list(problems(request['body'], files, read_on_base))
    for p in found:
        print(f'::error::{p}')
    print('Method followed.' if not found else 'Edit the description of the pull request, then run this check again.')
    sys.exit(bool(found))


if __name__ == '__main__':
    main(*sys.argv[1:3])
