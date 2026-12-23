"""Peanas de Velada. Tres acuñaciones, dos densidades y los reversos del expositor.
blender -b --factory-startup --python-exit-code 1 -P scripts/blender/estudio/peanas.py
"""
from math import cos, sin, tau, pi, sqrt
from pathlib import Path
import sys
import bpy
import bmesh
from mathutils import Vector
sys.path.insert(0, str(Path(__file__).resolve().parent))
from malla import Mesh, ROOT, LIB, start, export, material

from labra_peanas import (TARNISH, BODY, CREST, LIP, LACQUER, INK, FACET,
                           EDGE, WIRE, BONE, VAULT, cubic, wings, jaw)

from orlas_peanas import collar, scales, head

scene = start()
# Cada milésima del patrón mide 0,05 mm. El canto de contacto conserva R=430.
# El eje +Y apunta al jugador como en el tablero. La tabla de UV viaja con la pieza.
METALS = [
    ('Fondo de la talla', '493523', '3b2521', .65),
    ('Bajo relieve', '976833', '673723', .54),
    ('Labra', 'c79951', 'a55837', .49),
    ('Canto bruñido', 'f1cb85', 'ecaf7e', .36),
    ('Esmalte', '114842', '4b2421', .31),
    ('Niel', '241d13', '241616', .77),
    ('Piedra', '138877', 'ab1513', .20),
    ('Fuego', '73f8e0', 'ff8860', .16),
    ('Hilo', 'b17d36', '905033', .52),
    ('Nácar', 'ffefc2', 'ffe4b1', .34),
    ('Cuero del canto', '59402a', '482e29', .78),
]


def linear(rgb):
    return tuple((v/255.)**2.2 for v in bytes.fromhex(rgb))


BRONZE = ['281c14','66452a','a67641','efc98c','392315','180f0b',
          'ab1513','ff8860','b58653','ffde97','372b20']


def alloy(foe, snake=False):
    """El pigmento del visor GL usa la misma numeración que estos metales."""
    palette = []
    for i, (name, a, b, rough) in enumerate(METALS):
        color = linear(BRONZE[i] if snake else b if foe else a)
        kind = 223 if snake else 211
        label = 'Ouroboros · ' if snake else 'Fauce · ' if foe else 'Alas · '
        m = material(label + name, kind + i, color,
                     metallic=.39 if i in (LACQUER, FACET, EDGE, BONE, VAULT) else .74, rough=rough)
        nodes, link = m.node_tree.nodes, m.node_tree.links.new
        bs = nodes.get('Principled BSDF')
        if i not in (FACET, EDGE):
            cloud = nodes.new('ShaderNodeTexNoise')
            # El polvo, las motas y la pátina se miden en coordenadas del
            # cuño. Las cajas de las plumas son mucho más planas que el aro.
            local = nodes.new('ShaderNodeTexCoord')
            local.location = (-1060,85)
            cloud.location = (-810, 85)
            link(local.outputs['Object'],cloud.inputs['Vector'])
            cloud.inputs['Scale'].default_value = 76.
            cloud.inputs['Detail'].default_value = 4.
            brush = nodes.new('ShaderNodeValToRGB')
            brush.location = (-540, 240)
            for elem, value, scale in zip(brush.color_ramp.elements, (.32, .68), (.445, 1.145)):
                elem.position = value
                elem.color = (*[k*scale for k in color], 1)
            link(cloud.outputs[0], brush.inputs[0])
            link(brush.outputs[0], bs.inputs['Base Color'])
            bump = nodes.new('ShaderNodeBump')
            bump.location = (-290, -130)
            bump.inputs['Strength'].default_value = .15
            bump.inputs['Distance'].default_value = .0011
            fine = nodes.new('ShaderNodeTexNoise')
            fine.location = (-810,-340)
            fine.inputs['Scale'].default_value = 406.
            fine.inputs['Detail'].default_value = 1.5
            link(local.outputs['Object'],fine.inputs['Vector'])
            link(fine.outputs[0], bump.inputs['Height'])
            if not foe and i in (BODY, CREST, LIP, WIRE):
                # La misma separación de barbas que en acunar() del visor.
                # La V es constante en la caja, las grapas y el reverso.
                uv = nodes.new('ShaderNodeUVMap')
                uv.uv_map = 'Luz de la talla'
                uv.location = (-1050, -735)
                wave = nodes.new('ShaderNodeTexWave')
                wave.location = (-802, -747)
                wave.bands_direction = 'Y'
                wave.inputs['Scale'].default_value = 44.9
                link(uv.outputs['UV'], wave.inputs['Vector'])
                cut = nodes.new('ShaderNodeBump')
                cut.location = (-520,-480)
                cut.inputs['Strength'].default_value = .31
                cut.inputs['Distance'].default_value = .00069
                link(wave.outputs[0], cut.inputs['Height'])
                link(cut.outputs['Normal'], bump.inputs['Normal'])
            link(bump.outputs[0], bs.inputs['Normal'])
        palette.append(m)
    return palette


