"""Fresno B4. Los racimos se curvan sobre los brotes y conservan la pose al orbitar."""
import sys
import random
from math import cos,sin,pi,tau
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from malla import V, Mesh, start, material, export, save

start()
bark=material('Corteza · fresno de ribera',180,(.29,.17,.1),'corteza')
leaves=[material(name,181+i,rgb,'ramas',alpha=True) for i,(name,rgb) in enumerate((
    ('Umbría',(.1,.19,.085)),('Oliva',(.27,.34,.092)),('Sol de otoño',(.48,.54,.12))))]


def vector(angle, radius, z=0):
    return V((cos(angle)*radius,sin(angle)*radius,z))


def grow(fast):
    wood=Mesh()
    crown=Mesh()
    rng=random.Random(28629)
    def jitter(a):
        return rng.uniform(-a,a)
    def limb(points,radii,n=7,caps=False,emit=True):
        phase=rng.random()*tau
        breadth=min(.986,max(.073,radii[0]*12))
        shift=rng.random()*(1-breadth)
        height=.875+rng.random()*.12
        if not emit: return
        wood.tube(points,radii,max(4,n*2//3) if fast else n,
            warp=lambda i,a:1+.076*sin(a*3+phase+i*.29)+.046*sin(a*5-.23*i)+(.045*sin(8*a+.32*i) if n>8 else 0),
            phase=phase,start=shift,width=breadth,height=height,caps=caps)

    # La sección del pie se abre hacia las raíces y se divide a dos alturas.
    path=[V(p) for p in [
        (0,0,-.006),(-.009,.003,.035),(-.025,.004,.076),(-.038,.014,.124),(-.043,.011,.169),
        (-.027,.007,.216),(.003,-.012,.269),(.018,-.015,.327),(.006,-.022,.395),
        (-.025,-.014,.465),(-.058,-.017,.568),(-.026,-.004,.653),(-.054,-.032,.72)]]
    limb(path,[.105,.091,.072,.062,.059,.064,.053,.049,.043,.039,.028,.021,.006],18)
    roots=random.Random(437)
    for i in range(10):
        a=tau*i/10+jitter(.15)
        radius=.133+.093*rng.random()
        bend=roots.uniform(-.31,.31)
        points=[path[4]+vector(a,.024),path[3]+vector(a+bend*.17,.043),
            path[2]+vector(a+bend*.39,.057),vector(a+bend*.67,.084,.037),
            vector(a+bend,radius*.68,.017),vector(a+bend*.76,radius*.88,.009),
            vector(a+bend*.33,radius,-.005)]
        limb(points,[.022,.031,.034,.024,.016,.009,.001],9)
        if not fast and i%3!=1:
            wood.tube([points[4],vector(a+bend+.19,radius*.81,.008),
                     vector(a+bend+.40,radius*.93,-.003)],[.011,.008,.001],6,
                      phase=a,start=.39,width=.106,height=.39)
    # Las cicatrices van a favor de la fibra, sin cilindros flotantes.
    for i in range(6):
        a=tau*i/6
        limb([path[j]+vector(a+.38*j,.062-.0039*j) for j in range(3,8)],
             [.004,.013,.017,.01,.002],6)
    limb([path[5],V((.069,.033,.269)),V((.101,.051,.27))],[.035,.028,.020],8,True)

    def spray(p,a,incline,size,light,emit=True):
        # Brote con nervio central, dos faldones y caída en la punta. La base
        # de la textura es el pecíolo. Nunca se cambia su normal hacia la cámara.
        side=vector(a-pi/2,1)
        along=vector(a,cos(incline),sin(incline))
        top=side.cross(along)
        roll=jitter(.66)
        side=side*cos(roll)+top*sin(roll)
        top=side.cross(along)
        w=size*(.95+jitter(.172))
        bend=.153+jitter(.048)
        kind=rng.choice(([1,1,1,3],[0,1,3,3,0],[0,0,2,2,3])[light])
        if not emit: return
        u0=(kind%2)*.5
        v0=.5 if kind<2 else 0
        # Los márgenes se miden en la lámina cuadrada de cuatro ramas.
        base=.515 if kind==0 else .478
        if kind%2: base=.475
        us=[0,.5,1] if fast else [0,.28,.5,.72,1]
        vs=[0,.52,1] if fast else [0,.25,.64,1]
        rows=[]
        for r,v in enumerate(vs):
            row=[]
            for c,u in enumerate(us):
                x=u-base
                shift=(bend*sin(v*pi)-x*x*.411*v-.09*v*v)
                q=p+side*(w*x)+along*((v-.032)*size)+top*(shift*size)
                row.append(crown.vert(q))
            rows.append(row)
        def uv(i,j):
            return u0+.004+us[i]*.492,v0+.006+vs[j]*.489
        for j in range(len(vs)-1):
            for i in range(len(us)-1):
                crown.face([rows[j][i],rows[j][i+1],rows[j+1][i+1],rows[j+1][i]],
                           [uv(i,j),uv(i+1,j),uv(i+1,j+1),uv(i,j+1)],light)

    def tuft(hub, angle, rad):
        # Dos pisos de brotes orientados hacia afuera y un ramillete superior.
        for ring,count in enumerate((8,7,5)):
            for i in range(count):
                a=tau*i/count+angle+ring*.439+jitter(.148)
                base=hub+vector(a,[.043,.032,.011][ring]*rad,rad*[0,.053,.098][ring])
                reach=(.043+(.026 if ring==0 else 0))*rad
                tip=base+vector(a,reach,(.036+.006*ring)*rad)
                side=base+vector(a-.52,reach*.74,.019*rad)
                if ring!=2:
                    limb([hub,side,tip],[.007,.004,.0012],4,emit=not fast or (ring==0 and i%2==0))
                size=(.127+jitter(.018))*rad
                incl=[-.24,.26,.81][ring]+jitter(.237)
                color=0 if ring==0 else 1 if ring==1 else 2
                spray(tip,a+.03,incl,size*(1.16 if fast else 1),color)
                # El nivel lejano conserva el sembrado y sólo omite los brotes interiores.
                spray(side,a-.84,incl+.32,size*.93,max(0,color-1 if i%3==0 else color),emit=not fast)
                if ring!=2:
                    spray(tip,a+.59,incl-.58,size*.77,color if i%2 else 0,emit=not fast)
        for j in range(4):
            spray(hub+V((0,0,.131*rad)),angle+tau*j/4,.34+jitter(.27),.105*rad,2)

    # Las dimensiones se miden como fracciones del diámetro de Flora. Centros
    # desiguales para abrir pasos de luz entre la corona y las ramas colgantes.
    boughs=[
        (.04,.319,.528,.92,6),(.84,.271,.454,.79,7),(1.49,.208,.536,.855,6),
        (2.18,.282,.543,.94,7),(2.98,.310,.418,.81,5),(3.73,.303,.554,.98,7),
        (4.52,.239,.454,.93,6),(5.12,.231,.506,.95,6),(5.67,.241,.439,.85,5),
        (.33,.196,.579,1.11,8),(1.83,.146,.612,.84,9),(2.97,.245,.565,1.05,9),
        (4.32,.20,.63,.94,9),(5.45,.197,.628,1.02,8),(2.73,.097,.654,1.09,10),
        (5.82,.081,.651,.95,10)]
    for i,(a,r,h,s,j) in enumerate(boughs):
        root=path[j]
        hub=vector(a,r,h)
        mid=root.lerp(hub,.39)+vector(a+1.57,.042,jitter(.037)-.022)
        bend=mid.lerp(hub,.53)+vector(a-1.42,.027,-.046)
        fork=bend+vector(a+.86,.098,.064)
        limb([root,root.lerp(mid,.48)+vector(a-.56,.016,.011),mid,mid.lerp(bend,.63)+vector(a,.002,.006),bend,hub,hub+vector(a,.024,.094)],
             [.031,.029,.022,.018,.013,.009,.003],9)
        limb([mid,bend.lerp(fork,.48),fork],[.016,.01,.002],6)
        tuft(hub,a,s)
    tag=' · lejos' if fast else ''
    return wood.obj('Tronco y raíces'+tag,[bark]),crown.obj('Ramilletes'+tag,leaves)

wood,crown=grow(False)
small,sprigs=grow(True)
export('fresno',[[wood],[crown],[small],[sprigs]])
for obj in (small,sprigs):
    obj.hide_render=True
    obj.hide_set(True)
save('Fresno B4',(0,0,.44),1.2)
