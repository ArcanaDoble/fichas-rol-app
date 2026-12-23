"""Herramientas de taller para el hierro batido de la cripta.

La oclusión de contacto viaja en la primera coordenada UV de los metales.
La segunda mide la exposición al desgaste. No se calcula nada por fotograma.
"""
from math import cos, sin, tau, sqrt
from random import Random

from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
from malla import material
from acabados_taller import grano

HIERRO, LATON, CARBON, LENO, VIDRIO, RESCOLDO, CERA, LINO, FRESNO = range(9)
Z = V((0, 0, 1))


def metales():
    mats = [
        material('Hierro al aceite', 241, (.066, .059, .054), metallic=.78, rough=.54),
        material('Latón viejo bruñido', 242, (.43, .23, .087), metallic=.82, rough=.41),
        material('Carbón de encina', 243, (.068, .045, .031)),
        material('Corte de leña', 245, (.14, .072, .034)),
        material('Cristal ahumado', 246, (.91, .62, .31), rough=.17),
        material('Hogar', 247, (.47, .086, .022)),
        material('Cera de abeja', 249, (.89, .58, .26), rough=.54),
        material('Trapo embreado', 252, (.195, .118, .062)),
        material('Mango hendido', 253, (.23, .115, .052)),
    ]
    grano(mats[HIERRO], 'Forja', (42,42,50),
          ((.013,.009,.007),(.066,.055,.046),(.205,.153,.102)), .19, luz=True)
    grano(mats[LATON], 'Pátina', (53,53,60),
          ((.08,.031,.009),(.43,.23,.087),(.71,.49,.234)), .11, luz=True)
    grano(mats[CARBON], 'Ceniza', (45,45,51),
          ((.005,.004,.004),(.033,.024,.021),(.173,.156,.141)), .32)
    grano(mats[LENO], 'Leña', (16,20,126),
          ((.012,.006,.003),(.077,.031,.016),(.216,.119,.052)), .22)
    grano(mats[LINO], 'Estopa', (114,114,234),
          ((.014,.009,.006),(.281,.183,.092),(.648,.485,.278)), .41, chamuscado=True)
    grano(mats[FRESNO], 'Fibra', (79,79,6),
          ((.031,.012,.007),(.124,.058,.021),(.284,.154,.073)), .32)
    return mats


def radial(r, a, z=0):
    return V((r*cos(a), r*sin(a), z))


def arco(p, n=5):
    """Catmull-Rom. Interpola el nervio de un arco o la línea de forja."""
    q = [p[0], *p, p[-1]]
    out = []
    for a,b,c,d in zip(q, q[1:], q[2:], q[3:]):
        for k in range(n):
            t = k/n
            out.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return out+[q[-2]]


def barra(m, camino, grosor, mat=HIERRO, n=8, **opts):
    if callable(grosor):
        grosor = [grosor(i/(len(camino)-1)) for i in range(len(camino))]
    elif isinstance(grosor, (int, float)):
        grosor = [grosor]*len(camino)
    return m.tube(camino, grosor, n, mat, **opts)


def anilla(m, centro, eje, radio, grosor, mat=LATON, n=36, lado=8):
    a = eje.normalized().orthogonal().normalized()
    b = eje.normalized().cross(a)
    def p(i):
        t = i*tau/n
        return centro + radio*(cos(t)*a + sin(t)*b)
    barra(m, [p(i) for i in range(n+1)], grosor, mat, lado, initial=eje)


def remache(m, p, eje, r, mat=LATON, lados=10, largo=1.):
    """Cabeza abombada y pestaña estrecha en contacto con el hierro."""
    a = eje.normalized()
    camino = [p+a*(t*r*largo) for t in (-.26,.04,.22,.46,.54)]
    barra(m, camino, [r*w for w in (.89,1,.97,.56,.14)], mat, lados, caps=True)


def perfil(m, org, ejes, cortes, mat=HIERRO, cierre=True):
    """Secciones biseladas de una pletina. Las medidas son semianchos."""
    rows = []
    for pos, eje, (w,h) in zip(org,ejes,cortes):
        u,v = eje
        row = [m.vert(pos + u*(w*x) + v*(h*y)) for x,y in
               ((-1,-.66),(-.78,-1),(.78,-1),(1,-.66),(1,.66),(.78,1),(-.78,1),(-1,.66))]
        rows.append(row)
    m.loops(rows,mat=mat)
    if cierre:
        for row in (rows[0][::-1],rows[-1]):
            m.face(row,[(.5,.5)]*8,mat)


def pulir(objetos, radio=.12, muestras=24):
    """Horneado de cavidad local, sin la mesa ni el fuego. Los poros se resuelven al pintar."""
    vv, ff = [], []
    for obj in objetos:
        n = len(vv)
        vv.extend(v.co.copy() for v in obj.data.vertices)
        ff.extend([n+i for i in f.vertices] for f in obj.data.polygons)
    arbol = BVHTree.FromPolygons(vv, ff)
    rng = Random(31)
    for o in objetos:
        me = o.data
        uv = me.uv_layers.active.data
        datos = {}
        # Una muestra por vértice, también a ambos lados de la costura.
        for f in me.polygons:
            if f.material_index not in (HIERRO,LATON):
                continue
            for j in f.loop_indices:
                idx = me.loops[j].vertex_index
                if idx not in datos:
                    v = me.vertices[idx]
                    normal = v.normal.normalized()
                    t = normal.orthogonal().normalized()
                    b = normal.cross(t)
                    p = v.co + normal*.0012
                    fosa = 0.
                    fase = tau*rng.random()
                    for i in range(muestras):
                        a = fase+i*2.39996323
                        r = (i+.5)/muestras
                        dir = (cos(a)*t+sin(a)*b)*sqrt(r)+normal*sqrt(1-r)
                        d = arbol.ray_cast(p, dir, radio)[3]
                        if d is not None:
                            fosa += (1-d/radio)**1.45
                    claro = max(.08,1.-1.05*fosa/muestras)
                    datos[idx] = (claro, .32 + .41*claro + rng.uniform(-.18,.18))
                uv[j].uv = datos[idx]

