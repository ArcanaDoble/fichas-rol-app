"""Renderiza el soporte de la reserva con cuero de la bolsa y un cerco de latón."""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import distance_transform_edt, gaussian_filter

root = Path(__file__).resolve().parent / "arte"
scale = 4
size = (104 * scale, 78 * scale)
width, height = size
y, x = np.indices((height, width)) / scale
rng = np.random.default_rng(217)
# El escudo yace sobre la mesa. El canto inferior se ve por debajo del cerco.
knots = np.array([(11,18),(30,14),(52,8),(74,14),(93,18),(90,33),(83,44),
                  (69,55),(52,65),(35,55),(21,44),(14,33)],dtype=float)
outline = []
for i in range(len(knots)):
    a, b, c, d = [knots[(i+j) % len(knots)] for j in (-1,0,1,2)]
    for t in np.linspace(0,1,20,endpoint=False):
        v = .5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3)
        outline.append(tuple(v*scale))
mask = Image.new("L",size)
ImageDraw.Draw(mask).polygon(outline,fill=255)
inside = np.array(mask)>0
dist = distance_transform_edt(inside)/scale
# Relieve del borde enrollado, canal de costura y lecho hundido.
elev = np.interp(dist,[0,.8,1.8,2.6,3.3,4.8,5.8,7,8.2,11,15,26],
                      [0,1.6,2.2,1.8,2,1.2,1.4,.9,-.3,-1.8,-2.2,-2.2])
leather = Image.open(root/'botin/bolsa-forro.webp').convert('RGB').crop((155,34,600,116))
hide = np.array(leather.resize(size,Image.Resampling.LANCZOS),dtype=float)
grain = rng.normal(0,1.8,inside.shape)
metal = dist<5.6
patina = gaussian_filter(rng.normal(size=inside.shape),scale*1.25)*70
base = np.where(metal[...,None],np.array([150,116,69])+patina[...,None],hide*.67+[13,8,6])
base += grain[...,None]
# El hilo sigue el perfil del escudo y queda parcialmente hundido en el cuero.
stitch = np.zeros(inside.shape,dtype=bool)
for i in range(0,len(outline),9):
    ax,ay=np.array(outline[i])/scale
    bx,by=np.array(outline[(i+3)%len(outline)])/scale
    ax,bx=(ax-52)*.82+52,(bx-52)*.82+52
    ay,by=(ay-35)*.78+35,(by-35)*.78+35
    dx,dy=bx-ax,by-ay
    t=np.clip(((x-ax)*dx+(y-ay)*dy)/max(.01,dx*dx+dy*dy),0,1)
    stitch |= (x-ax-t*dx)**2+(y-ay-t*dy)**2<.30
base[stitch]=[143,104,66]
elev[stitch]+=.34
for cx,cy in [(17,20),(52,11),(87,20),(52,60)]:
    r=np.hypot(x-cx,(y-cy)*1.14)
    pin=r<1.65
    elev+=np.where(pin,np.sqrt(np.maximum(0,1-(r/1.65)**2))*1.45,0)
    base[pin]=[180,143,84]
gy,gx=np.gradient(elev*scale)
norm=np.sqrt(1+gx*gx+gy*gy)
light=np.clip((.50*gx+.65*gy+.72)/norm,0,1.15)
spec=np.maximum(0,(gx*.30+gy*.45+.84)/norm)**18
rgb=np.clip(base*(.53+.66*light[...,None])+spec[...,None]*np.where(metal,56,6)[...,None],0,255).astype('uint8')
face=Image.fromarray(rgb).convert('RGBA');face.putalpha(mask)
out=Image.new('RGBA',size)
shadow=Image.new('RGBA',size,(7,6,4));shadow.putalpha(mask.filter(ImageFilter.GaussianBlur(2*scale)).point(lambda v:v*.61))
out.alpha_composite(shadow,(scale*2,scale*6))
for depth in range(5,0,-1):
    edge=Image.new('RGBA',size,(51+depth*2,35+depth,21));edge.putalpha(mask)
    out.alpha_composite(edge,(0,depth*scale))
out.alpha_composite(face)
out.save(root/'escudo-reserva.webp',lossless=True,method=6)
