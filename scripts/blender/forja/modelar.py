"""Tres formas de presentar la Forja. Sólo maqueta local, sin dependencia de una sala.
Blender 4.5 en segundo plano. Los perfiles se trazan sobre los pigmentos de la lámina.
Unidades de cada modelo en el archivo VEL1: una unidad de anchura. Z hacia arriba.
"""
import json
import sys
import struct
from math import cos, sin, tau, pi, exp, sqrt, radians
from pathlib import Path
import bpy
from mathutils import Matrix, Vector as V
from mathutils.geometry import tessellate_polygon

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / 'estudio'))
from malla import Mesh, start, packed, material, LIB

scene = start()
ART = LIB / 'forja'
# Materiales agrupados por nombre, para compartir tubos y molduras entre las tres tallas.
swatches = [('Gaveta', 'forja/gaveta', (.27,.14,.052), 0, .74),
            ('Esmalte', 'forja/astrolabio', (.025,.11,.08), .26, .53),
            ('Zorro', 'forja/bandolera', (.3,.05,.024), 0, .69),
            ('Forro', 'forja/forro', (.16,.033,.02), 0, .84),
            ('Nogal', None,(.14,.043,.013), 0, .72),
            ('Latón', None,(.64,.35,.095), .72, .35),
            ('Luz de oro', None,(.96,.68,.29), .73, .25),
            ('Pátina', None,(.21,.094,.035), .63, .49),
            ('Cordobán', None,(.174,.037,.015), 0, .68),
            ('Lino', None,(.71,.41,.13), 0, .9),
            ('Vidrio', None,(.341,.64,.65), .3, .15),
            ('Tinta', None,(.045,.013,.008), 0, .82),
            ('Ámbar', None,(.87,.32,.022), .13, .17),
            ('Antídoto', None,(.044,.31,.23), .22, .18),
            ('Corcho', 'peltre',(.4,.21,.07), 0, .91),
            ('Etiqueta', None,(.79,.56,.27), 0, .88),
            ('Ebonita', None,(.013,.028,.024), .15, .55)]
mats = [material(n, i, rgb, pigment, metal, rough) for i,(n,pigment,rgb,metal,rough) in enumerate(swatches)]
GAV, AST, BAN, FOR, WOOD, GOLD, EDGE, OLD, LEAT, FLAX, GLASS, INK, AMB, GRN, CORK, PAPER, JADE = range(len(mats))
parts, info, models = [], {}, {}


def finish(key, name, m, display=(0,0,0), smooth=True):
    o = m.obj(name, mats, smooth)
    bpy.context.view_layer.update()
    geo = packed([o])
    parts.append(geo)
    info[key] = dict(group=len(parts)-1)
    models[key] = o
    o.location = display
    return o


def rr(x,y,w,h,r,steps=9):
    pts = []
    for side in range(4):
        for j in range(steps+1):
            a = (side + j/steps)*pi/2
            pts.append((x+(w/2-r)*(1 if side in (0,3) else -1)+r*cos(a),
                        y+(h/2-r)*(1 if side<2 else -1)+r*sin(a)))
    return pts


def circle(x,y,r,n=96):
    return [(x+cos(i*tau/n)*r,y+sin(i*tau/n)*r) for i in range(n)]


def scale(path, q, center=(0,0)):
    x,y = center
    return [(x+(a-x)*q,y+(b-y)*q) for a,b in path]


def layer(m, pts, z):
    return [m.vert((x,y,z(x,y) if callable(z) else z)) for x,y in pts]


def flat(m, indices, mat, uv):
    # Tessellate con agujeros. Las entradas usan el orden del perímetro
    # exterior y el inverso de cada cubeta.
    all_ids = [k for ring in indices for k in ring]
    rings = [[V(m.pos[i]) for i in ring] for ring in indices]
    for tri in tessellate_polygon(rings):
        ids = [all_ids[i] for i in tri]
        p,q,r = [V(m.pos[k]) for k in ids]
        if (q-p).cross(r-p).z < 0:
            ids.reverse()
        m.face(ids,[uv(*m.pos[j][:2]) for j in ids],mat)


