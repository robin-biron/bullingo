"""Règles de la vraie base (émulateur Firebase) : on ne peut ni tout lire, ni effacer, ni écrire autre chose qu'un profil chiffré."""
import http.client
from commun import *
from services import EMU_BASE, ESPACE

if not EMU_BASE: print('  passé : seulement avec les émulateurs Firebase'); sys.exit()


def va_(m, chemin, o=None):
    c = http.client.HTTPConnection(EMU_BASE); c.request(m, f'{chemin}.json?ns={ESPACE}', None if o is None else json.dumps(o)); return c.getresponse().status


F, ok = f'/familles/{CODE}', {'rev': 5, 'e': 'v1.' + 'QUJD' * 20}
verifie(va_('PUT', F + '/profils/p1abcd', ok) == 200 and va_('GET', F + '/profils') == 200, 'un profil chiffré s’écrit et se lit')
for m, c, o, quoi in [
    ('GET', '/', None, 'tout lire'), ('GET', '/familles', None, 'lister les familles'), ('GET', '/familles/autrefamille0000000000', None, 'lire une autre famille'),
    ('GET', F, None, 'lire toute la famille d’un coup'), ('PUT', '/familles/autrefamille0000000000/profils/p1abcd', ok, 'écrire dans une autre famille'),
    ('DELETE', F + '/profils/p1abcd', None, 'effacer un profil'), ('DELETE', F + '/profils', None, 'effacer tous les profils'), ('PUT', F + '/profils', {'p1abcd': ok}, 'remplacer tous les profils'),
    ('PUT', F + '/profils/p1abcd', {'rev': 5, 'e': 'texte en clair'}, 'écrire en clair'), ('PUT', F + '/profils/p1abcd', {'rev': 'x', 'e': ok['e']}, 'numéro faux'), ('PUT', F + '/profils/p1abcd', {**ok, 'nom': 'Zoé'}, 'ajouter un champ'),
    ('PUT', F + '/profils/p1abcd', {'rev': 5, 'e': 'v1.' + 'A' * 200001}, 'écrire trop gros'), ('PUT', F + '/profils/INTRUS', ok, 'nom de profil interdit'), ('PUT', F + '/app', {'v': 99}, 'remplacer l’application'), ('PUT', F + '/sons', {'a': 1}, 'remplacer les sons')]:
    verifie(va_(m, c, o) == 401, 'refusé : ' + quoi)
verifie(va_('GET', F + '/profils/p1abcd') == 200, 'le profil est toujours là')
