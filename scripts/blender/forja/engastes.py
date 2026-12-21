"""Guarniciones de la segunda prueba de Forja, a escala de la pieza que las usa.
Se exportan aparte del primer estudio para conservar sus tres instrumentos.
"""
import json
import struct
import sys
from pathlib import Path
from math import cos, sin, tau, pi, radians
import bpy
from mathutils import Vector as V, Matrix

HERE = Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
from modelar import (ART, AST, GAV, OLD, GOLD, EDGE, JADE, WOOD, INK,
                     circle, rr, Mesh, layer, flat, pipe, wire, spindle, stud,
                     scale, join, simple, finish, parts, models, scene, info, mats)
from presentar import barniz


def corona():
    # Un aro de un diámetro de ancho. El metal mantiene un calibre perceptible
    # aunque el plano de juego reduzca el conjunto a cuarenta píxeles.
    m = Mesh()
    perfil = [(.424,0),(.463,.004),(.481,.016),(.485,.021),(.485,.044),
              (.49,.047),(.491,.052),(.484,.063),(.474,.068),(.466,.065),
              (.463,.062),(.425,.062),(.421,.065),(.416,.064),(.412,.059),
              (.41,.033),(.393,.024)]
    colores = [INK,OLD,GOLD,OLD,OLD,GOLD,GOLD,EDGE,OLD,GOLD,
               JADE,GOLD,EDGE,GOLD,OLD,INK]
    m.lathe(perfil,120,mat=colores,caps=False)
    base = layer(m,circle(0,0,.425,120),0)
    flat(m,[base],INK,lambda x,y:(.5+x,.5+y))
    # Recorte UV del paño del propio astrolabio. Se deja margen para las mipmaps.
    cuenco = layer(m,circle(0,0,.394,120),.024)
    flat(m,[cuenco],AST,lambda x,y:((620+563*x)/1254,1-(604-563*y)/1254))
    wire(m,circle(0,0,.39,100),.024,.0035,OLD)
    # Pliegues del canto, cuatro rombos cardinales y filetes discontinuos en la cara.
    for j in range(84):
        a = j*tau/84
        c,s = cos(a),sin(a)
        pipe(m,[(.486*c,.486*s,h) for h in (.02,.046)],.0042,GOLD if j%3==0 else OLD,5)
    for n in range(4):
        a = n*pi/2
        for paso in (-1,1):
            t = [a+paso*(.096+j*.022) for j in range(27)]
            pipe(m,[(.445*cos(b),.445*sin(b),.062) for b in t],.0024,GOLD,5)
        for j in (-1,1):
            b=a+j*.098
            stud(m,.445*cos(b),.445*sin(b),.063,.008,GOLD)
        pico(m,.445*cos(a),.445*sin(a),.063,.038,.019,a+pi/2,GOLD)
    finish('engaste','Engaste · latón y esmalte',m)


def pico(m,x,y,z,l,w,giro,mat):
    s,c=sin(giro),cos(giro)
    p=[(x+c*i-s*j,y+s*i+c*j) for i,j in [(0,l),(-w,0),(0,-l),(w,0)]]
    q=layer(m,p,z)
    a=m.vert((x,y,z+l*.33))
    for k in range(4):
        m.face([q[k],q[(k+1)%4],a],[(0,0),(1,0),(.5,1)],mat if k%2 else EDGE)


def marca():
    # Marcas que quedan ocultas al ocupar el asiento.
    m=Mesh()
    for i in range(8):
        a = i*tau/8
        k = .198 if i%2==0 else .108
        pts = [(r*cos(a+b),r*sin(a+b)) for r,b in ((k,0),(.06,.41),(.017,0),(.06,-.41))]
        simple(m,pts,.025,.002,OLD if i%2 else GOLD)
    stud(m,0,0,.027,.039,GOLD)
    for i in range(4):
        for r in (.135,.147):
            t=[i*pi/2+.24+j*(pi/2-.48)/20 for j in range(21)]
            pipe(m,[(r*cos(a),r*sin(a),.026) for a in t],.0032,OLD,5)
    finish('estrella','Sol vacío · estampa de fondo',m)
    m=Mesh()
    # Dos arcos de distinta curvatura que comparten los dos cuernos de la luna.
    arr=[]
    for j in range(40):
        a=pi*.386+j*(tau-pi*.772)/39
        arr.append((.165*cos(a)+.025,.165*sin(a)))
    x,y=arr[0]
    for j in range(1,28):
        t=pi*j/28
        arr.append((x-.183*sin(t),-y*cos(t)))
    q=layer(m,arr,.027)
    flat(m,[q],GOLD,lambda x,y:(x+.5,y+.5))
    pico(m,.064,.017,.027,.064,.022,.16,GOLD)
    for a in (.27,.44,.61):
        stud(m,.21*cos(tau*a),.21*sin(tau*a),.026,.007,OLD)
    finish('luna','Cuarto de luna · estampa de fondo',m)


