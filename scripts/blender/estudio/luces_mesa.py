"""Farol de viaje, tea de estopa y su percha. blender -b -P scripts/blender/estudio/luces_mesa.py"""
import sys
from pathlib import Path
from math import cos, sin, tau, pi

sys.path.insert(0,str(Path(__file__).parent))
from malla import start, export, save, Mesh
from forja_lumbre import (
    V,Z,HIERRO,LATON,FRESNO,VIDRIO,LINO,CERA,RESCOLDO,arco,barra,anilla,
    radial as p,remache,metales,pulir
)

start()
mats = metales()
h, f, cristal, tea, lino = (Mesh() for _ in range(5))
X,Y = V((1,0,0)), V((0,1,0))


def hexagono(i,a,pos):
    r = cos(pi/6)/cos(a%(pi/3)-pi/6)
    return V((pos.x*r,pos.y*r,pos.z))


def farol():
    # Una sola unidad hasta el pie. El peso descansa en el interior del asa.
    f.lathe([(.0,-1),(.220,-1),(.230,-.994),(.236,-.985),(.236,-.960),
             (.231,-.954),(.218,-.952),(.218,-.947),(.212,-.941),(.213,-.918),
             (.203,-.911),(.190,-.908),(.0,-.908)],36,
            [HIERRO,HIERRO,LATON,LATON,LATON,HIERRO,HIERRO,HIERRO,HIERRO,LATON,HIERRO,HIERRO],
            warp=hexagono,caps=False)
    f.lathe([(.0,-.493),(.20,-.493),(.228,-.483),(.234,-.473),(.234,-.462),
             (.226,-.456),(.218,-.453),(.218,-.405),(.241,-.399),(.247,-.391),
             (.246,-.382),(.225,-.375),(.175,-.354),(.130,-.326),(.094,-.294),
             (.069,-.259),(.060,-.244),(.0,-.244)],36,
            [HIERRO,HIERRO,HIERRO,LATON,LATON,HIERRO,HIERRO,HIERRO,LATON,
             LATON,HIERRO,HIERRO,HIERRO,HIERRO,HIERRO,HIERRO,HIERRO],warp=hexagono,caps=False)
    # Los montantes, y los cruces de latón que sujetan cada vidrio por sus cuatro esquinas.
    for i in range(6):
        a,b=i*tau/6,(i+1)*tau/6
        e=p(1,(a+b)*.5)
        def placa(x,z,d=0):
            return p(.201,a,z).lerp(p(.201,b,z),x)+e*d
        barra(f,[p(.203,a,z) for z in (-.927,-.892,-.531,-.477)],
              [.020,.017,.017,.022], HIERRO,8,caps=True)
        for z in (-.902,-.505):
            barra(f,[placa(0,z),placa(1,z)],.011,LATON)
            remache(f,p(.218,a,z),p(1,a),.011,LATON)
        for u in (0,1):
            barra(f,[placa(u,-.902,.002),placa(.5,-.711,.009),placa(1-u,-.505,.002)],
                  [.0055,.0067,.0055],HIERRO,7)
        remache(f,placa(.5,-.711,.013),e,.012,LATON)
        # Tres ventanas en rombo por lado, con una pestaña de latón en el borde.
        for u in (.19,.5,.81):
            rombo=[placa(u+x,-.429+z,.016) for x,z in ((0,-.018),(.081,0),(0,.018),(-.081,0))]
            f.face([f.vert(v) for v in rombo],[(.5,.5)]*4,RESCOLDO)
            barra(f,rombo+[rombo[0]],.0028,LATON,5)
        # Vidrio contiguo a la cara interior. La u y la v miden la distancia a los sellos.
        cristal.face([cristal.vert(placa(u,z,-.004)) for u,z in
                      ((0,-.918),(1,-.918),(1,-.488),(0,-.488))],
                     [(0,1),(1,1),(1,0),(0,0)],VIDRIO)
        # Cumbrera de chapa plegada.
        barra(f,[p(r,a,z) for r,z in [(.236,-.383),(.177,-.355),(.133,-.326),
              (.095,-.294),(.07,-.256)]],[.007,.008,.007,.0065,.005],LATON,6)
    f.lathe([(.064,-.26),(.08,-.254),(.081,-.242),(.072,-.231),(.06,-.227),(.049,-.224),(0,-.224)],
            32,[HIERRO,LATON,LATON,HIERRO,HIERRO,HIERRO],caps=False)
    anilla(f,V((0,0,-.112)),Y,.114,.015,LATON,44,9)
    barra(f,[V((x,0,-.222)) for x in (-.078,-.069,-.05,.05,.069,.078)],
          [.022,.033,.036,.036,.033,.022],LATON,14,caps=True)
    for s in (-1,1):
        anilla(f,V((s*.049,0,-.222)),X,.034,.006,HIERRO,16,6)
        remache(f,V((s*.074,0,-.222)),X*s,.019,HIERRO)
    # Platillo, cera consumida y mecha torcida. La llama se dibuja entre los cristales.
    f.lathe([(.119,-.91),(.129,-.894),(.13,-.884),(.123,-.881),
             (.108,-.888),(.08,-.888)],32,[HIERRO,HIERRO,LATON,LATON,HIERRO])
    f.lathe([(.079,-.89),(.082,-.876),(.083,-.754),(.082,-.737),
             (.073,-.726),(.062,-.730),(.04,-.746),(.0,-.754)],36,CERA,
            warp=lambda i,a,v:v+Z*(.006*sin(4*a)+.004*cos(9*a))*(2<i<6),
            caps=False)
    for j in range(6):
        a=j*1.35
        barra(f,[p(r,a,z) for r,z in ((.075,-.73),(.083,-.744),
              (.084,-.761),(.084,-.78-.04*sin(8*a)**2))],[.008,.011,.006,.003],CERA,7,caps=True)
    barra(f,[V((0,0,-.76)),V((0,0,-.73)),V((.009,0,-.716))],.006,HIERRO,7,caps=True)


