"""Chaque écran, sur chaque taille (ou une seule : test_ui_screens.py 390) : rien ne dépasse, rien n'est coupé, chaque bouton est assez grand, atteignable et nommé."""
from playwright.sync_api import sync_playwright
from common import *
from services import *

TAILLES = [('petit téléphone', 320, 568), ('téléphone', 390, 844), ('téléphone couché', 844, 390), ('tablette', 768, 1024), ('ordinateur', 1440, 900)]
EXAMEN = r"""()=>{
  const ko=[],w=innerWidth,nom=e=>(e.dataset?.a||e.id||e.className||e.tagName)+' « '+(e.innerText||e.getAttribute('aria-label')||'').trim().slice(0,30).replace(/\n/g,' ')+' »';
  if(document.documentElement.scrollWidth>w+1)ko.push('la page dépasse en largeur : '+document.documentElement.scrollWidth+' > '+w);
  const racine=document.querySelector('.sheet')||document.querySelector('.fen')||document.body;
  for(const e of racine.querySelectorAll('button,a[href],input,textarea')){
    let r=e.getBoundingClientRect();if(!r.width||!r.height||getComputedStyle(e).visibility==='hidden'||e.closest('[hidden]'))continue;
    if(r.left<-1||r.right>w+1)ko.push('dépasse sur le côté : '+nom(e));
    if(e.tagName==='BUTTON'&&(r.height<36||r.width<36))ko.push('trop petit ('+Math.round(r.width)+'×'+Math.round(r.height)+') : '+nom(e));
    if(e.scrollWidth>e.clientWidth+2&&e.tagName==='BUTTON'&&getComputedStyle(e).overflow!=='visible')ko.push('texte coupé : '+nom(e));
    if(!(e.innerText||'').trim()&&!e.getAttribute('aria-label')&&!e.placeholder&&!e.labels?.length&&!e.closest('[aria-hidden=true]'))ko.push('sans nom : '+nom(e));
    for(const d of e.querySelectorAll('svg')){const q=d.getBoundingClientRect();if(q.width&&getComputedStyle(d).visibility!=='hidden'&&(q.left<r.left-2||q.right>r.right+2))ko.push('dessin qui dépasse du bouton : '+nom(e))}
    if(e.disabled||e.tagName!=='BUTTON')continue;
    e.scrollIntoView({block:'center',inline:'center',behavior:'instant'});r=e.getBoundingClientRect();
    const t=document.elementFromPoint(Math.min(w-1,r.left+r.width/2),Math.min(innerHeight-1,Math.max(0,r.top+r.height/2)));
    if(!t||!(e.contains(t)||t.contains(e)&&t.closest('button')===e))ko.push('caché derrière « '+(t?nom(t):'rien')+' » : '+nom(e));
  }
  for(const e of racine.querySelectorAll('h1,h2,h3,p,label,small,b,span')){const r=e.getBoundingClientRect();if(r.width&&(e.innerText||'').trim()&&(r.right>w+2||r.left<-2)&&!e.closest('[style*=clip-path]')&&!(getComputedStyle(e).clipPath||'none').startsWith('inset'))ko.push('texte hors de l’écran : '+nom(e))}
  scrollTo(0,0);return [...new Set(ko)]}"""
LONG = 'Maximilienne-Alexandrine'
PR = {**profil(['en', 'de', 'th'], name=LONG, g=12345, s=99, start={'en': 'en-a1', 'de': 'de-c1', 'th': 'th-b2'},
              done={'en-a1': {str(i): 8 for i in range(30)}, 'th-b2': {'0': 8}, 'de-c1': {'0': 2}}, cran={'en': 50, 'de': 50, 'th': 50}, miss=['en-a1:0:1', 'th-b2:0:1']),
      'p2abc': {**profil(['it'])['p1abc'], 'name': 'Jean-Baptiste Emmanuel D.', 'g': 4000, 'compte': {'mail': 'jean-baptiste.emmanuel@une-adresse-longue.fr', 'uid': 'uid123456789', 't': 1}}}

