import os,json,re,unicodedata,numpy as np,onnxruntime as ort,espeakng_loader
from phonemizer.backend.espeak.wrapper import EspeakWrapper
EspeakWrapper.set_library(espeakng_loader.get_library_path());EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
from phonemizer.backend import EspeakBackend
ICI=os.path.dirname(os.path.abspath(__file__));MOD=os.environ.get('VOICE_MODELS',ICI+'/models')
V={'en':('vits-piper-en_GB-alba-medium','en_GB-alba-medium'),'sv':('vits-piper-sv_SE-nst-medium','sv_SE-nst-medium'),'it':('vits-piper-it_IT-paola-medium','it_IT-paola-medium'),'tr':('vits-piper-tr_TR-fahrettin-medium','tr_TR-fahrettin-medium'),'de':('vits-piper-de_DE-thorsten-medium','de_DE-thorsten-medium'),'fr':('vits-piper-fr_FR-siwis-medium','fr_FR-siwis-medium')}
so=ort.SessionOptions();so.intra_op_num_threads=1
S={};B={}
def voix(l):
    if l not in S:
        d,n=V[l];c=json.load(open(f'{MOD}/{d}/{n}.onnx.json'));S[l]=(ort.InferenceSession(f'{MOD}/{d}/{n}.onnx',so),c)
    return S[l]
import logging;logging.getLogger('phonemizer').setLevel(logging.ERROR)
def ipa(l,t):
    if l not in B:B[l]=EspeakBackend({'en':'en-gb-x-rp','fr':'fr-fr'}.get(l,l),preserve_punctuation=True,with_stress=True,language_switch='remove-flags')
    return B[l].phonemize([t],strip=True)[0]
def rend(l,ph,vit=1.03,bruit=.45):
    s,c=voix(l);m=c['phoneme_id_map'];ids=[*m['^'],*m['_']]
    for ch in unicodedata.normalize('NFD',ph):
        if ch in m:ids+=[*m[ch],*m['_']]
    ids+=m['$'];a=s.run(None,{'input':np.array([ids],dtype=np.int64),'input_lengths':np.array([len(ids)],dtype=np.int64),'scales':np.array([bruit,vit,.6],dtype=np.float32)})[0].squeeze()
    return a,c['audio']['sample_rate']
TH=None
PR=json.load(open(ICI+'/thai_readings.json'))
def fr_ipa(l,t,brut=None):
    if l=='th':
        o=[]
        for w in brut.replace('\u200b',' ').split():
            x=PR.get(re.sub(r'[.,!?;:]','',w),'');x=re.sub('[ˋˆˊˇ]','',x);x=unicodedata.normalize('NFC',unicodedata.normalize('NFD',x).replace('̄',''))
            x=re.sub(r'([kpt])h',r'\1',x)
            for a,b in [('tch','tʃ'),('tj','tʃ'),('ng','ŋ'),('eu','ø'),('oe','œ'),('ou','u'),('é','e'),('ê','ɛ'),('è','ɛ'),('y','j'),('r','ʁ'),('h',''),('-','')]:x=x.replace(a,b)
            o.append(re.sub(r'^ŋ','n',x))
        return ' '.join(o)+'.'
    p=unicodedata.normalize('NFD',ipa(l,t))
    for a,b in COM[:5]+R[l]+[('ʁʁ','ʁ')]:p=p.replace(a,b)
    return p
def fini(a,sr):
    a=a.astype(np.float32);k=np.where(np.abs(a)>.012*max(np.abs(a).max(),.05))[0]
    if len(k):a=a[max(0,k[0]-int(.04*sr)):k[-1]+int(.09*sr)]
    return a*(.8/max(1e-4,np.abs(a).max()))

# same accent, spelled the French way for the Hugo voice (it reads text, not sounds)
def fr_mots(l,t,brut=None):
    if l=='th':p=fr_ipa(l,t,brut)
    else:p=fr_ipa(l,t)
    p=unicodedata.normalize('NFC',re.sub('[ˈˌː̃]','',p)).replace('ɡ','g').replace('ç','ʃ').replace('ŋg','ŋ')
    Vo='aɛeioɔuyøœəɪʊ';o=[]
    for w in re.findall(r"[^\s.,!?;:…—-]+|[.,!?;:…]",p):
        if w in '.,!?;:…':o.append(w if w!='…' else '.');continue
        r='';i=0
        while i<len(w):
            c=w[i];d=w[i:i+2];av=w[i-1] if i else '';ap=w[i+1] if i+1<len(w) else '';ap2=w[i+2] if i+2<len(w) else ''
            if d=='tʃ':r+='tch';i+=2;continue
            if d=='dʒ':r+='dj';i+=2;continue
            if c=='j':r+='y' if ap and ap in Vo else 'ï' if av and av in 'aɛeoɔ' else 'ill' if ap else 'ille' if av and av in 'uœø' else 'i'
            elif c=='w':r+='w' if ap and ap in Vo else 'ou'
            elif c=='g':r+='gu' if ap and ap in 'ɛeiyøœə' else 'g'
            elif c=='s':r+='ss' if av and av in Vo and ap and ap in Vo else 's'
            elif c in 'nm':r+=c*2 if av and av in Vo and not(ap and ap in Vo) else c
            elif c=='ɛ':r+='e' if ap=='j' else 'è'
            else:r+={'e':'é','o':'ô','ɔ':'o','u':'ou','y':'u','ø':'eu','œ':'eu','ə':'e','ʃ':'ch','ʒ':'j','ʁ':'r','ŋ':'ng','ɲ':'gn','ʎ':'li','c':'k','ɟ':'gu','ʔ':'','ɪ':'i','ʊ':'ou','β':'v'}.get(c,c)
            i+=1
        if w[-1]=='g':r+='ue'
        elif w[-1]=='s':r+='se' if len(w)>1 and w[-2] in Vo+'jw' else 'e'
        elif w[-1] in 'dtpznmbv':r+='e'
        r=re.sub('(ch|tch|dj)$',r'\1e',r);o.append(r)
    r=re.sub(r' ([.,])',r'\1',' '.join(o)).strip()
    return (r[:1].upper()+r[1:]+('' if r[-1:] in '.!?' else '.'))