def antorcha():
    # Tea tradicional. Fuste irregular y un retal de tela anudado bajo la cabeza.
    def centro(z):
        return V((.010*sin(7*z)+.005*sin(z*18),.007*sin(z*9),z))
    camino=[centro(-.464+.99*j/30) for j in range(31)]
    barra(tea,camino,lambda u:.037+.018*u+.006*cos(6*u)+.003*cos(17*u),
          FRESNO,15,warp=lambda i,a:1+.086*sin(3*a+.042*i)+.055*cos(7*a+.08*i),caps=True)
    # Cabeza ennegrecida, cubierta por vueltas anchas sesgadas. Mantiene sus bordes al consumirla.
    radios=[(.212,.052),(.26,.061),(.363,.082),(.446,.103),(.54,.118),(.605,.106),(.624,.068),(.635,0)]
    lino.lathe([(r,z) for z,r in radios],30,LINO,
               warp=lambda i,a,v:v+p(.007*cos(6*a+.51*i)+.003*sin(13*a),a,.012*sin(4*a+i*.2)),caps=False)
    def radio(z):
        for (z0,r0),(z1,r1) in zip(radios,radios[1:]):
            if z<=z1:
                return r0+(r1-r0)*(z-z0)/(z1-z0)
        return .06
    for j in range(7):
        rows=[]
        for i in range(34):
            a=tau*i/32+j*.707
            z0=.258+.052*j+(.029+.017*sin(j*4.))*cos(a+j*1.41)+.021*(i/32-.5)
            row=[]
            for dz,dr in ((-.041,-.003),(-.036,.01),(-.018,.012),(.030,.016),(.036,.013),(.043,-.004)):
                z=z0+dz+.004*sin(a*8+j)
                r=radio(z)+dr+.006*cos(6*a+.51*j)+.004*sin(3*a-j*2)
                row.append(lino.vert(p(r,a,z)))
            rows.append(row)
        for k in range(len(rows)-1):
            for l in range(5):
                lino.face([rows[k][l],rows[k+1][l],rows[k+1][l+1],rows[k][l+1]],
                          [(k/34,l/5),((k+1)/34,l/5),((k+1)/34,(l+1)/5),(k/34,(l+1)/5)],LINO)
    # Dos vueltas de bramante y un cabo corto deshilachado, sin guarnición metálica.
    for j in range(3):
        barra(lino,[p(.07+.004*j,a,.255+.014*j+.009*sin(2*a+.13*j))
                    for a in (i*tau/32 for i in range(33))],.008,LINO,6)
    # Cabo cruzado y dos hebras desiguales del nudo.
    anilla(lino,V((.006,-.079,.269)),Y,.019,.009,LINO,13,6)
    for i in range(2):
        a=-1.49+.37*i
        barra(lino,arco([p(.071,a,.28),p(.081,a+.06,.243),p(.083,a-.07,.206),
                         p(.082+.012*i,a-.18,.139+.049*i)],4),
              lambda t:.012*(1.-.7*t),LINO,6,caps=True)


