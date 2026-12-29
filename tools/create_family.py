#!/usr/bin/env python3
"""Creates a family: a secret code, an encryption key, the database rules and the link to share.

  python3 tools/create_family.py

Everything stays on your computer, in config.local.json and firebase/rules.json (both ignored by Git).
"""
import json, pathlib, secrets, sys

from build import local_settings

R = pathlib.Path(__file__).resolve().parent.parent
f = R / 'config.local.json'
c = local_settings()
if c.get('familyCode') and '--replace' not in sys.argv:
    sys.exit('config.local.json already holds a family. Add --replace to create another one (the old one will no longer be reachable).')
ask = lambda k, t: c.get(k) or input(t + ': ').strip().rstrip('/')
c['site'] = ask('site', 'Your site address (https://my-project.web.app)')
c['database'] = ask('database', 'Your Realtime Database address (https://….firebasedatabase.app or https://….firebaseio.com)')
c['apiKey'] = ask('apiKey', 'Web API key (Firebase project settings)')
c['project'] = ask('project', 'Firebase project id')
c['contact'] = ask('contact', 'Your first name, shown to people who have no link')
c['familyCode'] = ''.join(secrets.choice('abcdefghijkmnpqrstuvwxyz23456789') for _ in range(28))
c['familyKey'] = secrets.token_urlsafe(32)
f.write_text(json.dumps(c, indent=2, ensure_ascii=False))
f.chmod(0o600)
(R / 'firebase/rules.json').write_text((R / 'firebase/rules.example.json').read_text().replace('YOUR_FAMILY_CODE', c['familyCode']))
print(f"""
Family created.
1. Copy the content of firebase/rules.json into Firebase > Realtime Database > Rules, then publish.
2. This is the link for your family, and nobody else:

   {c['site']}/#{c['familyCode']}.{c['familyKey']}

Keep config.local.json safe: without the key, nobody can read the profiles again.""")
