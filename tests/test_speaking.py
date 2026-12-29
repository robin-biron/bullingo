"""L'oral est vraiment corrigé : une phrase juste passe, une phrase fausse est refusée."""
from playwright.sync_api import sync_playwright
from common import *

# (dit, attendu, langue, verdict : 2 juste, 1 presque, 0 faux)
CAS = [('I take the bridge', 'I take the bridge.', 'en-GB', 2), ('I take the bright', 'I take the bridge.', 'en-GB', 0),
       ('take the bridge I', 'I take the bridge.', 'en-GB', 0), ('I take bridge', 'I take the bridge.', 'en-GB', 0),
       ('I take the bridge today', 'I take the bridge.', 'en-GB', 0), ('he walk to school', 'He walks to school.', 'en-GB', 1),
       ('I am fine thank you', "I'm fine, thank you.", 'en-GB', 2), ('their house is big', 'There house is big.', 'en-GB', 2),
       ('I have 2 brothers', 'I have two brothers.', 'en-GB', 2), ('I have 3 brothers', 'I have two brothers.', 'en-GB', 0),
       ('ich mochte einen Kaffee', 'Ich möchte einen Kaffee.', 'de-DE', 1), ('der Fuß Ball', 'der Fußball', 'de-DE', 2),
       ('das Haus ist klein', 'Das Haus ist groß.', 'de-DE', 0), ('ho 2 fratelli', 'Ho due fratelli.', 'it-IT', 2),
       ('ho due sorelle', 'Ho due fratelli.', 'it-IT', 0), ('çay istiyorum', 'Kahve istiyorum.', 'tr-TR', 0),
       ('jag bor där', 'Jag bor här.', 'sv-SE', 0), ('สวัสดีครับ', 'สวัสดี\u200bครับ', 'th-TH', 2), ('ขอบคุณ', 'สวัสดี\u200bครับ', 'th-TH', 0)]

with sync_playwright() as p:
    b, err, url = chrome(p), [], serveur(fabrique(False))
    g = page(b, err, bypass_csp=True)
    # le programme est isolé dans un bloc : on expose les deux fonctions à tester
    g.route(url, lambda r: r.fulfill(content_type='text/html', body=re.sub(r'const juger =', 'const juger = window.juger =',
            re.sub(r'\braw = \(?s\)? ?=>', 'raw = window.raw = (s) =>', r.fetch().text()))))
    g.goto(url); g.wait_for_timeout(400)
    for dit, att, l, v in CAS:
        r = g.evaluate('([d,a,l])=>juger(d,[a],l,0).v', [dit, att, l])
        if r != v: verifie(False, f'« {dit} » pour « {att} » : {r} au lieu de {v}')
    verifie(True, f'{len(CAS)} cas précis')
    n, ko = g.evaluate('''()=>{let n=0,ko=[];for(const c of BLOCS)for(const u of c.units)for(const s of u.s){n++;const l=c.lang,
      t=raw(s.a[0]).replace(/[.,!?;:]/g,'').toLocaleLowerCase(l);if(juger(t,s.a,l,0).v<2)ko.push(s.a[0])}return [n,ko]}''')
    verifie(not ko, f'{n} phrases justes acceptées {ko[:3]}')
    n, ko = g.evaluate('''()=>{let n=0,ko=[];for(const c of BLOCS)for(const u of c.units)u.s.forEach((s,i)=>{const o=u.s[(i+1)%u.s.length];
      if(o===s)return;n++;if(juger(raw(o.a[0]),s.a,c.lang,0).v)ko.push(o.a[0]+' / '+s.a[0])});return [n,ko]}''')
    verifie(not ko, f'{n} phrases fausses refusées {ko[:3]}')

    # dans une vraie leçon, avec un faux micro
    g = page(b, err)
    depose(g, profiles=profil(done={'en-a1': {'0': 2}}), me='p1abc')
    g.add_init_script("""window.SpeechRecognition=undefined;window.webkitSpeechRecognition=class{start(){setTimeout(()=>{this.onstart?.();
      this.onresult?.({results:[[{transcript:window.DIT,confidence:.9}]]});this.onend?.()},20)}}""")
    lecon = lambda: g.evaluate("JSON.parse(localStorage.getItem('tablee.cours')).L")
    def dire(t): g.evaluate('t=>{DIT=t}', t); g.click('[data-a=mic]'); g.wait_for_timeout(250)
    g.goto(url); g.wait_for_timeout(600)
    g.click('.pl.now'); g.click('[data-a=start]'); g.wait_for_timeout(400)
    L = lecon(); x = L['q'][L['i']]
    juste = g.evaluate('([c,u,i])=>BLOCS.find(b=>b.id===c).units[u].s[i].a[0]', x['ref'])
    dire('banana potato'); verifie(lecon()['h'] == L['h'] and not lecon()['st'], '1re erreur corrigée sans perdre de cœur')
    dire('banana potato'); verifie(lecon()['h'] == L['h'] - 1, '2e erreur : un cœur en moins')
    g.click('[data-a=retry]'); dire('banana'); verifie(not (lecon()['st'] or {}).get('good'), 'jamais juste automatiquement')
    g.click('[data-a=retry]'); dire(juste); verifie(lecon()['st']['good'] == 1, 'la bonne phrase est acceptée')
    verifie(not err, f'aucune erreur {err[:2]}')