with sync_playwright() as p:
    s, err, rates, vus = Services(), [], [], 0
    b = chrome(p, s.options_chrome())
    seul, famille = serveur(fabrique(False)), serveur(fabrique(True))
    for nom, w, h in [t for t in TAILLES if not sys.argv[1:] or str(t[1]) in sys.argv[1:]]:
        for theme in (['light', 'dark'] if w == 390 else ['light']):
            def ouvre(url=famille, **k):
                g = page(b, err, largeur=w, hauteur=h, color_scheme=theme, ignore_https_errors=True, has_touch=w < 1000)
                g.add_init_script(MICRO); g.route('**/google.js', lambda r: r.fulfill(content_type='text/javascript', body='window.GOOGLE=async()=>({})'))
                if k: s.vide(); depose(g, **k)
                g.goto(url); g.wait_for_timeout(350); return g

            def regarde(g, ecran):
                global vus
                g.wait_for_timeout(120); vus += 1
                for x in g.evaluate(EXAMEN): rates.append(f'{nom}{" sombre" if theme == "dark" else ""}, {ecran} : {x}')
            g = ouvre(); regarde(g, 'lien familial'); g = ouvre(famille + '?app=a' + '0' * 24); regarde(g, 'retour Android')
            g = ouvre(seul); regarde(g, 'accueil'); clic(g, 'new'); regarde(g, 'prénom'); g.fill('#nm', LONG); g.click('#wn'); clic(g, 'wlang', 'en'); regarde(g, 'langues'); g.click('#wn'); regarde(g, 'niveaux'); clic(g, 'wback'); clic(g, 'wback'); clic(g, 'wback'); clic(g, 'go', 'sav'); regarde(g, 'restaurer')
            F = dict(fam=f'{BASE}/familles/{CODE}', cle=CLE, profiles=PR, me='p1abc')
            g = ouvre(**F); regarde(g, 'chemin')
            for l in ('de', 'th', 'en'): clic(g, 'track', l); regarde(g, 'chemin ' + l)
            clic(g, 'sheet', 'theme,1'); regarde(g, 'fiche thème'); g.keyboard.press('Escape'); clic(g, 'sheet', 'les,1,2'); regarde(g, 'fiche leçon'); g.keyboard.press('Escape')
            clic(g, 'sheet', 'nrj'); regarde(g, 'énergie'); g.keyboard.press('Escape')
            for v in ('rev', 'rank', 'edit'): va(g, v); regarde(g, v)
            clic(g, 'sheet', 'snd'); regarde(g, 'sons'); g.keyboard.press('Escape'); clic(g, 'protege'); regarde(g, 'protéger'); clic(g, 'go', 'path'); va(g, 'edit'); va(g, 'sav'); regarde(g, 'sauvegarde'); clic(g, 'go', 'edit'); clic(g, 'who'); regarde(g, 'joueurs'); clic(g, 'pick', 'p2abc'); regarde(g, 'mot de passe')
            faits = set()
            for l, u, sorte in [('en', 1, k) for k in range(8)] + [('th', 0, 2), ('th', 0, 3), ('de', 0, 1), ('de', 0, 0)]:
                g = ouvre(**F); clic(g, 'track', l)
                if g.query_selector('.sheet'): g.keyboard.press('Escape')
                n0 = {'en': 'en-a1', 'th': 'th-b2', 'de': 'de-c1'}[l]; clic(g, 'lev', n0); clic(g, 'sheet', f'les,{u},{sorte}'); clic(g, 'start'); g.wait_for_timeout(120)
                for _ in range(26):
                    if not lecon(g) or not g.query_selector('.les'): break
                    k = l + exercice(g)['k'] + (exercice(g).get('dir') or '')
                    if g.query_selector('#cont') or k in faits or lecon(g)['h'] < 2:
                        g.click('#cont') if g.query_selector('#cont') else repond(g); continue
                    faits.add(k); regarde(g, 'exercice ' + k)
                    if k[2:] == 'match': repond(g); continue
                    clic(g, 'hint') if g.query_selector('[data-a=hint]') else None; regarde(g, 'aide ' + k)
                    repond(g, False)
                    if k[2:] in ('speak', 'say'): regarde(g, 'oral corrigé ' + k); repond(g, False)
                    regarde(g, 'erreur ' + k); clic(g, 'reveal'); regarde(g, 'réponse ' + k)
                g.context.close()
            g = ouvre(**F); clic(g, 'lev', 'en-a1'); clic(g, 'sheet', 'les,2,0'); clic(g, 'start'); g.wait_for_timeout(100); finit(g); regarde(g, 'coffre'); clic(g, 'chest'); g.wait_for_timeout(500); regarde(g, 'coffre ouvert')
            for c in b.contexts: c.close()
        print(f'  ...  {nom} ({w}×{h})')
    for x in list(dict.fromkeys(rates))[:40]: print('  RATÉ ' + x)
    verifie(not rates, f'{vus} écrans vérifiés, {len(rates)} défauts')
    ignorer = [x for x in err if 'net::' not in x and 'Failed to load' not in x]
    verifie(not ignorer, f'aucune erreur {ignorer[:2]}')
