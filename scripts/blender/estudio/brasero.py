"""Hogar de la cripta. Ejecutar con blender -b -P scripts/blender/estudio/brasero.py."""
import sys
from pathlib import Path
from math import cos, sin, tau, pi
from random import Random

sys.path.insert(0, str(Path(__file__).parent))
import bmesh
from mathutils import Matrix
from malla import start, export, save, Mesh
from forja_lumbre import (
    V, Z, HIERRO, LATON, CARBON, LENO, RESCOLDO, arco, barra, anilla, perfil,
    radial as p, remache, metales, pulir
)

start()
mats = metales()
rng = Random(541)
m, bed, logs = Mesh(), Mesh(), Mesh()


def vaso():
    # Calota exterior e interior. El labio grueso agarra los tres cierres.
    m.lathe([(.0,.113),(.094,.114),(.166,.126),(.214,.142),(.257,.166),
             (.288,.193),(.308,.220),(.317,.244)],80,HIERRO,caps=False)
    m.lathe([(.345,.36),(.349,.391),(.348,.413),(.333,.427),(.317,.408),
             (.311,.370),(.300,.305),(.276,.241),(.226,.193),(.158,.159),
             (.0,.144)],80,HIERRO,caps=False)
    # La luz de la cama de carbón se ve sólo a través de las ranuras.
    bed.lathe([(.307,.228),(.317,.286),(.324,.34),(.323,.379),(.297,.382),
               (.24,.375),(.145,.378),(0,.372)],80,RESCOLDO,caps=False)
    m.lathe([(.345,.394),(.351,.394),(.358,.397),(.360,.404),(.355,.411),
             (.351,.412),(.351,.418),(.367,.426),(.370,.435),(.367,.444),
             (.361,.448),(.330,.448),(.318,.444),(.315,.439),(.317,.422),
             (.322,.394),(.345,.394)],96,
            [HIERRO,LATON,LATON,LATON,HIERRO,HIERRO,HIERRO,LATON,LATON,LATON,
             LATON,LATON,HIERRO,HIERRO,HIERRO,HIERRO],caps=False)
    # Tres grapas de chapa plegada, con el golpe del remachador.
    for i in range(3):
        a = pi/2 + tau*i/3
        trayectoria=[(.304,.404),(.305,.433),(.313,.449),(.331,.454),
                     (.363,.454),(.374,.447),(.378,.436),(.368,.404),
                     (.361,.390),(.353,.380)]
        perfil(m, [p(r,a,z) for r,z in trayectoria],
               [(p(1,a+pi/2),p(1,a)*cos(t)+Z*sin(t)) for t in
                (pi,pi,2.38,1.62,1.51,.79,.05,-.27,-.32,-.5)],
               [(w,.006) for w in (.021,.024,.024,.025,.026,.026,.024,.021,.017,.007)],LATON)
        remache(m,p(.342,a,.458),Z,.009,HIERRO,9)
    # Estrella a ocho puntas de la rosa del tablero, batida en facetas.
    for a in (pi/2,-pi/2):
        def abombar(x,z,extra):
            return p(.334+.22*z-1.6*x*x+extra, a, .292+z)+p(x,a+pi/2)
        for i in range(8):
            phi = i*pi/4
            r = .083 if i%2==0 else .052
            punta=abombar(r*cos(phi),r*sin(phi),.012)
            centro=abombar(0,0,.033)
            for s in (-1,1):
                raiz=abombar(.027*cos(phi+s*pi/8),.027*sin(phi+s*pi/8),.006)
                v = [centro, punta, raiz]
                if (v[1]-v[0]).cross(v[2]-v[0]).dot(p(1,a))<0:
                    v.reverse()
                m.face([m.vert(u) for u in v],[(.5,.5)]*3,LATON)
        remache(m,abombar(0,0,.032),p(1,a),.008,LATON)


def calado():
    # Pared de grosor real con dieciséis bocas de extremos redondeados.
    # Cada franja horizontal cierra al interior del vaso en ambos extremos.
    alturas=[(.244,0),(.253,0),(.255,.021),(.260,.033),(.267,.039),
             (.275,.040),(.333,.040),(.341,.039),(.349,.030),(.354,.018),
             (.356,0),(.36,0)]
    bocas=[j*tau/4+.7854+d for j in range(4) for d in (-.351,-.117,.117,.351)]
    for j,a in enumerate(bocas):
        b=bocas[(j+1)%16]+(tau if j==15 else 0)
        rows=[]
        n=8 if b-a>.37 else 3
        for z,medio in alturas:
            r=.317+.028*((z-.244)/.116)**.7
            bisel=.005 if medio>0 else 0.
            izq,der=a+medio,b-medio
            # Anverso, biseles e intradós oscuro.
            row=[p(r-.016,izq,z),p(r-.004,izq,z)]
            row += [p(r,izq+bisel+(der-izq-2*bisel)*i/n,z) for i in range(n+1)]
            row += [p(r-.004,der,z),p(r-.016,der,z)]
            rows.append([m.vert(q) for q in row])
        for ra,rb in zip(rows,rows[1:]):
            for k in range(len(ra)-1):
                m.face([ra[k],ra[k+1],rb[k+1],rb[k]],[(.5,.5)]*4,HIERRO)
    # Anclajes de las asas, a los lados del vaso.
    for a in (0,pi):
        e=p(1,a)
        for u in (-1,1):
            o=p(.347,a,.348)+p(u*.029,a+pi/2)
            barra(m,[o+e*v for v in (-.018,.013,.028,.032)],[.034,.037,.033,.027],
                  LATON,14,caps=True)
            remache(m,o+e*.031,e,.017,HIERRO)
        centro=p(.39,a,.345)
        barra(m,[centro+p(d,a+pi/2) for d in (-.053,-.046,.046,.053)],
              [.016,.022,.022,.016], LATON,14,caps=True)
        for u in (-1,1):
            remache(m,centro+p(u*.045,a+pi/2),p(u,a+pi/2),.021,LATON)
        anilla(m,p(.403,a,.264),e-Z*.17,.082,.016,HIERRO,36,9)


