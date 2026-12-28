"""Vraie application Android dans un téléphone virtuel : installation, profil, fermeture brutale, mise à jour par-dessus.
Lancé par GitHub (il faut un téléphone branché ou un émulateur, et les deux fichiers dist/essai-1.apk et dist/essai-2.apk)."""
import html, pathlib, re, subprocess, sys, time

R = pathlib.Path(__file__).resolve().parent.parent
APP = 'fr.tablee.app'
adb = lambda *a, **k: subprocess.run(['adb', *a], capture_output=True, text=True, errors='replace', timeout=120, **k).stdout


def noeuds():
    for _ in range(4):
        adb('shell', 'uiautomator', 'dump', '/sdcard/u.xml'); x = adb('shell', 'cat', '/sdcard/u.xml')
        if '<node' in x: break
        time.sleep(1)
    return [(('CHAMP ' if 'EditText' in c else '') + html.unescape(t or d), [int(n) for n in re.findall(r'\d+', b)])
            for t, c, d, b in re.findall(r'<node[^>]*? text="([^"]*)"[^>]*? class="([^"]*)"[^>]*? content-desc="([^"]*)"[^>]*? bounds="([^"]*)"', x)]


def attend(motif, t=40):
    fin = time.time() + t
    while time.time() < fin:
        for texte, b in noeuds():
            if re.search(motif, texte) and b[2] > b[0] and b[3] > b[1]: return b
        time.sleep(1)
    photo('echec'); print([t for t, _ in noeuds() if t][:40]); print('\n'.join([l for l in adb('logcat', '-d').splitlines() if APP in l or 'FATAL' in l or 'ANR in' in l][-70:])); sys.exit(f'  RATÉ « {motif} » introuvable à l’écran')


def touche(motif):
    b = attend(motif); adb('shell', 'input', 'tap', str((b[0] + b[2]) // 2), str((b[1] + b[3]) // 2)); time.sleep(1.2)


def photo(n):
    (R / 'dist' / f'ecran-{n}.png').write_bytes(subprocess.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True).stdout)


def installe(f):
    r = subprocess.run(['adb', 'install', '-r', str(R / 'dist' / f)], capture_output=True, text=True); print('  ', (r.stdout + r.stderr).strip().splitlines()[-1])
    if r.returncode: sys.exit('  RATÉ installation de ' + f)
    time.sleep(6)  # Android finit de ranger la nouvelle version, et ferme l'application ouverte trop tôt


ouvre = lambda: (adb('shell', 'am', 'start', '-W', '-n', f'{APP}/.MainActivity'), time.sleep(3))
ok = lambda t: print('  ok   ' + t, flush=True)
adb('shell', 'settings', 'put', 'secure', 'show_ime_with_hard_keyboard', '0'); adb('logcat', '-c')
adb('shell', 'settings', 'put', 'global', 'hide_error_dialogs', '1')  # le lanceur du téléphone virtuel est parfois lent : son message ne doit pas cacher l'application
time.sleep(20)
installe('essai-1.apk'); ouvre(); attend('crée mon profil'); photo('1-accueil'); ok('l’application s’installe et s’ouvre')
touche('crée mon profil'); touche('^CHAMP')
adb('shell', 'input', 'text', 'Zoe'); time.sleep(1); adb('shell', 'input', 'keyevent', '66'); time.sleep(1.5)
touche('Anglais'); touche('^Continuer'); touche('Niveau A1'); touche('^Commencer'); attend('Leçons'); photo('2-chemin'); ok('un profil se crée')
adb('shell', 'am', 'force-stop', APP); ouvre(); attend('Leçons'); ok('fermée brutalement : le profil est toujours là')
for tour, f in enumerate(['essai-2.apk'] + ['essai-2.apk'] * 3):  # la même version réinstallée passe par le même chemin qu'une mise à jour
    installe(f); ouvre(); attend('Leçons')
    if not tour: photo('3-apres-mise-a-jour')
    time.sleep(3); attend('Leçons', 5)  # toujours ouverte un peu plus tard
ok('mise à jour installée par-dessus : le profil est toujours là, et l’application reste ouverte')
journal = adb('logcat', '-d')
if APP in '\n'.join(l for l in journal.splitlines() if ' E AndroidRuntime' in l): sys.exit('  RATÉ : l’application a planté')
if 'ANR in ' + APP in journal: sys.exit('  RATÉ : l’application s’est bloquée')
ok('aucun plantage, aucun blocage')
