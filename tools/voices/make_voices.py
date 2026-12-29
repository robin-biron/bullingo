# Makes the voices of Keskidi: python3 make_voices.py <output>
# Three packs per theme: -n native, -l slow native, -f French accent. Resumes where it stopped.
# Voices: Supertonic 3 (en, de, French accent), Paradee (th), Piper (sv, it, tr). Models: see README.md.
import sys,os,struct,json,time,io,re,types
from multiprocessing import Pool
ICI=os.path.dirname(os.path.abspath(__file__));MOD=os.environ.get('VOICE_MODELS',ICI+'/models')
OUT=sys.argv[1] if len(sys.argv)>1 else 'voix2';os.makedirs(OUT,exist_ok=True)
D=json.load(open(ICI+'/texts.json'));thb=json.load(open(ICI+'/thai_word_breaks.json'));SUP=PAR=None
def sup(t,l,sid,v,pas=8):
    global SUP
    import numpy as np,sherpa_onnx as so
    if SUP is None:
        U=MOD+'/sherpa-onnx-supertonic-3-tts-int8-2026-05-11/'
        SUP=so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(num_threads=1,supertonic=so.OfflineTtsSupertonicModelConfig(duration_predictor=U+'duration_predictor.int8.onnx',text_encoder=U+'text_encoder.int8.onnx',vector_estimator=U+'vector_estimator.int8.onnx',vocoder=U+'vocoder.int8.onnx',tts_json=U+'tts.json',unicode_indexer=U+'unicode_indexer.bin',voice_style=U+'voice.bin'))))
    g=so.GenerationConfig();g.sid=sid;g.speed=v;g.num_steps=pas;g.extra={'lang':l};a=SUP.generate(t if t[-1] in '.!?' else t+'.',g);return np.array(a.samples,np.float32),44100
def par(t,v):
    global PAR
    import numpy as np
    if PAR is None:
        from pythaitts.pretrained.makham.paradee_tts import MakHamTTSParadee as M
        PAR=M(intra_op_threads=1)
    PAR.speed=v;return np.array(PAR.generate(t),np.float32).ravel(),24000
def propre(a,sr):
    import numpy as np
    i=np.where(abs(a)>.01)[0]
    if not len(i):raise ValueError('silence')
    a=a[max(0,i[0]-int(.04*sr)):i[-1]+int(.12*sr)].copy();a-=a.mean();n=int(.012*sr);a[:n]*=np.linspace(0,1,n);m=int(.05*sr);a[-m:]*=np.linspace(1,0,m)
    return a*min(.09/np.sqrt((a**2).mean()),.9/abs(a).max())
def opus(a,sr):
    import soxr,soundfile as sf,numpy as np
    b=io.BytesIO();sf.write(b,np.clip(soxr.resample(a,sr,48000),-1,1),48000,format='OGG',subtype='OPUS',compression_level=.9);return b.getvalue()
def fait(x):
    import synth as S
    id,l,textes,k=x;n=f'{OUT}/{id}-{k}.bin'
    if os.path.exists(n):return 0
    idx={};b=b''
    for t in textes:
        if t in idx:continue
        try:
            if k=='f':a,sr=sup(S.fr_mots(l,t,thb.get(t,t)),'fr',5,.95,5)
            elif l=='en':a,sr=sup(t,l,5,1 if k=='n' else .8)
            elif l=='de':a,sr=sup(t,l,3,1 if k=='n' else .8)
            elif l=='th':a,sr=par(t,1 if k=='n' else .75)
            else:a,sr=S.rend(l,S.ipa(l,t),1.03 if k=='n' else 1.4)
            m=opus(propre(a,sr),sr)
        except Exception as e:print('NO VOICE',id,k,t,repr(e)[:80],flush=True);continue
        idx[t]=[len(b),len(m)];b+=m
    j=json.dumps(idx,ensure_ascii=False,separators=(',',':')).encode();open(n+'.t','wb').write(struct.pack('>I',len(j))+j+b);os.rename(n+'.t',n);return len(b)
if __name__=='__main__':
    J=[(f"{c['id']}-{i}",c['l'],u,k) for c in D for i,u in enumerate(c['u']) for k in 'nlf'];t0=time.time();o=0
    J.sort(key=lambda x:(x[3]=='f',['a1','a2','b1','b2','c1'].index(x[0].split('-')[1]),'nlf'.index(x[3]),x[1]))
    with Pool(2) as p:
        for i,r in enumerate(p.imap(fait,J)):
            o+=r
            if i%20==0 or i==len(J)-1:print(f'{i+1}/{len(J)} {J[i][0]}-{J[i][3]} {o/1e6:.1f} MB {time.time()-t0:.0f} s',flush=True)
    print('DONE',len(os.listdir(OUT)))