def cartela():
    # Los dos largueros de la montura abrazan el anillo del instrumento.
    # El campo de escritura usa la misma hoja iluminada de la gaveta.
    m=Mesh()
    perfil=rr(0,0,.854,.155,.05)
    a=layer(m,scale(perfil,.97),.009)
    for z,ancho,mat in [(.013,.985,OLD),(.02,1,GOLD),(.032,.996,OLD),(.047,.992,WOOD),
                        (.052,.998,GOLD),(.057,1,EDGE),(.061,.982,OLD),(.062,.967,JADE)]:
        b=layer(m,scale(perfil,ancho),z)
        join(m,a,b,mat)
        a=b
    p=layer(m,perfil,.058)
    flat(m,[p],JADE,lambda x,y:(.5+x,.5+y))
    wire(m,rr(0,0,.812,.134,.042),.061,.0026,GOLD,8)
    # El despiece conserva los bordes de la hoja sin cortar las hojas pintadas.
    forma=rr(0,0,.734,.111,.019)
    simple(m,forma,.059,.004,GAV,lambda x,y:((627+x*1270)/1254,1-(168-y*1180)/1254))
    wire(m,forma,.064,.0028,OLD)
    wire(m,rr(0,0,.752,.119,.024),.063,.0022,EDGE)
    for lado in (-1,1):
        for yy in (-.03,.03):stud(m,.39*lado,yy,.063,.007,GOLD)
        pico(m,.392*lado,0,.062,.015,.008,0,GOLD)
        for k,r,mat in ((.002,.007,OLD),(.008,.003,GOLD)):
            pts=[]
            for j in range(25):
                a=j/24
                pts.append((lado*(.219*(1-a)+.046*a),-.067-.06*a+.021*sin(a*pi),.033+k))
            pipe(m,pts,r,mat,7)
        simple(m,[(lado*i,j) for i,j in [(.02,-.063),(.14,-.066),(.112,-.094),(.04,-.118),(.02,-.117)]],
               .024,.009,JADE)
        stud(m,.052*lado,-.113,.036,.009,GOLD)
    # Abrazadera de la anilla. La lupa se articula sobre la zona derecha.
    giro=Matrix.Translation((0,-.076,.046)) @ Matrix.Rotation(pi/2,4,'Y')
    spindle(m,0,0,[(.011,-.042),(.016,-.035),(.016,-.027),(.013,-.024),
               (.013,.024),(.016,.027),(.016,.035),(.011,.042)],
               [OLD,GOLD,EDGE,OLD,EDGE,GOLD,OLD],24,giro)
    finish('cartela','Montura del buscador · pinza y pergamino',m)

