"""Version Android : boutons propres au téléphone, retour de Google, et mises à jour à distance (vrai code Java)."""
import base64, shutil
from playwright.sync_api import sync_playwright
from common import *

ANDROID = r"""(()=>{const K='tablee.';window.Android={load:k=>localStorage.getItem(K+k),save:(k,v)=>localStorage.setItem(K+k,v),canSpeak:()=>true,speak:(...a)=>{window.PARLE=a},stop(){},canListen:()=>true,
 listen:()=>{},share:t=>{window.PARTAGE=t},google:u=>{window.PARTI=u},googleRetour:()=>{const r=window.RETOUR;window.RETOUR=null;return r},ok:()=>{window.PRET=1},update:u=>{window.MAJ=u},
 post:(i,u,b)=>{window.POST=[u,b];setTimeout(()=>__http(i,200,JSON.stringify({users:[{localId:'google12345678',email:'zoe@essai.fr'}]})))},
 http:(i,m,u,b)=>setTimeout(()=>__http(i,200,'null')),seal:(t,k,a)=>'v1.'+btoa(unescape(encodeURIComponent(t))),open:()=>null}})()"""

with sync_playwright() as p:
    b, err, d = chrome(p), [], fabrique(True)
    def tel(**k):
        g = page(b, err, 390, 800, bypass_csp=True); g.add_init_script(ANDROID)
        depose(g, fam=f'{BASE}/familles/{CODE}', cle=CLE, profiles=profil(['en'], g=5), me='p1abc', **k)
        g.goto((d / 'android/assets/index.html').as_uri()); g.wait_for_timeout(700); return g
    g = tel(); verifie(g.evaluate('PRET') == 1, 'l’application signale qu’elle a bien démarré (sinon Android revient à la version d’avant)')
    verifie(g.evaluate('MAJ') == f'{BASE}/familles/{CODE}/app', 'elle cherche les mises à jour de la famille')
    va(g, 'edit'); va(g, 'sav'); clic(g, 'export'); verifie('KESKIDI1:' in g.evaluate('PARTAGE'), 'envoyer ma sauvegarde')
    clic(g, 'invite'); verifie(f'#{CODE}.{CLE}' in g.evaluate('PARTAGE'), 'partager le lien familial')
    clic(g, 'go', 'edit'); clic(g, 'protege'); clic(g, 'google'); u = g.evaluate('PARTI'); verifie(u.startswith('https://essai.web.app/?app=a'), 'Google s’ouvre dans le navigateur')
    g.evaluate("()=>{RETOUR='a'+'0'.repeat(30)+'|x.y.z';__google()}"); g.wait_for_timeout(200); verifie(not g.evaluate('window.POST'), 'un retour inattendu est ignoré')
    g.evaluate("s=>{RETOUR=s+'|x.y.z';__google()}", u.split('app=')[1]); g.wait_for_timeout(400); verifie(moi(g).get('compte', {}).get('mail') == 'zoe@essai.fr', 'retour de Google : profil protégé')
    g.evaluate("()=>document.querySelector('[data-a=go][data-v=path]')?.click()"); g.click('.pl.now'); clic(g, 'start'); g.wait_for_timeout(200); g.evaluate('__back()'); g.wait_for_timeout(150); verifie(bool(g.query_selector('[data-a=resume]')), 'bouton Retour du téléphone : la leçon est gardée')
    verifie(not err, f'aucune erreur {err[:2]}')

print(' mises à jour à distance')
t = pathlib.Path(tempfile.mkdtemp()); cle, mdp = t / 'c.p12', t / 'm.txt'
mdp.write_text('motdepasse'); run = lambda *a, **k: subprocess.run([str(x) for x in a], check=True, capture_output=True, **k)
run('keytool', '-genkeypair', '-storetype', 'PKCS12', '-keystore', cle, '-alias', 'tablee', '-keyalg', 'RSA', '-keysize', '3072', '-dname', 'CN=Essai', '-storepass', 'motdepasse')
certificat = run('openssl', 'pkcs12', '-in', cle, '-passin', f'file:{mdp}', '-nokeys').stdout
(t / 'cle.txt').write_text(''.join(l for l in run('openssl', 'x509', '-pubkey', '-noout', input=certificat).stdout.decode().splitlines() if '----' not in l))
run(sys.executable, R / 'tools/make_update.py', '50', cle, mdp, env={**os.environ, 'KESKIDI_DIST': str(d)})
run('javac', '-d', t / 'cls', R / 'android/java/fr/tablee/app/Updater.java', R / 'tests/java/fr/tablee/app/UpdaterTest.java')
sys.exit(subprocess.run(['java', '-cp', str(t / 'cls'), 'fr.tablee.app.UpdaterTest', str(d / 'update.json'), str(t / 'cle.txt')]).returncode)
