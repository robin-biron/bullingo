#!/usr/bin/env python3
"""Crée une famille : un code secret, une clé de chiffrement, les règles de la base et le lien à partager.

  python3 outils/creer_famille.py

Tout reste sur ton ordinateur, dans config.local.json et firebase/regles.json (ignorés par Git).
"""
import json, pathlib, secrets, sys

R = pathlib.Path(__file__).resolve().parent.parent
f = R / 'config.local.json'
c = json.loads(f.read_text()) if f.exists() else {}
if c.get('famille') and '--remplacer' not in sys.argv:
    sys.exit('Une famille existe déjà dans config.local.json. Ajoute --remplacer pour en créer une autre (l’ancienne ne sera plus accessible).')
demande = lambda k, t: c.get(k) or input(t + ' : ').strip().rstrip('/')
c['site'] = demande('site', 'Adresse de ton site (https://mon-projet.web.app)')
c['base'] = demande('base', 'Adresse de ta Realtime Database (https://….firebasedatabase.app ou https://….firebaseio.com)')
c['cleApi'] = demande('cleApi', 'Clé API web (Paramètres du projet Firebase)')
c['projet'] = demande('projet', 'Identifiant du projet Firebase')
c['contact'] = demande('contact', 'Ton prénom, affiché à ceux qui n’ont pas de lien')
c['famille'] = ''.join(secrets.choice('abcdefghijkmnpqrstuvwxyz23456789') for _ in range(28))
c['cle'] = secrets.token_urlsafe(32)
f.write_text(json.dumps(c, indent=2, ensure_ascii=False))
f.chmod(0o600)
(R / 'firebase/regles.json').write_text((R / 'firebase/regles.exemple.json').read_text().replace('CODE_DE_TA_FAMILLE', c['famille']))
print(f"""
Famille créée.
1. Copie le contenu de firebase/regles.json dans Firebase > Realtime Database > Règles, puis publie.
2. Voici le lien à envoyer à ta famille, et à elle seule :

   {c['site']}/#{c['famille']}.{c['cle']}

Garde config.local.json en lieu sûr : sans la clé, personne ne peut relire les profils.""")