def broche():
    # Boca de la Forja alojada en el larguero. La montura tiene el plano
    # interior recto para respetar la escala del tablero y los números.
    m=Mesh()
    a=[(.237,-.92),(.237,.92),(.08,.98),(-.11,.965),(-.27,.85),
       (-.29,.707),(-.375,.59),(-.49,.46),(-.575,.318),(-.626,.16),(-.64,0)]
    ala=a+[ (x,-y) for x,y in a[2:-1][::-1] ]
    piso=layer(m,scale(ala,.969),-.48)
    for z,b,mat in [(-.45,1,OLD),(-.419,.994,WOOD),(-.365,.988,GOLD),
                      (-.33,.97,OLD),(-.23,.96,WOOD),(-.19,.982,OLD),(-.156,1,GOLD),
                      (-.061,1,WOOD),(-.022,.977,OLD),(-.011,.955,GOLD),(.003,.916,EDGE)]:
        q=layer(m,scale(ala,b),z)
        join(m,piso,q,mat)
        piso=q
    flat(m,[piso],WOOD,lambda x,y:(x*.43+.5,y*.41+.5))
    # Imitación de un cajetín esmaltado con dos hojas simétricas.
    b=scale(ala,.899)
    simple(m,b,.002,.023,JADE,lambda x,y:(.5+x*.43,.5+y*.41))
    wire(m,b,.025,.013,GOLD)
    for s in (-1,1):
        for x,y,z,r,mat in [(-.06,.759,.026,.072,OLD),(-.06,.759,.049,.051,EDGE)]:
            stud(m,x,s*y,z,r,mat)
        for k in (-1,1):
            t=[a/22 for a in range(23)]
            arco=[(-.058+k*(.08+.076*sin(.845*pi*v)),s*(.7-.226*v),.03) for v in t]
            pipe(m,arco,.009,GOLD,6)
            pico(m,-.058+k*.098,s*.621,.031,.061,.019,-k*s*.497,EDGE)
    finish('montura','Manguito de la Forja · madera y dos hojas',m)
    # Rueda moleteada compartida por el sello y el cambio de tanda.
    m=Mesh()
    spindle(m,0,0,[(.406,.01),(.49,.026),(.512,.046),(.516,.073),(.506,.101),
        (.489,.119),(.48,.146),(.473,.158),(.438,.164),(.4,.163),(.395,.148),(.389,.145)],
        [INK,OLD,GOLD,OLD,OLD,GOLD,EDGE,OLD,GOLD,EDGE,OLD],88)
    simple(m,circle(0,0,.392,88),.147,.006,JADE)
    wire(m,circle(0,0,.349,80),.156,.005,OLD)
    wire(m,circle(0,0,.34,80),.157,.003,EDGE,6)
    for i in range(56):
        t=tau*i/56
        x,y=.507*cos(t),.507*sin(t)
        pipe(m,[(x,y,.047),(x,y,.101)],.0095,GOLD if i%2 else OLD,6)
        pico(m,.454*cos(t),.454*sin(t),.164,.018,.01,t,EDGE)
    finish('rodillo','Volante estriado de latón',m)
    m=Mesh()
    # El yunque recoge la misma silueta que el sello de la cabecera.
    forma=[(-.27,.086),(.096,.086),(.128,.119),(.237,.119),(.237,.037),
           (.16,.004),(.082,-.008),(.057,-.043),(.074,-.1),(.141,-.131),
           (.141,-.174),(-.162,-.174),(-.162,-.131),(-.102,-.101),(-.075,-.042),
           (-.116,-.005),(-.187,.007),(-.248,.053)][::-1]
    simple(m,scale(forma,1.08),.154,.013,OLD)
    simple(m,forma,.167,.016,EDGE)
    wire(m,forma,.182,.005,GOLD)
    pipe(m,[(-.234,.065,.185),(.088,.065,.185)],.004,GOLD,7)
    pico(m,-.063,.192,.163,.076,.033,.014,EDGE)
    for x,y in ((.034,.166),(-.146,.146)):stud(m,x,y,.164,.015,EDGE)
    finish('sello','Marca de la Forja · yunque y chispa',m)


def presentar():
    for i,rough in enumerate((.71,.82,.8,.83,.76,.35,.28,.52)):
        barniz(mats[i],rough,.21)
    # Piezas conservadas como objetos editables independientes.
    for i in range(3):
        base=models['engaste'] if i==0 else models['engaste'].copy()
        if i:scene.collection.objects.link(base)
        base.location=(i-1)*1.13,.14 if i==1 else 0,0
        marca=models['estrella'] if i==1 else models['luna']
        if i==2:
            marca=marca.copy()
            scene.collection.objects.link(marca)
            marca.rotation_euler.z=pi
        marca.location=base.location
    models['cartela'].location=(0,-.8,0)
    models['cartela'].scale=(2.88,)*3
    # Fuera de la lámina de engastes, los tres componentes siguen accesibles en Blender.
    for nombre in ('montura','rodillo','sello'):
        models[nombre].location=(2.65 if nombre=='montura' else 2.55,0,.505)
    bpy.ops.mesh.primitive_plane_add(size=6,location=(0,0,-.006))
    bpy.context.object.name='Fondo de estudio'
    bpy.context.object.data.materials.append(mats[WOOD])
    scene.world.color=(.31,.24,.155)
    for x,y,z,p in [(-2,1.4,3.8,124),(2,-2,3.6,92),(0,3,2,46)]:
        bpy.ops.object.light_add(type='AREA',location=(x,y,z))
        l=bpy.context.object
        l.rotation_euler=(-V((x,y,z))).to_track_quat('-Z','Y').to_euler()
        l.data.energy=p
        l.data.color=(1,.87,.7) if x<=0 else (.81,.89,1)
        l.data.shape='DISK'
        l.data.size=2
    bpy.ops.object.camera_add(location=(0,-2.16,4.6))
    cam=scene.camera=bpy.context.object
    cam.rotation_euler=(V((0,-.23,0))-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.type='ORTHO'
    cam.data.ortho_scale=3.68
    scene.render.resolution_x=1440
    scene.render.resolution_y=795
    scene.render.resolution_percentage=100
    scene.render.engine='CYCLES'
    scene.cycles.samples=32
    scene.cycles.use_denoising=True
    scene.render.filepath='//engastes.png'


if __name__ == '__main__':
    corona()
    marca()
    cartela()
    broche()
    (HERE/'pigmentos/engastes.bin').write_bytes(struct.pack('<4sHH',b'VEL1',len(parts),0)+b''.join(parts))
    (HERE/'pigmentos/engastes.json').write_text(json.dumps(info,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    presentar()
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(ART/'Engastes.blend'),compress=True)
    print('Engastes',len(parts),'grupos',sum(map(len,parts)),'bytes')