class Die(Mesh):
    def __init__(self, mat, lite, foe):
        super().__init__()
        self.palette, self.lite, self.foe = mat, lite, foe

    def piece(self, name):
        return self.obj(name, self.palette, smooth=False)

    def point(self, x, y, z):
        return self.vert((x*.001, y*.001, z*.001))

    def band(self, rows, metals, reverse=False):
        for i, (a, b) in enumerate(zip(rows, rows[1:])):
            u, v = i/(len(rows)-1), (i+1)/(len(rows)-1)
            for j in range(len(a)-1):
                ids = [a[j], b[j], b[j+1], a[j+1]]
                l, r = j/(len(a)-1), (j+1)/(len(a)-1)
                uv = [(u,l),(v,l),(v,r),(u,r)]
                self.face(ids[::-1] if reverse else ids, uv[::-1] if reverse else uv, metals[j])

    def turn(self, profile, segments=144, center=(0,0), offset=0, opening=None):
        rows = []
        for i in range(segments+1):
            t = offset+tau*i/segments
            row = []
            for r, z, *m in profile:
                if opening and r < 0:
                    r = -r-opening(t)
                row.append(self.point(center[0]+r*cos(t), center[1]+r*sin(t), z))
            rows.append(row)
        self.band(rows, [p[2] for p in profile[:-1]])

    def pen(self, path, width, z, depth, metal=CREST, side=1, n=9, tip=.8,
            wrap=None, small=False, rise=0, hollow=False):
        """Dos biseles y nervadura en una única pasada del buril sobre una cúbica."""
        n = max(3, (n+1)//2) if self.lite else n
        broad = not small and not self.lite
        if broad:
            section = [(-1,-.38),(-.83,.24),(-.14,.86),(.02,1),(.72,.49),(1,-.38)]
            colors = [BODY,metal,LIP,metal,TARNISH]
        else:
            section = [(-1,-.32),(-.045,1),(1,-.32)]
            colors = [metal, BODY if metal == CREST else metal]
        rows = []
        curve = cubic(path)
        for j in range(n+1):
            t = j/n
            p = curve(t)
            axis = (curve(t+.001)-curve(t-.001)).normalized()
            cross = Vector((-axis.y,axis.x))
            amount = max(.01,sin(pi*t))**.68
            w = width(t) if callable(width) else (width*amount*(1.31-t*.74)+tip)
            h = z+rise*t
            row = []
            for k, s in section:
                a, b = p+cross*(k*w)
                d = h+depth*(.4+.6*amount)*s
                if wrap:
                    x, y, zed = wrap(a,b,d)
                else:
                    x, y, zed = side*a, b, d
                row.append(self.point(x,y,zed))
            rows.append(row)
        self.band(rows, colors, (side<0) != hollow)

    def seal(self, x, y, base, w, h, reverse=False):
        # El granate tiene mesa, filete y facetas de esquina. Cada plano
        # refleja por separado al levantar la moneda. El fondo es de niel.
        shape = [(0,-1),(.60,-.48),(1,0),(.60,.48),(0,1),(-.60,.48),(-1,0),(-.60,-.48)]
        sign = -.41 if reverse else 1
        cuts = [(1.,-8 if reverse else -24,INK),(1.,1,BODY),(.87,7,LIP),(.78,8,CREST),
                (.70,3,INK),(.62,4,FACET),(.55,10,FACET),(.41,15,FACET)]
        rows = []
        for a,b in shape+[shape[0]]:
            rows.append([self.point(x+w*r*a,y+h*r*b,base+sign*z) for r,z,m in cuts])
        self.band(rows,[k[2] for k in cuts[:-1]],reverse)
        center = self.point(x,y,base+sign*18)
        for i,(a,b) in enumerate(zip(rows,rows[1:])):
            ids = [a[-1],b[-1],center]
            self.face(ids[::-1] if reverse else ids, [(.5,.5)]*3,
                      EDGE if i in (0,5) else FACET)

    def case(self):
        # El asiento de esmalte se ensancha hacia las seis. Arriba, sólo un labio fino.
        base = [(331,12,TARNISH),(348,1,BODY),(391,1,CREST),(405,9,BODY),
                (423,20,LIP),(425,26,TARNISH),(418,31,INK),(418,36,WIRE),
                (414,41,VAULT),(414,106,TARNISH),(418,111,WIRE),(419,115,INK),
                (418,120,BODY),(429,126,LIP),(430,135,CREST),(427,144,BODY),
                (420,152,LIP),(413,155,BODY),(408,154,TARNISH),(406,148,INK),
                (403,146,LACQUER),(-395,145,WIRE),(-390,150,LIP),
                (-387,151,BODY),(-382,147,TARNISH),(-378,136,INK),(377,127)]
        if self.lite:
            base = [base[i] for i in (0,2,4,6,8,9,10,12,14,16,17,19,20,21,23,24,25,26)]
        self.turn(base,72 if self.lite else 160,
                  opening=lambda t:(72 if self.foe else 90)*max(0,sin(t))**2.12)
        self.disc()

    def disc(self):
        # Disco opaco. Evita que el reverso muestre el retrato invertido.
        n = 64 if self.lite else 128
        c = self.point(0,0,13)
        rim = [self.point(334*cos(tau*i/n),334*sin(tau*i/n),13) for i in range(n)]
        for a,b in zip(rim,rim[1:]+rim[:1]):
            self.face([b,a,c],[(.5,.5)]*3,TARNISH)

    def engraving(self):
        # La distancia recorrida sobre el canto se convierte en ángulo, sin estirar la voluta.
        count = 8
        k = tau/count
        for i in range(count):
            def roll(x,z,r):
                a = pi/2 + k*(i+x/320.)
                return r*cos(a),r*sin(a),z
            def line(path,w=4,m=WIRE,steps=9):
                self.pen(path,w,414,4,m,n=steps,wrap=roll,small=True)
            if self.foe:
                line([(0,50),(88,52),(96,110),(160,96)],6,CREST)
                line([(160,96),(222,110),(242,52),(320,50)],6,CREST)
                line([(0,96),(65,86),(86,38),(160,52)],5)
                line([(160,52),(218,38),(255,86),(320,96)],5)
                if not self.lite:
                    for side in (-1,1):
                        line([(160,49),(160+side*22,78),(160+side*39,84),(160,99)],5,BODY)
                    line([(142,75),(150,73),(164,73),(178,75)],6,LIP,4)
            else:
                line([(0,61),(109,36),(133,122),(212,90)],6,CREST,13)
                line([(212,90),(274,65),(224,39),(201,63)],5,CREST)
                line([(201,63),(188,83),(226,83),(218,67)],4,WIRE)
                line([(224,88),(255,84),(269,54),(320,61)],5)
                if not self.lite:
                    line([(48,61),(65,64),(84,102),(115,98)],7,BODY)
                    line([(109,80),(109,63),(98,55),(85,48)],6,CREST)
                    line([(135,91),(145,68),(131,48),(114,46)],8,WIRE)
                    line([(138,85),(151,64),(171,55),(173,48)],6,CREST)
                    line([(235,96),(277,104),(264,73),(310,75)],6,WIRE)

    def reverse(self):
        # Cuño de vuelta. Se ve al girar en Tallas y no cuesta triángulos en la partida.
        self.turn([(334,11,INK),(328,8,LIP),(322,7,BODY),(317,11,INK),
                   (295,12,CREST),(291,8,WIRE),(287,12,TARNISH),(279,12)])
        for i in range(48):
            angle=tau*i/48
            p=lambda r:(r*cos(angle),r*sin(angle))
            self.pen([p(299),p(302),p(308),p(314)],2,11,-4,
                     LIP if not i%4 else WIRE,n=3,small=True,hollow=True)
        if self.foe:
            # Ojo de la bestia. Dos párpados en espina y pupila rasgada.
            self.turn([(107,11,INK),(93,7,BODY),(88,5,LIP),(84,9,LACQUER),
                       (67,10,INK),(62,8,CREST),(57,11)])
            for s in (-1,1):
                for v in (-1,1):
                    self.pen([(0,133*v),(104*s,134*v),(175*s,63*v),(269*s,0)],
                             18,9,-7,CREST,n=13,hollow=True)
                    for i in range(4):
                        x,y = 42+i*47, 134-i*i*8
                        self.pen([(s*x,v*y),(s*(x+16),v*(y+32)),
                                  (s*(x+13),v*(y+61)),(s*(x-13),v*(y+112-i*12))],
                                 13,10,-6,BODY,n=7,hollow=True)
            # Dos párpados de cobre bruñido rodean un corte de niel.
            for s in (-1,1):
                self.pen([(0,-73),(33,-32),(31,39),(0,73)],
                         9,9,-5,CREST,s,17,hollow=True)
                self.pen([(0,-59),(16,-30),(16,30),(0,59)],
                         lambda t: 12*sin(pi*t)+.4,8,-3,INK,s,13,hollow=True)
        else:
            self.turn([(210,11,INK),(206,6,LIP),(202,9,BODY),(197,11)])
            for i in range(8):
                d = 270 if i%2==0 else 178
                a = tau*i/8
                coords = [(61,-35),(d,0),(61,35)]
                rot = lambda x,y: (x*cos(a)-y*sin(a), x*sin(a)+y*cos(a))
                q = [self.point(*rot(x,y),11) for x,y in coords]
                peak = self.point(*rot(72,0),2)
                self.face([peak,q[1],q[0]],[(.2,.3)]*3,BODY)
                self.face([peak,q[2],q[1]],[(.6,.7)]*3,LIP)
                for side in (-1,1):
                    self.pen([rot(43,side*27),rot(77,side*51),rot(114,side*72),rot(160,side*47)],
                             9,10,-7,CREST,n=7,hollow=True)
            self.turn([(80,11,INK),(72,6,LIP),(67,9,LACQUER),(51,11)])
            # Las puntas de la rosa rematan en el eje torneado del compás.
            self.turn([(50,11,TARNISH),(44,9,WIRE),(40,6,CREST),(34,9,INK),
                       (26,10,BODY),(22,6,LIP),(14,3,CREST),(.5,2)],48)

    def clasps(self):
        for s in (-1,1):
            for v in (-1,1):
                self.pen([(419,86*v),(411,47*v),(361,41*v),(326,0)],12,
                         162,12,BONE,s,10)
            self.pen([(394,-48),(376,-22),(376,22),(394,48)],
                     13,158,11,BONE,s,10)
            self.pen([(402,-52),(390,-21),(390,21),(402,52)],
                     5,156,10,CREST,s,9)

    def sculpture(self, title):
        obj = self.obj(title, self.palette, smooth=True)
        obj['troquel'] = True
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        if not all(e.is_manifold for e in bm.edges):
            raise ValueError(f'Ha quedado una arista abierta en {title}')
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        for edge in bm.edges:
            edge.smooth = edge.calc_face_angle(0.) < .67
        bm.to_mesh(obj.data)
        bm.free()
        return obj

    def release(self, label):
        objects = []
        def block(name,fn):
            part = Die(self.palette, self.lite, self.foe)
            fn(part)
            title = label+' · '+name
            if fn in (wings, jaw):
                objects.append(part.sculpture(title))
            else:
                objects.append(part.piece(title))
        block('Caja y asiento', Die.case)
        block('Cenefa del canto', Die.engraving)
        block('Colmillos' if self.foe else 'Vuelos', jaw if self.foe else wings)
        return objects


def portrait_window(lite):
    """Soporte para el actor. En la web recibe el retrato elegido en partida.
    Las coronas densas caen bajo las plumas y los colmillos, no en la cara.
    """
    rings = 10 if lite else 23
    steps = 72 if lite else 144
    panel = Mesh()
    origin = panel.vert((0,0,.139))
    inner = []
    for i in range(rings):
        t = i/(rings-1)
        radius = .196+.192*(1-(1-t)**1.37)
        outer = [panel.vert((radius*cos(tau*j/steps),radius*sin(tau*j/steps),.139))
                 for j in range(steps)]
        for j in range(steps):
            k = (j+1)%steps
            face = [inner[j],outer[j],outer[k],inner[k]] if i else [origin,outer[j],outer[k]]
            panel.face(face,[(1.,.5)]*len(face))
        inner = outer
    return panel.obj('Ventana del actor',[material('Retrato en juego',222,(.12,.10,.08))])


def bake_relief(objects):
    """Oclusión por vértice, determinista y local. No requiere un mapa de
    sombras adicional por ficha. El exportador VEL1 conserva U como luz.
    """
    from mathutils.bvhtree import BVHTree
    positions, polygons = [], []
    for obj in objects:
        mesh = obj.data
        origin = len(positions)
        positions.extend(v.co.copy() for v in mesh.vertices)
        polygons.extend(tuple(origin+i for i in f.vertices) for f in mesh.polygons)
    bvh = BVHTree.FromPolygons(positions, polygons)
    count = 32
    # Hemisferio de coseno. Las dos caras y el canto tienen planos distintos.
    dome = []
    for i in range(count):
        a = i*2.39996323
        t = (i+.5)/count
        dome.append(Vector((sqrt(t)*cos(a),sqrt(t)*sin(a),sqrt(1-t))))
    down = [Vector((x,y,-z)) for x,y,z in dome]
    reach = .042
    def open_sky(p):
        if .035 < p.z < .111:
            x,y = p.xy.normalized()
            rays = (Vector((x*z-y*u,y*z+x*u,v)) for u,v,z in dome)
            start = p + Vector((x*.00035,y*.00035,0))
        elif p.z <= .035:
            start, rays = p-Vector((0,0,.00035)), down
        else:
            start, rays = p+Vector((0,0,.00035)), dome
        total = 0.
        for ray in rays:
            distance = bvh.ray_cast(start,ray,reach)[3]
            if distance is not None:
                total += 1-distance/reach
        return max(.32,1.-.88*total/count)
    for obj in objects:
        mesh = obj.data
        visibility = [open_sky(v.co) for v in mesh.vertices]
        uv = mesh.uv_layers.new(name='Luz de la talla')
        mesh.uv_layers.active = uv
        cuts = mesh.uv_layers[0].data if obj.get('troquel') else None
        for loop, cell in zip(mesh.loops,uv.data):
            v = cuts[loop.index].uv.y if cuts is not None else .5
            cell.uv = (visibility[loop.vertex_index], v)


def portrait(foe, ogre=False):
    """Sólo para el .blend. En partida la cara la ocupa el actor del puesto."""
    src = ROOT/'services/patio-de-ceniza/original/arte'/('goblin.webp' if foe else 'barbaro/bran.webp')
    if ogre:
        src = src.parent/'bestiario/31afd81e5875ca3a199753a1.webp'
    img = bpy.data.images.load(str(src))
    img.pack()
    m = material('Estampa de muestra', 2, (.43,.25,.19), rough=.68)
    tx = m.node_tree.nodes.new('ShaderNodeTexImage')
    tx.image = img
    tx.location = (-390,220)
    m.node_tree.links.new(tx.outputs[0],m.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    w,h = img.size
    k = min(w,h)*.966
    part = Mesh()
    ring = []
    for i in range(128):
        t = i*tau/128
        ring.append(part.vert((.388*cos(t), .388*sin(t), .139)))
    cy = .5+(.5-(.36 if foe else .06))*(1-min(w,h)/h)
    cx = .5
    if ogre:
        # Mismo recorte que en el expositor de Velada.
        cx, cy = .3215*min(w,h)/w, 1-.018-.3215*min(w,h)/h
        k *= .643
    part.face(ring,[(cx-k/w*x/.776, cy-k/h*y/.776) for x,y,_ in part.pos])
    return part.obj('Retrato intercambiable',[m],False)


def comparison(palettes):
    """Los engastes de la primera versión son desmontables. No duplican el
    trabajo de torno ni forman parte de la geometría de las piezas nuevas."""
    overlays = []
    def mount(name, foe, draw):
        part = Die(palettes[foe], False, foe)
        draw(part)
        models = [part.piece('Comparativa · '+name)]
        bake_relief(models)
        overlays.append(models)

    def studs(part):
        for s in (-1,1):
            part.seal(s*379,0,165,47,45)

    mount('Alas', False, lambda a: a.seal(0,342,163,45,63))
    mount('Fauce', True, lambda a: a.seal(0,353,173,45,63))
    mount('Grapas', False, studs)
    mount('Rosa', False, lambda a: a.seal(0,0,9,42,61,reverse=True))
    mount('Ojo', True, lambda a: a.seal(0,0,11,38,96,reverse=True))
    return overlays


def pedestals(palette, simple):
    disc = Die(palette,simple,True)
    disc.disc()
    core = [disc.piece('Ouroboros · Fondo'),portrait_window(simple)]
    bake_relief(core)
    groups = [core]
    for draw, name in [(collar,'Torno y estrías'), (scales,'Escamas'), (head,'Cabeza')]:
        part = Die(palette,simple,True)
        draw(part)
        group = [part.sculpture('Ouroboros · '+name)]
        bake_relief(group)
        groups.append(group)
    return groups


def quarter(obj):
    """Exportar sólo el primer cuadrante del torno. La copia del taller
    mantiene el metal entero y sus normales originales."""
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    reject = [f for f in bm.faces if any(min(v.co.xy) < -1e-6 for v in f.verts)]
    total = len(bm.faces)
    bmesh.ops.delete(bm,geom=reject,context='FACES')
    if 4*len(bm.faces) != total:
        raise ValueError(f'La labra atraviesa un cuadrante de {obj.name}')
    copy = obj.copy()
    copy.data = obj.data.copy()
    bm.to_mesh(copy.data)
    bm.free()
    scene.collection.objects.link(copy)
    return [copy]


def build():
    front, backs, clips, low = [], [], [], []
    palettes = [alloy(False), alloy(True)]
    for foe, palette in enumerate(palettes):
        title = 'Fauce' if foe else 'Alas'
        main = Die(palette,False,foe)
        front.append(main.release(title))
        back = Die(palette,False,foe)
        back.reverse()
        backs.append([back.piece(title+' · Reverso')])
        clip = Die(palette,False,foe)
        clip.clasps()
        clips.append([clip.piece(title+' · Grapas de selección')])
        low.append(Die(palette,True,foe).release(title+' · Ligera'))
    # Sólo la malla de juego lleva la ventana de muestreo. En el archivo
    # de autor la sustituye el retrato intercambiable con la imagen incluida.
    for i in range(2):
        front[i].append(portrait_window(False))
        low[i].append(portrait_window(True))
        bake_relief(front[i]+backs[i])
        bake_relief(low[i])
    bake_relief(clips[0])
    gems = comparison(palettes)
    # La misma cabeza se monta una, dos, tres o cuatro veces. El navegador
    # ensambla cada variante sólo cuando aparece un actor de ese tamaño.
    bronze = alloy(True,True)
    frames = pedestals(bronze,False)
    frames_low = pedestals(bronze,True)
    full, light = quarter(frames[1][0]), quarter(frames_low[1][0])
    export('peanas',front+[clips[0]]+backs+gems+[frames[0],full]+frames[2:])
    export('peanas-ligeras',low+[clips[0]]+gems[:3]+[frames_low[0],light]+frames_low[2:])
    for group in gems + frames_low + [full,light] + low:
        for obj in group:
            bpy.data.objects.remove(obj,do_unlink=True)
    for group in front + backs + clips + frames:
        for obj in group:
            obj.data.uv_layers.active_index = 0
    for group in front + [frames[0]]:
        bpy.data.objects.remove(group.pop(),do_unlink=True)
    for foe in (False,True):
        parent=bpy.data.objects.new('Fauce · Enemigos' if foe else 'Alas · Héroes',None)
        scene.collection.objects.link(parent)
        parent.location.x = -.5 if foe else .5
        for obj in front[foe]+backs[foe]+clips[foe]+[portrait(foe)]:
            obj.parent=parent
        for obj in clips[foe]:
            obj.hide_set(True)
            obj.hide_render=True
    return [part[0] for part in frames], backs[1][0]


def large_studio(frames, reverse):
    """Segunda escena editable. Mantener el retrato separado de la montura."""
    large = bpy.data.scenes.new('Ouroboros')
    large.unit_settings.system = 'METRIC'
    large.unit_settings.scale_length = .05
    large.view_settings.view_transform = scene.view_settings.view_transform
    large.world = scene.world
    large.render.engine = 'CYCLES'
    large.cycles.samples = 32
    large.render.resolution_x = large.render.resolution_y = 1080
    large.render.resolution_percentage = 100
    large.render.image_settings.file_format = 'PNG'
    for light in scene.objects:
        if light.type == 'LIGHT':
            large.collection.objects.link(light)
    cam = scene.camera.copy()
    cam.data = scene.camera.data.copy()
    cam.data.ortho_scale = 1.035
    large.collection.objects.link(cam)
    large.camera = cam
    floor = bpy.data.collections['Tablero · Pizarra B']
    slate = bpy.data.objects.new('Pizarra B', None)
    slate.instance_type = 'COLLECTION'
    slate.instance_collection = floor
    slate.location.x = .5
    large.collection.objects.link(slate)
    # Una sola talla maestra. El número de cabezas y el giro de la orla
    # se ajustan en el mismo objeto del taller que sostiene las escamas.
    motor = bpy.data.objects.new('Aro de la serpiente', None)
    motor.empty_display_type = 'CIRCLE'
    motor.empty_display_size = .41
    motor["Cabezas"] = 1
    motor.id_properties_ui("Cabezas").update(
        min=1, max=4, description='Número de cabezas de la orla según el tamaño de la criatura')
    large.collection.objects.link(motor)
    disc,border,skin,face = frames
    seal = reverse.copy()
    actor = portrait(True,ogre=True)
    for obj in (disc, actor, border, skin, face, seal):
        for collection in list(obj.users_collection):
            collection.objects.unlink(obj)
        large.collection.objects.link(obj)
        obj.parent = None
        if obj in (disc, actor, seal):
            obj.scale = (.835,.835,1)
        elif obj in (skin, face):
            obj.scale.x = -1
            obj.parent = motor
    for i in range(1,8):
        section = skin.copy()
        section.rotation_euler.z = tau*i/8
        large.collection.objects.link(section)

    def follow_count(curve, expression):
        driver = curve.driver
        var = driver.variables.new()
        var.name = 'n'
        var.type = 'SINGLE_PROP'
        var.targets[0].id = motor
        var.targets[0].data_path = '["Cabezas"]'
        driver.expression = expression

    heads = [face] + [face.copy() for i in range(3)]
    for i, obj in enumerate(heads):
        if i:
            large.collection.objects.link(obj)
            for prop in ('hide_viewport','hide_render'):
                follow_count(obj.driver_add(prop), f'n <= {i}')
        # Cámara desde +Y. Invertir el sentido respecto al plano de pantalla.
        follow_count(obj.driver_add('rotation_euler',2),
                     f'-{tau*i}/n - {pi/4}*(1-n%2)')
    large.view_layers[0].objects.active = motor


def floor_tiles():
    """La misma pizarra de Velada, sólo para ver la escala en el archivo de autor."""
    sys.path.insert(0, str(ROOT/'scripts/blender/losas'))
    from cantera import PASO, objeto, muestra, LADO
    from estudio import acabado
    floor = bpy.data.collections.new('Tablero · Pizarra B')
    scene.collection.children.link(floor)
    slate = acabado(ROOT/'services/patio-de-ceniza/relieve/pizarra.webp')
    # Las fichas se modelan en unidades de casilla. Mantener el relieve de 90 µm.
    for node in slate.node_tree.nodes:
        if node.type == 'BUMP':
            node.inputs['Distance'].default_value /= PASO
    stone = objeto('Pizarra')
    for x in range(-1, 3):
        for y in range(-1, 2):
            tile = muestra(stone, slate, x, y, (x + 1 + 4*(y+1)) % (LADO*LADO))
            tile.scale = (1/PASO,)*3
            tile.location = (x-.5, y, 0)
            tile.users_collection[0].objects.unlink(tile)
            floor.objects.link(tile)
    bpy.data.meshes.remove(stone)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, -.16))
    bed = bpy.context.object
    bed.name = 'Lecho de las losas'
    bed.dimensions = (4, 3, .095)
    bed.data.materials.append(material('Hendidura', 0, linear('191511'), metallic=0, rough=.92))
    bed.users_collection[0].objects.unlink(bed)
    floor.objects.link(bed)
    bed.select_set(False)