def join(m,a,b,mat,uv=None):
    n = len(a)
    for j in range(n):
        k = (j+1)%n
        quad = (a[j],a[k],b[k],b[j])
        tex = [uv(*m.pos[z][:2]) for z in quad] if uv else [(j/n,0),(k/n,0),(k/n,1),(j/n,1)]
        m.face(quad,tex,mat)


def pipe(m,path,r,mat=GOLD,n=10,caps=True,radii=None):
    v = [V(p) for p in path]
    m.tube(v,[r]*len(v) if radii is None else radii,n,mat,caps=caps)


def wire(m,pts,z,r,mat=GOLD,n=8):
    pipe(m,[(x,y,z) for x,y in pts+[pts[0]]],r,mat,n,False)


def spindle(m,x,y,p,mat=GOLD,n=32,tilt=None):
    def warp(i,a,v):
        return ((tilt@v) if tilt else v)+V((x,y,0))
    m.lathe(p,n,mat=mat,warp=warp)
    # Las tapas necesitan UV locales aun cuando el herraje está girado.
    m.tex[-2*n:]=[(.5+.45*cos(j*tau/n),.5+.45*sin(j*tau/n))
                  for seq in (reversed(range(n)),range(n)) for j in seq]


def stud(m,x,y,z,r,mat=GOLD):
    spindle(m,x,y,[(r*.76,z-.003),(r,z),(r*.91,z+r*.31),(r*.54,z+r*.55),(.19*r,z+.6*r)],mat,18)


def plate(key,name,at,img,outline,wells,top,base,side,rim,foot,steps=False):
    """Cantos, paredes, labio y fondos independientes. La veta cruza cada bisel."""
    W,H,cx,cy,span = img
    uv = lambda x,y: (max(0,min(1,(cx+x*span)/W)),max(0,min(1,1-(cy-y*span)/H)))
    m=Mesh()
    a=layer(m,scale(outline,.961),base)
    m.face(a[::-1],[uv(*m.pos[i][:2]) for i in a[::-1]],side)
    for mult,z,mat in [(.981,base+.008,side),(.997,base+.012,side),
                       (1,base+.017,foot),(.998,base+.022,foot),
                       (.992,base+.024,side),(.993,top-.012,side),
                       (1,top-.009,rim),(.999,top-.004,rim),(.990,top,at)]:
        b=layer(m,scale(outline,mult),z)
        join(m,a,b,mat,uv if mat==at else None)
        a=b
    # Evitar que las normales de las caras verticales oscurezcan el dibujo.
    frame=layer(m,scale(outline,.99),top)
    edges=[]
    for path,loc,d in wells:
        cut=layer(m,path,top)
        edges.append(cut[::-1])
        ring=layer(m,path,top)
        for q,z,i in [(.989,top-.003,at),(.976,top-.011,side),(.965,top-d+.003,side),(.93,top-d,at)]:
            nxt=layer(m,scale(path,q,loc),z)
            join(m,ring,nxt,i,uv if i==at else None)
            ring=nxt
        bottom=layer(m,scale(path,.93,loc),top-d)
        flat(m,[bottom],at,uv)
    flat(m,[frame]+edges,at,uv)
    if steps:
        # Moleteado radial del limbo: también se lee a ras de mesa.
        for j in range(192):
            a=j*tau/192
            pipe(m,[(.496*cos(a),.496*sin(a),h) for h in (base+.026,top-.013)],
                 .0029,OLD if j%4 else GOLD,5)
    return m,uv


def simple(m,points,z,h,mat,uv=lambda x,y:(.5+x,.5+y)):
    p,q=layer(m,points,z),layer(m,points,z+h)
    join(m,p,q,mat)
    m.face(q,[uv(*m.pos[i][:2]) for i in q],mat)
    m.face(p[::-1],[uv(*m.pos[i][:2]) for i in p[::-1]],mat)


