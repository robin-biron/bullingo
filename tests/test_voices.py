"""Les voix se lisent (natif, lent, accent français), restent disponibles hors ligne, et leur absence ne bloque rien."""
import shutil
from playwright.sync_api import sync_playwright
from common import *

with sync_playwright() as p:
    b, err, dist = chrome(p), [], fabrique(False)
    shutil.copytree(R / 'tests/voices', dist / 'web/public/voix2', dirs_exist_ok=True)
    url = serveur(dist); g = page(b, err)
    depose(g, profiles=profil(), me='p1abc')
    g.add_init_script('window.J=[];const A=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){J.push(this.playbackRate);this.volume=0;return A.call(this)}')
    g.goto(url); g.wait_for_timeout(600)
    dit = lambda *a: g.evaluate('async a=>{J.length=0;return [await Voix.dit(...a),J[0]]}', list(a))
    verifie(dit('hello', 'en', False, False) == [True, 1], 'voix native')
    verifie(dit('hello', 'en', False, True) == [True, 1], 'voix native lente, vraiment prononcée lentement')
    verifie(dit('hello', 'en', True, False)[0], 'accent français')
    verifie(dit('hallo', 'de', False, False)[0] is False, 'voix absente : l’appareil prend le relais')
    g.context.route('**/voix2/**', lambda r: r.abort()); g.reload(); g.wait_for_timeout(600)
    verifie(dit('hello', 'en', False, False)[0], 'déjà écoutée : disponible hors ligne')
    verifie(not err, f'aucune erreur {err[:2]}')