def studio(frames, reverse):
    floor_tiles()
    for label, power, pos, size, tint in (
        ('Ventana', 48, (1.3, .7, 1.65), 1.55, (1,.87,.70)),
        ('Contraluz', 31, (-1.6,-1.3,1.35), 1.7, (.69,.84,1)),
        ('Rebote', 17, (-.5,1.9,.45), 1.05, (1,.73,.47))):
        light=bpy.data.lights.new(label,'AREA')
        light.energy=power
        light.size=size
        light.color=tint
        light.shape='DISK'
        obj=bpy.data.objects.new(label,light)
        scene.collection.objects.link(obj)
        obj.location=pos
        obj.rotation_euler=(-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    data=bpy.data.cameras.new('Dos cuños')
    cam=bpy.data.objects.new('Dos cuños',data)
    scene.collection.objects.link(cam)
    cam.location=(0,1.95,2.77)
    cam.rotation_euler=(Vector((0,0,.074))-cam.location).to_track_quat('-Z','Y').to_euler()
    scene.camera=cam
    data.type='ORTHO'
    data.ortho_scale=2.16
    scene.render.engine='CYCLES'
    scene.cycles.samples=16
    scene.render.resolution_x=1440
    scene.render.resolution_y=820
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            sp=area.spaces.active
            sp.region_3d.view_distance=1.5
            sp.region_3d.view_location=Vector((0,0,.075))
            sp.region_3d.view_rotation=cam.rotation_euler.to_quaternion()
            sp.shading.color_type='TEXTURE'
            sp.overlay.show_overlays=False
    large_studio(frames,reverse)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(LIB/'Peanas.blend'),compress=True)


studio(*build())