def gaveta():
    sit = [((a-627)/1184,(626-b)/1184) for b in (463,811) for a in (268,626,985)]
    wells=[(rr(x,y,.278,.268,.017), (x,y),.039) for x,y in sit]
    box,uv=plate('a','Cajón',GAV,(1254,1254,627,626,1184),
                 rr(0,0,1,1.015,.034),wells,.108,.002,WOOD,WOOD,OLD)
    # Paredes alzadas y frente curvo.
    wire(box,rr(0,0,.948,.962,.027),.108,.0031,OLD)
    wire(box,rr(0,0,.933,.947,.023),.107,.0014,GOLD)
    for x in (-.185,.185):
        spindle(box,x,0,[(.031,.109),(.034,.115),(.032,.122),(.018,.126),(.013,.146),(.019,.151),(.015,.162),(.005,.168)],
                [OLD,GOLD,OLD,OLD,GOLD,EDGE,GOLD],32,Matrix.Translation((0,-.418,0)))
    finish('gaveta','I · Gaveta del boticario',box,(-1.22,0,0))
    info['gaveta']['sites']=[[x,y,.069] for x,y in sit]

    # El origen del asa es el eje de los dos pasadores, también en el visor.
    # Dos brazos de latón y un mango torneado con abrazaderas y estrías.
    handle=Mesh()
    for lado in (-1,1):
        pts=[]; radii=[]
        for j in range(25):
            a=j*pi/48
            pts.append((lado*(.069+.116*cos(a)),-.115*sin(a),.019*sin(a)))
            radii.append(.009+.002*cos(a*8)**10+.003*sin(a)**6)
        pipe(handle,pts,0,GOLD,14,radii=radii)
    eje=Matrix.Translation((0,-.115,.019)) @ Matrix.Rotation(pi/2,4,'Y')
    perfil=[(.012,-.083),(.017,-.080),(.018,-.077),(.016,-.075),(.02,-.069),
            (.021,-.064),(.019,-.061),(.017,-.057),(.019,-.052),(.021,0)]
    detalle=[OLD,GOLD,EDGE,OLD,GOLD,EDGE,OLD,OLD,JADE]
    spindle(handle,0,0,perfil+[(r,-z) for r,z in reversed(perfil[:-1])],
            detalle+detalle[::-1],32,eje)
    for x in (-.048,-.041,.041,.048):
        spindle(handle,0,0,[(.019,x-.0014),(.021,x-.001),(.021,x+.001),(.019,x+.0014)],
                [OLD,GOLD,OLD],24,eje)
    finish('tirador','Tirador · ebonita y latón',handle,(-1.22,-.418,.144))
    info['tirador']['eje']=[0,-.418,.144]
    # Lupa con aro doble y una pequeña lente convexa.
    glass=Mesh()
    for r,z,w,mat in [(.054,0,.007,OLD),(.054,.008,.004,GOLD),(.049,.009,.0023,EDGE)]:
        wire(glass,circle(0,0,r,50),z,w,mat)
    spindle(glass,0,0,[(.048,.002),(.047,.006),(.029,.011),(.009,.013)],GLASS,36)
    axis=Matrix.Rotation(radians(-27),4,'Z') @ Matrix.Rotation(pi/2,4,'Y')
    spindle(glass,0,0,[(.009,.055),(.012,.065),(.009,.075),(.012,.08),
                        (.009,.098),(.013,.126),(.015,.13),(.006,.137)],
             [GOLD,OLD,EDGE,OLD,OLD,GOLD,EDGE],20,axis)
    finish('lupa','Lente · latón y cuarzo',glass,(-1.22+.307,.389,.136))


