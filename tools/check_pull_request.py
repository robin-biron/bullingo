#!/usr/bin/env python3
"""Checks that a pull request to dev followed the method: an approved plan before the code, and a review by a fresh agent.

  python3 tools/check_pull_request.py <owner/repo> <number>     (GH_TOKEN is optional on a public repository)
"""
import base64, json, os, re, sys, urllib.error, urllib.request

GAME = ('src/', 'android/')
NO_REVIEW = re.compile(r'(docs/|README|CREDITS|LICENSE)')


def problems(body, files, read_on_base, head):
    """read_on_base(path) gives the text of a file on the target branch, or None. head is the last commit of the pull request."""
    body = re.sub(r'<!--.*?-->', '', body or '', flags=re.S)
    if any(f.startswith(GAME) for f in files):
        plan = re.search(r'^Plan:[ \t]*(.*)$', body, re.M)
        text = plan.group(1).strip() if plan else ''
        path = re.search(r'docs/plans/[\w-]+\.md', text)
        if path:
            content = read_on_base(path[0])
            if content is None:
                yield f'{path[0]} is not in dev yet: merge the plan first, then the code'
            elif not re.search(r'^Status: approved[ \t]*$', content, re.M):
                yield f'{path[0]} is not approved: its "Status" line must say "approved"'
        elif not re.match(r'none, because \S.{9,}', text):
            yield 'the game changes: write "Plan: docs/plans/name.md", or "Plan: none, because …" for a small fix'
    if all(NO_REVIEW.match(f) for f in files):
        return
    verdicts = re.findall(r'^Reviewer verdict:[ \t]*(.*?)[ \t\r]*$', body, re.M)
    commits = re.findall(r'^Reviewed commit:[ \t]*([0-9a-f]{7,40})[ \t\r]*$', body, re.M)
    if not verdicts or verdicts[-1] != 'good':
        yield 'ask the "reviewer" agent, paste its last report, and end with "Reviewer verdict: good"'
    elif not commits or not head.startswith(commits[-1]):
        yield f'the review is not about the last commit: write "Reviewed commit: {head[:7]}" once the reviewer has seen it'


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
        files += [name for f in batch for name in (f['filename'], f.get('previous_filename')) if name]
        page += 1
    found = list(problems(request['body'], files, read_on_base, request['head']['sha']))
    for p in found:
        print(f'::error::{p}')
    print('Method followed.' if not found else 'Edit the description of the pull request, then run this check again.')
    sys.exit(bool(found))


if __name__ == '__main__':
    main(*sys.argv[1:3])
