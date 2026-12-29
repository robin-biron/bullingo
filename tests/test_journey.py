"""Un robot joue des leçons entières dans la version Android : 8 leçons et un test, dans chaque langue."""
import random
from playwright.sync_api import sync_playwright
from common import *

errs = []
AND='''(()=>{const K='nat.';window.Android={load:k=>localStorage.getItem(K+k),save:(k,v)=>localStorage.setItem(K+k,v),canSpeak:()=>true,speak:(t,l,r)=>{window.said=[t,l,r]},canListen:()=>true,listen:l=>{setTimeout(()=>{__mic('start');const L=JSON.parse(localStorage.getItem('nat.cours')).L,x=L.q[L.i],c=BLOCS.find(c=>c.id===x.ref[0]);__mic('result',[c.units[x.ref[1]].s[x.ref[2]].a[0]])},1)},http:(id,m,u,b)=>{fetch(u,m==='PUT'?{method:m,body:b}:{}).then(async r=>__http(id,r.status,await r.text())).catch(()=>__http(id,0,'null'))},share:t=>{window.shared=t},seal:(t,k,a)=>'v1.'+btoa(unescape(encodeURIComponent(k+'\\u0001'+a+'\\u0001'+t))),open:(e,k,a)=>{try{const [x,y,...z]=decodeURIComponent(escape(atob(e.slice(3)))).split('\\u0001');return x===k&&y===a?z.join(''):null}catch{return null}}};const s=window.setTimeout;window.setTimeout=(f,t,...z)=>s(f,t===250?0:t,...z)})()'''
STEP='''(mode)=>{const L=JSON.parse(localStorage.getItem('nat.cours'))?.L;if(!document.querySelector('.les')||!L)return 'FIN';const c=a=>document.querySelector('[data-a="'+a+'"]'),x=L.q[L.i];
 const norm=s=>/[\\u0e00-\\u0e7f]/.test(s)?s.replace(/\\u200b/g,''):s.toLowerCase().normalize('NFD').replace(/\\p{M}/gu,'').replace(/ı/g,'i');const cl=t=>t.replace(/^[«"(]+|[.,!?;:»")]+$/g,'');
 if(c('cont')){c('cont').click();return 'suite'}if(c('retry')&&document.querySelector('.ft.ko')){c('retry').click();return 'retente'}
 if(x.k==='match'){for(const w of x.l){[...document.querySelectorAll('.o')].find(o=>o.dataset.v==='a|'+w.a&&!o.disabled)?.click();[...document.querySelectorAll('.o')].find(o=>o.dataset.v==='b|'+w.a&&!o.disabled)?.click()}return document.querySelector('.ft.ok')?'ok match':'KO match '+JSON.stringify(x)}
 const S=x.ref&&BLOCS.find(b=>b.id===x.ref[0]).units[x.ref[1]].s[x.ref[2]];
 if(mode==='faux'){if(x.opts){const i=x.opts.findIndex(o=>(o.b??o)!==x.ans);document.querySelectorAll('.o')[i].click()}else if(x.pick){document.querySelector('.pool .t').click()}else if('v' in x){const t=document.querySelector('#ty');t.value='zz';t.dispatchEvent(new Event('input',{bubbles:true}))}else mode='';if(mode){c('check')?.click();return document.querySelector('.ft.ko')?'faux':'KO pas faux '+x.k}}
 if(x.opts){document.querySelectorAll('.o')[x.opts.findIndex(o=>(o.b??o)===x.ans)].click();c('check')?.click()}
 else if(x.pick){const need=(x.dir==='f'?S.b[0]:S.a[0]).split(/[\\s\\u200b]+/).map(cl).filter(Boolean),u=[];for(const w of need){const i=x.tiles.findIndex((t,j)=>!u.includes(j)&&norm(t)===norm(w));if(i<0)return 'KO tuile '+w+' '+JSON.stringify(x);u.push(i);document.querySelectorAll('.pool .t')[i].click()}c('check')?.click()}
 else if('v' in x){const t=document.querySelector('#ty');t.value=S.a[0];t.dispatchEvent(new Event('input',{bubbles:true}));c('check')?.click()}
 else{c('mic').click();return 'mic'}
 return document.querySelector('.ft.ok')?'ok '+x.k:'KO '+x.k+' '+JSON.stringify(x)}'''
def play(g,faux=0,limit=400):
    kinds={};ko=0
    for i in range(limit):
        r=g.evaluate(STEP,'faux' if faux>0 else '')
        if r=='FIN':return kinds
        if r in('faux',):faux-=1
        if r=='mic':g.wait_for_timeout(8)
        if r.startswith('KO'):print(r[:300]);ko+=1
        if ko>3:return kinds
        kinds[r.split()[0]+' '+(r.split()+[''])[1]]=kinds.get(r.split()[0]+' '+(r.split()+[''])[1],0)+1
    print('LIMITE',kinds,errs[-2:],g.evaluate("(()=>{const L=JSON.parse(localStorage.getItem('nat.cours')).L;return JSON.stringify([L.i,L.st,L.q[L.i]])})()"));return kinds


with sync_playwright() as p:
    b, dist, total = chrome(p), fabrique(False), 0
    for l in ('en', 'sv', 'it', 'tr', 'th', 'de'):
        niveau = random.choice(['a1', 'a2', 'b1', 'b2', 'c1'])
        g = b.new_context(viewport={'width': 360, 'height': 740}, bypass_csp=True).new_page()
        g.on('pageerror', lambda e: errs.append(str(e)[:300]))
        g.add_init_script(AND)
        depose(g, 'nat.', profiles=profil([l], start={l: l + '-c1'}, cran={l: 50}, done={f'{l}-{x}': {str(u): 10 for u in range(40)} for x in ('a1', 'a2', 'b1', 'b2', 'c1')}), me='p1abc')
        g.goto((dist / 'android/assets/index.html').as_uri()); g.wait_for_timeout(300)
        g.click(f'[data-v={l}-{niveau}]')
        for sorte in range(8):
            u = random.randrange(30)
            g.evaluate(f"()=>document.querySelector('[data-v=\"les,{u},{sorte}\"]').click()"); g.click('[data-a=start]')
            r = play(g)
            if not r or any(k.startswith('KO') for k in r) or g.query_selector('.les'): verifie(False, f'{l}-{niveau}, thème {u}, leçon {sorte} : {r}')
            g.evaluate("()=>document.querySelector('[data-a=chest]')?.click()"); g.click('[data-a=go][data-v=path]'); total += 1
        if not g.query_selector('[data-a=exam]'): g.click(f'[data-v={l}-{niveau}]')
        g.click('[data-a=exam]'); play(g); h = g.inner_text('h1')
        if 'ouvert' not in h and 'terminé' not in h: verifie(False, f'test {l}-{niveau} : {h}')
        g.context.close(); print(f'  ok   {l} : 8 leçons et le test du niveau {niveau.upper()}')
    verifie(not errs, f'{total} leçons jouées sans erreur {errs[:2]}')