def astro():
    # Coordenadas de los aros sobre el esmalte, no se deforma la lámina al girar.
    wells=[(circle(0,0,.209,120),(0,0),.041)]
    pos=[]
    for i,(u,v) in enumerate([(624,207),(970,425),(969,774),(620,996),(269,772),(271,425)]):
        x,y=(u-620)/1175,(603-v)/1190
        pos.append((x,y,.079))
        wells.append((circle(x,y,.096 if i%3 else .098,60),(x,y),.026))
    body,uv=plate('b','Disco',AST,(1254,1254,620,605,1175),circle(0,0,.50,192),wells,.105,0,OLD,GOLD,GOLD,True)
    wire(body,circle(0,0,.491,144),.106,.0031,EDGE)
    wire(body,circle(0,0,.212,128),.105,.003,OLD)
    wire(body,circle(0,0,.211,128),.108,.00155,EDGE)
    finish('astrolabio','II · Limbo del astrónomo',body)
    info['astrolabio']['sites']=pos+[(0,0,.064)]
    anchor=Mesh()
    wire(anchor,circle(0,.546,.062,64),.071,.012,GOLD,14)
    wire(anchor,circle(0,.546,.053,64),.073,.0032,EDGE)
    for i in (-1,1):
        path=[(i*(.015+.108*j/22),.491-.018*(j/22)+.014*sin(j/22*pi),.098) for j in range(23)]
        pipe(anchor,path,.0056,GOLD,10)
    stud(anchor,0,.493,.104,.033,OLD)
    stud(anchor,0,.493,.124,.026,GOLD)
    stud(anchor,0,.493,.139,.014,JADE)
    # El índice señala siempre las doce mientras gira el tambor.
    simple(anchor,[(-.021,.479),(0,.443),(.021,.479)],.112,.004,EDGE)
    finish('indice','Índice de lectura y anilla fija',anchor)


def bandolera():
    # Tres cavidades profundas. La solapa y los pasadores se exportan separados.
    xsites=[(x-627)/1112 for x in (296,625,962)]
    centers=[(x,-.021) for x in xsites]
    wells=[(rr(x,y,.249,.469,.036),(x,y),.027) for x,y in centers]
    body,uv=plate('c','Cuerpo',BAN,(1254,1254,627,625,1112),
                  rr(0,0,1,1.05,.061),wells,.079,0,LEAT,LEAT,INK)
    for x in (-.46,.46):
        stud(body,x,-.476,.075,.017,GOLD)
    finish('bandolera','III · Bandolera de viaje',body,(1.24,0,0))
    info['bandolera']['sites']=[[x,y,.052] for x,y in centers]
    flap=Mesh()
    # Patronaje de la solapa. El broche de zorro tiene planos de ceja, sien,
    # orejas, frontal y morro levantados sobre el cuero con el mismo pigmento.
    def face(x,y):
        a,b=abs(x)*1112,625-y*1112
        def dom(cx,cy,w,h):
            return exp(-(((a-cx)/w)**2+((b-cy)/h)**2))
        return .011*dom(60,156,56,75)+.022*dom(0,144,61,97)+.025*dom(0,231,26,38)+.016*dom(75,76,21,36)
    rows=[]
    for j in range(49):
        t=j/48
        yids=[]
        for i in range(113):
            u=i/112*2-1
            x=u*(.498-.057*max(0,1-t*6)**2-.049*max(0,t*5-4)**2)
            v=abs(u)
            bottom=.270+.023*cos(2*pi*(v-.37))-.037*exp(-(v/.10)**2)+.034*max(0,5*v-4)**2
            y=bottom*(1-t)+.526*t
            z=.103+.016*sin(pi*t)+.023*(1-t)**3+.007*(1-u*u)+face(x,y)
            yids.append(flap.vert((x,y,z)))
        rows.append(yids)
    for a,b in zip(rows,rows[1:]):
        for i in range(len(a)-1):
            ids=(a[i],a[i+1],b[i+1],b[i])
            flap.face(ids,[uv(*flap.pos[k][:2]) for k in ids],BAN)
    border=rows[0][:-1]+[r[-1] for r in rows[:-1]]+rows[-1][:0:-1]+[r[0] for r in rows[1:][::-1]]
    under=[flap.vert((flap.pos[k][0],flap.pos[k][1],.079)) for k in border]
    join(flap,under,border,LEAT)
    flap.face(under[::-1],[uv(*flap.pos[k][:2]) for k in under[::-1]],LEAT)
    for x in (-.462,.462):
        stud(flap,x,.491,.111,.019,GOLD)
    finish('solapa','Solapa · el zorro repujado',flap,(1.24,0,0))
    belt=Mesh()
    # Paso libre para el vidrio, cantos pulidos y dos pespuntes.
    def arch(u):
        return (.14*sin(u*1.48),.007+.207*cos(u*1.48))
    bands=[]
    for j in range(33):
        x,z=arch(j/16-1)
        ring=[]
        for y,dh in [(0,.011),(.034,.009),(.041,.006),(.043,0),(.04,-.006),(-.04,-.006),(-.043,0),(-.041,.006),(-.034,.009)]:
            ring.append(belt.vert((x,y,z+dh)))
        bands.append(ring)
    for j,(a,b) in enumerate(zip(bands,bands[1:])):
        for i in range(len(a)):
            k=(i+1)%len(a)
            ids=(a[i],b[i],b[k],a[k])
            belt.face(ids,[(j/32,i/9),((j+1)/32,i/9),((j+1)/32,(i+1)/9),(j/32,(i+1)/9)],LEAT)
    for sign in (-1,1):
        for j in range(18):
            pts=[]
            for q in (0,.4,.75):
                x,z=arch((j+q)/9-1)
                pts.append((x,sign*.032,z+.01))
            pipe(belt,pts,.0014,FLAX,5)
    stud(belt,0,0,.224,.017,OLD)
    stud(belt,0,0,.232,.013,GOLD)
    finish('pasador','Pasadores · correa de viaje',belt,(1.24,-.152,.061))