def percha():
    # El fuste queda entre la tea y el farol al mirar desde la silla de Bran.
    pie = V((.248, .036, 0))
    h.lathe([(.0,0),(.143,0),(.146,.009),(.14,.021),(.12,.024),(.115,.031),
             (.087,.045),(.073,.066),(.0,.067)],48,
            [HIERRO,HIERRO,LATON,HIERRO,HIERRO,HIERRO,HIERRO,HIERRO],
            warp=lambda i,a,v:v+pie,caps=False)
    for j in range(3):
        remache(h,pie+p(.108,j*tau/3,.031),Z,.013,LATON)
    ruta=arco([pie+Z*.046,V((.248,.053,.4)),V((.248,.083,.878)),V((.252,.086,1.144)),
               V((.363,.06,1.316)),V((.556,.03,1.383)),V((.76,0,1.36)),V((.828,0,1.34))],5)
    barra(h,ruta,lambda u:.033-.016*u,HIERRO,10,warp=lambda j,a:1+.06*cos(5*a))
    # La anilla del farol pasa por dentro del gancho en vez de cruzar el brazo.
    gancho=arco([V((.787,.005,1.35)),V((.833,.034,1.322)),V((.836,.009,1.294)),
                 V((.836,-.03,1.295)),V((.836,-.046,1.32))])
    barra(h,gancho,lambda u:.014-.004*u,LATON,9,caps=True)
    # Cartabón corto de forja en el interior del arco.
    barra(h,arco([V((.248,.083,.85)),V((.311,.092,1.065)),V((.435,.078,1.185)),
                V((.546,.056,1.232)),V((.627,.033,1.304)),V((.644,.021,1.38))]),
          lambda u:.015-.005*u,HIERRO,9,caps=True)
    for t in (.27,.64,.89):
        i=int(t*len(ruta))
        anilla(h,ruta[i],ruta[i+1]-ruta[i-1],.035-.016*t,.007,LATON,14,6)
    # El casquillo sostiene el extremo inferior. La horquilla se queda en el mueble.
    for z in (.168,.667):
        c=V((.03,-.135,z))
        anilla(h,c,Z,.060,.011,HIERRO,28)
        a=V((.248,.036+.05*z,z))
        brazo=arco([a,(c+a)*.5+Z*.014,c+(a-c).normalized()*.055],4)
        barra(h,brazo,.015,HIERRO,8,caps=True)
        anilla(h,a,Z,.032,.006,HIERRO,18,6)
        remache(h,c-Y*.066,-Y,.009,LATON)
        if z<.2:
            barra(h,[c-Z*.058,c-Z*.042,c-Z*.015,c],[.037,.051,.056,.059],HIERRO,18,caps=True)


farol()
antorcha()
percha()
piezas = [m.obj(nombre,mats) for m,nombre in ((h,'Horquilla'),(f,'Farol de viaje'),
          (cristal,'Cristal'),(tea,'Mango de fresno'),(lino,'Estopa y brea'))]
pulir([piezas[0]])
pulir([piezas[1]],.084)
export('luces', [[o] for o in piezas])
# En el taller se mira la pieza apagada. La lámina de una sola cara debe dejar
# ver el cabo de vela y la mecha igual que el cristal tintado de la mesa.
vidrio = mats[VIDRIO]
vidrio.diffuse_color = (.38, .25, .115, .24)
vidrio.surface_render_method = 'DITHERED'
cristal_bsdf = vidrio.node_tree.nodes.get('Principled BSDF')
cristal_bsdf.inputs['Base Color'].default_value = (.38, .25, .115, 1)
cristal_bsdf.inputs['Alpha'].default_value = .24
cristal_bsdf.inputs['Transmission Weight'].default_value = .32
for i in (1,2):
    piezas[i].location=V((.835,0,1.315))
for i in (3,4):
    piezas[i].location=V((.03,-.135,.60))
save('Luces de Bran',(.40,0,.70),1.69,(-.38,-2.62,1.65))