def pies():
    for i in range(3):
        a = pi/2 + i*tau/3
        seg=[(.184,.126),(.254,.163),(.30,.119),(.324,.037),(.349,.019)]
        trazo = arco([p(r,a,z) for r,z in seg],4)
        dirs, ancho=[],[]
        for j,c in enumerate(trazo):
            t=j/(len(trazo)-1)
            u=p(1,a+pi/2)
            v=(trazo[min(j+1,len(trazo)-1)]-trazo[max(0,j-1)]).normalized().cross(u)
            dirs.append((u,v))
            ancho.append((.023+.041*(1-t)**1.5+.011*t**7,.017+.009*(1-t)**2))
        perfil(m,trazo,dirs,ancho)
        barra(m,[c+v*.018 for c,(_,v) in zip(trazo[4:],dirs[4:])],.004,LATON,6)
        c=p(.341,a,0)
        barra(m,[c+Z*z for z in (.001,.004,.014,.021,.025)],[.042,.045,.045,.041,.030],HIERRO,16,caps=True)
        anilla(m,c+Z*.013,Z,.044,.0027,LATON,16,5)


def hogar():
    # Carbón irregular. Un mismo grano y temperatura siguen a cada trozo.
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1)
    bm.verts.index_update()
    for i in range(96):
        radio=.296*((i+.2)/96)**.5
        a=i*2.39996323
        centro=p(radio,a,.391+.017*(1.-radio/.3)+rng.uniform(-.011,.010))
        giro=Matrix.Rotation(rng.uniform(0,tau),3,'Z') @ Matrix.Rotation(rng.uniform(0,tau),3,'X')
        r=rng.uniform(.028,.052)
        h=rng.uniform(.52,.96)
        ids=[]
        for v in bm.verts:
            d=(giro@v.co)*rng.uniform(.82,1.23)
            ids.append(bed.vert(centro+V((d.x,d.y*.89,d.z*h))*r))
        semilla=rng.random()
        for f in bm.faces:
            bed.face([ids[j.index] for j in f.verts],[(.3,semilla)]*3,CARBON)
    bm.free()

    # Dos largueros hendidos y dos astillas entrecruzadas. La veta y las
    # fracturas siguen el eje de cada leño incluso al girar el cuenco.
    for i,(a,offset,largo,r,z,giro) in enumerate((
        (.69,-.107,.22,.053,.449,.041),(.81,.106,.245,.059,.451,-.028),
        (-.53,.022,.187,.041,.507,.035),(1.72,.016,.149,.032,.448,.008))):
        eje=p(1,a)
        plano=p(1,a+pi/2)
        def veta(j,t):
            return (1+.064*sin(4*t+i)+.09*cos(7*t+j*.09)+.031*sin(11*t+.61*j))*(.91 if j==0 or j==10 else 1)
        camino=[plano*(offset+.007*sin(.84*k+i))+Z*(z+giro*(k/10-.5))+eje*largo*(.2*k-1)
                for k in range(11)]
        rows=barra(logs,camino,lambda u:r*(1.15-.27*u),LENO,13,warp=veta,initial=plano)
        for sign,row in ((-1,rows[0][::-1]),(1,rows[-1])):
            for j in row:
                logs.pos[j]=tuple(V(logs.pos[j])+eje*rng.uniform(-.012,.012))
            # Las dos testas, sin los cortes longitudinales de la corteza.
            logs.face(row,[(.5+.48*cos(tau*j/13),.5+.48*sin(tau*j/13)) for j in range(13)],CARBON)


vaso()
calado()
pies()
hogar()
objetos = [m.obj('Hierro al aceite y rosa de los vientos',mats),
           bed.obj('Cama de carbón y calado',mats,False),logs.obj('Leños partidos',mats)]
pulir(objetos)
export('brasero', [[o] for o in objetos])
save('Brasero',(0,0,.254),1.07,(-.63,2.18,1.49))