def forro():
    centers=[(-.314,0),(0,0),(.314,0)]
    wells=[]
    for x,y in centers:
        shape=rr(x,0,.285,.228,.045,10)
        # Trébol del pespunte. Añadir puntos al lado recto para la escotadura.
        pts=[]
        for j,p in enumerate(shape):
            a,b=p;u,v=shape[(j+1)%len(shape)]
            n=24 if abs(a-u)>.15 else 1
            for k in range(n):
                h=a+(u-a)*k/n
                pts.append((h,b*(1-.085*exp(-((h-x)/.035)**2))))
        wells.append((pts,(x,0),.014))
    base,_=plate('d','Forro',FOR,(2172,724,1086,361,2120),rr(0,0,1,.313,.03),wells,.035,0,LEAT,LEAT,INK)
    for x in (-.47,.47):
        for y in (-.132,.132):
            stud(base,x,y,.032,.011,GOLD)
    for x in (-.156,.156):
        simple(base,rr(x,.181,.052,.098,.009),.007,.014,LEAT)
        stud(base,x,.194,.022,.010,GOLD)
    finish('forro','Forro plegable de la reserva',base,(0,-.8,0))
    info['forro']['sites']=[[x,y,.021] for x,y in centers]


def llave():
    # El perfil sigue el ojo doble del útil dibujado en la Forja.
    m=Mesh()
    axis=Matrix.Rotation(-pi/2,4,'X')
    spindle(m,0,0,[(.027,-.47),(.038,-.452),(.038,-.205),(.050,-.204),(.052,-.19),(.036,-.169),
                   (.035,.188),(.051,.198),(.052,.213),(.047,.229),(.051,.236),(.046,.248),(.030,.266),(.034,.3)],
            [EDGE,GOLD,OLD,EDGE,GOLD,GOLD,EDGE,OLD,GOLD,EDGE,GOLD,OLD,GOLD],32,axis)
    pts=[]
    for j in range(85):
        t=j*tau/84
        pts.append((.19*sin(t),.353+.139*cos(t)-.069*exp(-((t-pi)/.38)**2)-.078*exp(-(min(t,tau-t)/.41)**2),0))
    pipe(m,pts,.03,GOLD,14,False)
    for x in (-1,1):
        stud(m,x*.038,.257,.01,.016,GOLD)
    for x,y,w,h in [(.063,-.343,.081,.162),(.125,-.297,.071,.044),(.125,-.409,.071,.04),(.154,-.287,.039,.082)]:
        simple(m,rr(x,y,w,h,.008,3),-.024,.049,GOLD)
    finish('llave','Llave de dos ojos',m,(-1.25,-1.34,.05))


