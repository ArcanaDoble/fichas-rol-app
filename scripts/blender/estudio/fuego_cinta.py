# python fuego_cinta.py services/patio-de-ceniza/relieve/estudio/fuego.webp carpeta 98 1.55   (numpy y Pillow)
# Revela los fotogramas de fuego_brasero.py y los monta en una lámina de 8 x 8 que enlaza consigo misma.
import sys,glob,numpy as np
from PIL import Image
sal,ent=sys.argv[1],sys.argv[2]; W,H=192,256; N,CRUCE=64,12
fs=sorted(glob.glob(ent+'/f*.png')); print(len(fs))
P=[(0,(120,8,0)),(.10,(168,22,0)),(.26,(226,62,3)),(.45,(252,122,18)),(.66,(255,184,62)),(.84,(255,226,132)),(1,(255,246,214))]
L=[np.asarray(Image.open(f).convert('RGB').resize((W,H),Image.LANCZOS),float)/255 for f in fs]
lum=[a.max(-1)*.55+a[...,1]*.45 for a in L]; tope=np.percentile(np.stack(lum)[np.stack(lum)>.05],float(sys.argv[3]) if len(sys.argv)>3 else 97); g=float(sys.argv[4]) if len(sys.argv)>4 else 1.25
x=[np.clip((l-.035)/(tope-.035),0,1)**g for l in lum]
if len(x)>=N+4: # Los últimos se funden con los que preceden al primero.
    c=len(x)-N
    y=[x[c+i] for i in range(N)]
    for i in range(c): t=(i+1)/(c+1); y[N-c+i]=y[N-c+i]*(1-t)+x[i]*t
    x=y
o=np.zeros((H*8,W*8,4),'uint8')
for i,v in enumerate(x[:N]):
    rgb=np.stack([np.interp(v,[p for p,_ in P],[q[k] for _,q in P]) for k in range(3)],-1); a=np.clip(v*3.1,0,1)**.8; m=np.ones((H,W)); m[:2]=m[-2:]=0; m[:,:2]=m[:,-2:]=0
    o[(i//8)*H:(i//8+1)*H,(i%8)*W:(i%8+1)*W]=np.dstack([rgb,a*m*255]).astype('uint8')
Image.fromarray(o).save(sal,quality=84,method=6,exact=True)
