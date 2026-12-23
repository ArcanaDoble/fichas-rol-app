"""Texturas UV de los objetos de Patio de Ceniza. Cada celda ocupa 192 px."""
from pathlib import Path
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

N = 192
rng = np.random.default_rng(492)
y, x = np.mgrid[:N, :N]
atlas = Image.new('RGB', (N * 4, N * 4))

def tile(i, im):
    atlas.paste(im, (i % 4 * N, i // 4 * N))

def grain(color, strength=3, broad=5):
    noise = rng.normal(0, strength, (N, N))
    patches = Image.fromarray(rng.integers(0, 255, (16, 16), dtype=np.uint8)).resize((N, N), Image.Resampling.BICUBIC)
    noise += (np.asarray(patches, dtype=float) - 128) * broad / 80
    return np.clip(np.asarray(color)[None, None, :] + noise[:, :, None], 0, 255).astype('uint8')

def base(color, strength=3, broad=5):
    return Image.fromarray(grain(color, strength, broad))

def coin(reverse):
    mask = Image.new('L', (N, N), 45)
    d = ImageDraw.Draw(mask)
    for margin, ink, width in [(5,165,4),(13,78,2),(27,131,2)]:
        d.ellipse((margin,margin,N-margin,N-margin),outline=ink,width=width)
    for i in range(44):
        a = i * math.tau / 44
        cx, cy = 96+76*math.cos(a), 96+76*math.sin(a)
        d.ellipse((cx-1.7,cy-1.7,cx+1.7,cy+1.7),fill=154)
    if reverse:
        d.polygon([(96,44),(102,81),(139,68),(114,94),(144,108),(105,106),(96,149),(89,110),(59,126),(78,99),(49,89),(86,85)],fill=199)
        d.ellipse((89,89,103,103),fill=114)
    else:
        d.polygon([(96,151),(73,142),(59,126),(56,107),(62,88),(73,78),(72,100),(84,96),(80,79),(85,62),(99,43),(100,62),(111,77),(110,96),(120,85),(123,68),(136,91),(136,109),(128,131),(115,143)],fill=199)
        d.polygon([(96,136),(84,125),(82,114),(91,102),(95,89),(100,100),(99,112),(107,110),(112,104),(113,120),(106,132)],fill=52)
    h = np.asarray(mask.filter(ImageFilter.GaussianBlur(1.15)),dtype=float)
    dy, dx = np.gradient(h)
    rgb = grain((156,101,34),3,9).astype(float)
    rgb += ((h-45)*.39 - dx*1.35 - dy*1.8)[:,:,None] * [1,.86,.58]
    return Image.fromarray(np.uint8(np.clip(rgb,0,255)))

tile(0,coin(False));tile(1,coin(True))
edge=base((169,115,46),5,10)
d=ImageDraw.Draw(edge)
for x0 in range(0,N,6):
    d.line((x0,12,x0-2,178),fill=(112,73,31),width=2)
    d.line((x0+2,12,x0,178),fill=(218,161,72),width=1)
tile(2,edge)
cloth=grain((203,181,143),3,6).astype(float)
weave=(np.cos(x*2.0)*5+np.cos(y*1.51+np.sin(x*.07))*5+np.cos(y*.20)*3)
cloth+=weave[:,:,None]
for band in [(16,20),(24,34),(157,169),(174,177)]:
    cloth[band[0]:band[1]]*=[.66,.40,.34]
tile(3,Image.fromarray(np.uint8(np.clip(cloth,0,255))))

def spiral(paper):
    im=base((207,170,98) if paper else (202,177,133),4,8)
    d=ImageDraw.Draw(im)
    turns=5 if paper else 7
    points=[]
    for j in range(851):
        u=j/850;a=u*turns*math.tau;r=5+u*84
        points.append((96+r*math.cos(a),96+r*.99*math.sin(a)))
    d.line(points,fill=(99,64,30) if paper else (129,100,62),width=4)
    d.line([(a-1,b-2) for a,b in points],fill=(242,211,143) if paper else (230,210,170),width=2)
    d.ellipse((88,89,103,103),fill=(67,45,29))
    return im

tile(4,spiral(False))
paper=base((219,181,116),4,12);d=ImageDraw.Draw(paper)
for t in range(15):
    xx=int(rng.integers(0,192));yy=int(rng.integers(5,186))
    d.line((xx,yy,xx+int(rng.integers(5,21)),yy+1),fill=(195,150,91),width=1)
for yy in (7,11,181):
    d.line((0,yy,N,yy),fill=(176,127,74),width=2)
tile(5,paper);tile(6,spiral(True))
ribbon=base((40,112,106),3,4);d=ImageDraw.Draw(ribbon)
for yy in (8,183):
    d.line((0,yy,N,yy),fill=(166,150,91),width=3)
    for xx in range(0,N,10):d.line((xx,yy-3,xx+5,yy-3),fill=(130,158,121))
tile(7,ribbon)
wax=base((158,52,38),4,8);d=ImageDraw.Draw(wax)
d.ellipse((22,23,170,170),outline=(95,32,27),width=8)
points=[(96+(49 if i%2==0 else 17)*math.cos(i*math.pi/5-math.pi/2),96+(49 if i%2==0 else 17)*math.sin(i*math.pi/5-math.pi/2)) for i in range(10)]
d.polygon(points,fill=(119,30,26));d.line(points+[points[0]],fill=(230,102,61),width=3)
tile(8,wax);tile(9,base((155,48,32),4,6))
cork=base((164,110,63),8,9);d=ImageDraw.Draw(cork)
for i in range(1200):
    xx,yy=rng.integers(0,N,2);shade=int(rng.integers(65,155))
    d.line((xx,yy,xx+int(rng.integers(1,5)),yy+1),fill=(shade,int(shade*.70),int(shade*.44)),width=1)
tile(10,cork)
tile(11,base((206,177,121),4,5))
tile(12,base((143,24,38),1,2));tile(13,base((156,166,143),2,3))
tile(14,base((195,148,72),4,4));tile(15,base((111,66,32),5,6))
atlas.save(Path(__file__).resolve().parent/'arte/botin/materiales-3d.webp',quality=95,method=6)