def tintura(antidoto):
    m=Mesh()
    # Cristal cónico de presteza y frasco facetado de antídoto.
    profile=[(.184,-.48),(.203,-.466),(.211,-.437),(.207,-.406),(.207,.091),
             (.201,.126),(.18,.149),(.104,.218),(.084,.245),(.084,.328)] if antidoto else [
             (.193,-.47),(.23,-.464),(.241,-.431),(.244,-.414),(.236,-.38),(.219,-.217),(.175,-.048),
             (.112,.132),(.09,.191),(.081,.225),(.08,.341)]
    count=8 if antidoto else 40
    profile+=[(.107,.353),(.108,.389),(.091,.407),(.076,.408)]
    m.lathe(profile,count,GRN if antidoto else AMB,phase=pi/8)
    for r,z,w,mat in [(.085,.295,.009,GOLD),(.091,.315,.012,OLD),(.084,.278,.006,EDGE),(.212 if antidoto else .243,-.435,.009,GOLD)]:
        aro=[(r*cos(tau*j/count+pi/8),r*sin(tau*j/count+pi/8)) for j in range(count)]
        wire(m,aro,z,w,mat,7)
    k=len(m.tex)
    m.lathe([(.069,.396),(.077,.411),(.087,.494),(.083,.5)],25,CORK)
    m.swatch(0,k)
    angle=Matrix.Rotation(-pi/2+.065,4,'X')
    m.pos=[tuple(angle@V(p)) for p in m.pos]
    if not antidoto:
        pipe(m,[(-.07,.277,.04),(-.134,.236,.093),(-.168,.155,.116),(-.172,.106,.157)],.008,INK,7)
        simple(m,[(-.25,-.118),(-.125,-.119),(-.096,.07),(-.154,.128),(-.221,.082)],.163,.006,PAPER)
        wire(m,circle(-.172,.081,.018,26),.172,.003,OLD)
        pipe(m,[(-.192,-.066,.173),(-.148,.015,.173)],.005,INK,6)
        pipe(m,[(-.17,-.077,.173),(-.13,-.003,.173)],.004,INK,6)
    finish('antidoto' if antidoto else 'presteza','Antídoto' if antidoto else 'Presteza · etiqueta de vitela',
           m,((1 if antidoto else .36),-1.42,.25),not antidoto)


def monedas():
    m=Mesh()
    for i,(x,y) in enumerate([(-.058,.083),(.09,-.07),(-.021,-.078),(-.068,-.029)]):
        z=i*.078
        spindle(m,x,y,[(.364,z),(.39,z+.008),(.39,z+.072),(.38,z+.078),(.348,z+.078),(.337,z+.065)],
                [GOLD,OLD,GOLD,EDGE,GOLD],48)
        wire(m,circle(x,y,.281,48),z+.066,.008,OLD)
        for j in range(40):
            a=j*tau/40
            stud(m,x+.318*cos(a),y+.318*sin(a),z+.067,.012,GOLD)
        simple(m,[(x+(.215 if not j%2 else .072)*cos(j*pi/8),y+(.215 if not j%2 else .072)*sin(j*pi/8)) for j in range(16)],
               z+.064,.015,EDGE)
    finish('monedas','Oro · la estrella de Velada',m,(-.57,-1.575,0))


if __name__ == '__main__':
    gaveta()
    astro()
    bandolera()
    forro()
    llave()
    tintura(False)
    tintura(True)
    monedas()
    (HERE / 'pigmentos/forjas.bin').write_bytes(struct.pack('<4sHH',b'VEL1',len(parts),0)+b''.join(parts))
    (HERE / 'pigmentos/forjas.json').write_text(json.dumps(info,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    sys.path.insert(0,str(HERE))
    from presentar import presentacion
    presentacion(scene,LIB,models,mats,info)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(ART/'Tres instrumentos.blend'),compress=True)
    print('Maqueta de Forja',len(parts),'grupos',sum(map(len,parts)),'bytes')
