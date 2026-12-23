"""Taller de Bran · piezas a escala del encaje y punzones para la madera.

Blender en segundo plano. La coordenada +Y corresponde al borde del jugador.
Los aros se construyen por secciones y la exportación usa las caras evaluadas
de Blender, incluidos el bisel y la triangulación de las caras no convexas.
"""

import base64
import json
from math import cos, sin, tau, pi
from pathlib import Path
from struct import pack

import bpy
import bmesh
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[3]
OUTPUT = ROOT / 'services' / 'patio-de-ceniza' / 'relieve' / 'talla-bran.json'
STUDIO = ROOT / 'docs' / 'design' / 'references' / 'velada-bran'
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.name = 'Fuelles y sellos de Bran'
sc.unit_settings.system = 'METRIC'
sc.unit_settings.scale_length = .035
# El mate de los pigmentos y el pulido de las aristas se conservan en WebGL.
PIGMENTS = [
    ('Escoria', '211916'), ('Bronce tostado', '6e4125'), ('Oro viejo', 'ba8545'),
    ('Oro bruñido', 'e5bc77'), ('Granate', '681319'), ('Granate claro', 'a82b1d'),
    ('Rubí oscuro', '41090f'), ('Marfil', 'f2dfb6'), ('Noche', '17332d'),
    ('Cuero', '643423'), ('Corcho', 'ac7047'), ('Vellón', 'ceaf7c'),
    ('Lienzo', 'eee2ca'), ('Peltre', '887769'), ('Lacre', 'a03023'),
    ('Pátina verde', '143731')
]
MAT = []
for i, (name, rgb) in enumerate(PIGMENTS):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = [pow(b / 255, 2.2) for b in bytes.fromhex(rgb)] + [1]
    mat.use_nodes = True
    node = mat.node_tree.nodes.get('Principled BSDF')
    node.inputs['Base Color'].default_value = mat.diffuse_color
    node.inputs['Metallic'].default_value = .78 if i in (1, 2, 3, 13) else .05
    node.inputs['Roughness'].default_value = .32 if i in (3, 4, 5, 6) else .66
    MAT.append(mat)


def table(name, at):
    global group
    group = bpy.data.collections.new(name)
    sc.collection.children.link(group)
    group.instance_offset = Vector(at)
    groups.append(group)


def add(name, pts, faces, metals, matrix=None, bevel=0):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(pts, [], faces)
    for m in MAT:
        mesh.materials.append(m)
    for p, m in zip(mesh.polygons, metals, strict=True):
        p.material_index = m
    if matrix is not None:
        mesh.transform(matrix)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=.00008)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = group.instance_offset
    group.objects.link(obj)
    if bevel:
        mod = obj.modifiers.new('Desgaste del canto', 'BEVEL')
        mod.width = bevel
        mod.segments = 2 if bevel > .035 else 1
        mod.limit_method = 'ANGLE'
    return obj


def loft(name, rings, bands, caps=None, *, matrix=None, closed=False, bevel=0):
    pts = sum(rings, [])
    n = len(rings[0])
    faces, metals = [], []
    for i, index in enumerate(bands):
        j = (i+1) % len(rings)
        for k in range(n):
            l = (k+1) % n
            faces.append((n*i+k, n*i+l, n*j+l, n*j+k))
            metals.append(index[k % len(index)] if isinstance(index, tuple) else index)
    if caps:
        for i, material in zip((0, len(rings)-1), caps):
            if material is not None:
                faces.append(tuple(range(n*i, n*(i+1))))
                metals.append(material)
    assert len(bands) == len(rings) - int(not closed)
    return add(name, pts, faces, metals, matrix, bevel)


def polygon(n, r, h, phase=0, ratio=1):
    return [(cos(phase+tau*i/n)*r, sin(phase+tau*i/n)*r*ratio, h) for i in range(n)]


def lathe(name, n, sections, caps=None, matrix=None, phase=0, ratio=1, closed=False):
    return loft(name, [polygon(n, r, z, phase, ratio) for r, z, m in sections],
                [m for r, z, m in sections][:len(sections)-int(not closed)], caps,
                closed=closed, matrix=matrix)


def chamfer(x, y, h, r):
    return [(-x+r, -y, h), (x-r, -y, h), (x, -y+r, h), (x, y-r, h),
            (x-r, y, h), (-x+r, y, h), (-x, y-r, h), (-x, -y+r, h)]


def plaque(name, points, z, h, m, matrix=None, bevel=0):
    return loft(name, [[(x,y,p) for x,y in points] for p in (z, z+h)], [m],
                [m, m], matrix=matrix, bevel=bevel)


def move(x, y, z):
    return Matrix.Translation(Vector((x, y, z)))


def rot(rad, axis='Z'):
    return Matrix.Rotation(rad, 4, axis)


groups = []

# Un dado pétreo. La misma talla en las seis caras evita asignar un valor de
# ataque antes de conocer el perfil de la pieza que se está usando.
table('furia', (-1.6, 1, .52))
loft('Granate en bruto', [chamfer(.466, .466, z, .102) for z in (-.466, .466)],
     [(4, 5)], [4, 4], bevel=.048)
for face in (Matrix.Identity(4), rot(pi,'X'), rot(pi/2,'X'), rot(-pi/2,'X'),
             rot(pi/2,'Y'), rot(-pi/2,'Y')):
    loft('Filete de cobre', [chamfer(r,r,h,k) for r,h,k in (
        (.403,.464,.11),(.394,.473,.109),(.379,.475,.1),(.369,.471,.1),
        (.355,.469,.1),(.339,.472,.093),(.323,.47,.091))],
        [1,2,3,6,2,6], [None,6], matrix=face)
    for i in (-1,0,1):
        m = face @ rot(.31) @ move(i*.153, i*.013, 0)
        size = .274 if i==0 else .19
        # Dos planos por corte para que el brillo siga a la cámara.
        pts = [(0,-size,.477),(.054,-.057,.477),(.034,.12,.477),
               (-.011,size,.477),(-.052,.049,.477),(-.043,-.114,.477),
               (.008,-.081,.495),(-.011,.092,.494)]
        faces = [(0,1,6),(1,2,7,6),(2,3,7),(3,4,7),(4,5,6,7),(5,0,6)]
        add('Zarpazo', pts, faces, [3,3,2,3,7,7], m)
    for j in range(4):
        plaque('Diente', [(-.236,-.295),(-.294,-.234),(-.184,-.19)],
               .473,.012, 2, face @ rot(j*pi/2))

# Pie común de bronce con canto estriado y un campo hundido de pátina.
# Los relieves tienen su propia malla para cambiar un talento sin repetir
# la base ni su sombra. La cara gastada lleva la marca de los tres cortes.
table('talento', (0, 1, 0))
lathe('Cospel de bronce', 36, [
    (.421,0,1),(.48,.015,2),(.495,.031,0),(.494,.076,1),
    (.497,.084,2),(.493,.095,3),(.471,.114,1),(.456,.115,1),
    (.429,.113,2),(.416,.131,3),(.409,.135,2),(.399,.135,1),
    (.39,.123,0),(.384,.098,0),(.371,.09,15)],
    (1,15), phase=pi/36)
lathe('Estrías del canto', 72, [(.495,.035,(2,1,1)),(.497,.076,0)], phase=pi/36)
for i in range(32):
    m=rot(tau*i/32)
    if i%8==0:
        plaque('Punta del norte',[(0,-.483),(.031,-.445),(0,-.395),(-.031,-.445)],
               .112,.018,3,m,bevel=.004)
    else:
        plaque('Punzón',[(-.008,-.46),(.008,-.46),(.012,-.432),(-.005,-.432)],
               .112,.009,2,m)


def tallar(nombre, puntos, *, z=.094, h=.049, m=3, matriz=None, bisel=.007):
    # Espacio de dibujo −32…32. Se conserva el corte al proyectar a 24 px.
    coords=[(x*.01,y*.01) for x,y in puntos]
    return plaque(nombre,coords,z,h,m,matriz,bisel)


def par(nombre, vertices, **args):
    for signo in (-1, 1):
        tallar(nombre,[(x*signo,y) for x,y in vertices],**args)


# Fuerza. Los nudillos quedan a distinta altura y el pulgar cierra la mano.
table('fuerza', (-1.6, -2.35, 0))
m=rot(.36)
tallar('Muñequera',[(-14,18),(14,18),(17,26),(12,30),(-12,30),(-17,26)],m=2,matriz=m)
tallar('Filete',[(-14,20),(14,20),(14,23),(-14,23)],z=.141,h=.014,m=7,matriz=m)
tallar('Puño',[(-21,-3),(-7,-8),(20,-6),(23,3),(13,14),(12,17),(-12,17),
               (-14,12),(-22,5)],matriz=m,m=2)
for i in range(4):
    x=-16.3+10.7*i
    y=[-19,-26,-25,-21][i]
    b=[-6,-6,-5,-3][i]
    tallar('Nudillo',[(x-4.6,y+3),(x-2,y),(x+2,y),(x+4.4,y+2),(x+4.4,b),
                      (x,b+2),(x-4.6,b)],matriz=m,z=.137,h=.049,m=3)
    tallar('Luz del nudillo',[(x-3,y+3),(x,y+1),(x+2,y+2),(x-2,y+5)],
           matriz=m,z=.183,h=.006,m=7,bisel=0)
tallar('Pulgar',[(-24,4),(-26,-6),(-19,-11),(-11,-9),(6,-3),(5,1),(-1,5),
       (-11,3),(-4,9),(-9,14),(-17,11)],matriz=m,z=.182,h=.034,m=7)
tallar('Pliegue',[(4,6),(15,0),(7,8),(6,13),(4,12)],matriz=m,z=.143,h=.008,m=1,bisel=0)

# Dos huellas asimétricas. Se ven los tacos del talón y la costura delantera.
table('atletismo', (0, -2.35, 0))
for i in [-1,1]:
    m=move(.121*i,.08*i,0) @ rot(.31) @ Matrix.Diagonal(Vector((i,1,1,1)))
    tallar('Suela de marcha',[(-9,-12),(-8,-18),(-4,-21),(2,-21),(8,-16),
           (10,-9),(9,-3),(5,7),(-6,7),(-6,2),(-9,-4)],matriz=m,m=3)
    tallar('Tacón',[(-6,11),(6,11),(7,17),(3,21),(-3,21),(-6,19)],matriz=m,m=7)
    for y in (-10,-4):
        tallar('Costura',[(-7,y),(0,y-3),(7,y),(6,y+2),(0,y),(-7,y+2)],z=.142,h=.008,m=1,matriz=m,bisel=0)
    tallar('Puntera',[(-8,-14),(-4,-19),(1,-20),(6,-16),(1,-17),(-3,-16)],
           z=.142,h=.011,m=7,matriz=m,bisel=0)

# Intimidación. La boca del lobo en negativo y los dos colmillos en marfil.
table('intimidacion', (1.45, -2.35, 0))
par('Arco del hocico',[(0,-22),(10,-21),(23,-15),(30,-7),(29,-4),
    (21,-7),(12,-9),(0,-7)],m=2)
tallar('Trufa',[(-10,-19),(0,-21),(10,-19),(6,-14),(0,-10),(-6,-14)],
       m=0,z=.141,h=.02)
par('Colmillo',[(13,-6),(22,-4),(23,2),(21,13),(12,24),(12,21),(14,10)],m=7,h=.078)
par('Raíz',[(13,-6),(21,-4),(22,0),(16,-1)],m=3,z=.17,h=.011,bisel=0)
par('Diente',[(1,-5),(10,-6),(7,3),(5,5)],m=3,h=.058)
par('Mandíbula',[(1,19),(11,17),(9,22),(1,25)],m=2)

table('supervivencia', (2.9, -2.35, 0))
m=rot(.55)
tallar('Tallo',[(-2,33),(-1,-18),(2,-19),(2,29)],matriz=m)
for i in (-1,1):
    for j in (0,1):
        tallar('Hoja',[(x*i,y+j*17) for x,y in [(2,1),(6,-9),(18,-16),
               (21,-17),(18,-6),(11,0)]],matriz=m,m=3)
        tallar('Nervio',[(x*i,y+j*17) for x,y in [(4,0),(17,-13),(10,-3)]],
               matriz=m,m=1,z=.141,h=.009,bisel=0)
tallar('Brotes',[(-6,-20),(-3,-28),(0,-34),(5,-24),(5,-17),(0,-9)],matriz=m,m=7)

table('potion', (1.45, 1, 0))
vial = move(.009,.093,.327) @ rot(-.58) @ rot(pi/2-.12,'X')
lathe('Redoma carmesí',24,[
    (.145,-.31,6), (.214,-.283,4),(.292,-.199,5),(.32,-.085,(4,4,5,4,4,5)),
    (.32,.063,5),(.304,.128,4),(.25,.213,5),(.149,.251,4),(.119,.289,6),
    (.118,.4,4),(.143,.427,0)],(6,5),vial)
lathe('Pie labrado',16,[(.174,-.321,3),(.231,-.29,1),(.236,-.271,3),(.245,-.251,0)],
      (1,None),vial)
lathe('Fondo de latón',16,[(.174,-.321,3),(.147,-.328,2),(.128,-.329,1),
      (.086,-.325,2),(.017,-.343,1)],(None,3),vial)
lathe('Cuello de la redoma',16,[(.137,.262,1),(.156,.279,3),(.154,.307,1),
    (.133,.321,1),(.132,.36,3),(.165,.37,2),(.165,.407,3),(.148,.423,0)],
      (None,1),vial)
lathe('Tapón de corcho',12,[(.103,.417,9),(.109,.455,10),(.104,.526,11),(.084,.54,0)],
      (None,10),vial)
for i in range(6):
    # Costillas del armazón, adheridas a la curvatura de la botella.
    ribs = [[(cos(a)*r,sin(a)*r,z) for a in (-.064,.064,.064,-.064)]
            for r,z in [(.219,-.29),(.302,-.203),(.333,-.08),(.333,.078),
                        (.306,.15),(.255,.219),(.144,.28)]]
    for ring in ribs:
        for ix in [2,3]:
            x,y,z = ring[ix]
            ring[ix] = (x*.923,y*.923,z)
    loft('Guías del frasco', ribs, [2,2,2,2,2,2], matrix=vial@rot(pi/6+i*pi/3))
m = vial @ rot(-pi/2,'X') @ move(0,0,.309)
lathe('Lacre del frasco',10,[(.143,-.035,2),(.157,.017,3),(.132,.039,0),(.117,.037,0)],
      (1,4),m)
plaque('Gota de marfil',[(0,-.096),(.026,-.024),(.058,.024),(.05,.06),(0,.078),
       (-.05,.06),(-.058,.024),(-.026,-.024)], .039,.013,7,m)
for j in range(16):
    pos=vial@rot(tau*j/16)
    plaque('Dentado del cuello',[(.144,-.011),(.161,-.011),(.163,.011),(.144,.011)],.368,.034,1,pos)
table('bandage', (-1.6, -1, 0))
roll = move(-.074,-.068,.3) @ rot(-.49) @ rot(.63,'Y')
lathe('Rollos de lino', 18, [(.075,-.3,1),(.26,-.3,11),(.322,-.276,12),
      (.315,-.133,11),(.336,-.116,12),(.335,.03,11),(.312,.044,12),
      (.31,.23,11),(.285,.256,12),(.076,.256,1)], closed=True, matrix=roll)
for i in range(4):
    r=.103+i*.047
    lathe('Canto de la venda', 18,[(r,.257,11),(r+.023,.269,12),(r+.038,.258,11)],
          matrix=roll)
for i in range(8):
    z=.067+.023*i
    lathe('Trama del rollo',18,[(.313,z,11),(.315,z+.006,12),(.312,z+.011,12)],
          matrix=roll)
lathe('Nudo',18,[(.338,-.082,9),(.344,-.048,10),(.344,.004,9),(.341,.03,1)],
      matrix=roll)
tail = [(-.284,.104),(-.086,.375),(.29,.446),(.456,.237),(.43,.11),(.099,.185)]
plaque('Extremo suelto',tail,0,.048,12,bevel=.014)
plaque('Marca del tejedor',[(-.01,.359),(.3,.421),(.321,.389),(.02,.319)],
       .048,.009,14)
table('scroll', (0,-1,0))
for i in (-1,1):
    stick = rot(.39) @ move(0,i*.311,.104) @ rot(pi/2,'Y')
    lathe('Cilindro de pergamino',12,[(.067,-.358,11),(.106,-.33,12),(.106,.33,11),
          (.068,.359,0),(.049,.353,9),(.047,.285,1)], (9,9),stick)
    for k in (-1,1):
        lathe('Cantonera',12,[(.108,k*.268,2),(.111,k*.303,3),
              (.103,k*.321,1)],matrix=stick)
loft('Pergamino', [[(-.29,y,h),(.29,y,h),(.29,y,h-.024),(-.29,y,h-.024)]
       for y,h in [(-.31,.155),(-.145,.077),(0,.068),(.134,.075),(.31,.155)]],
       [11,11,11,11],(11,11),matrix=rot(.39))
plaque('Escarcela',[(-.31,-.051),(.31,-.051),(.31,.051),(-.31,.051)],
       .082,.024,14,rot(.39))
lathe('Sello real',16,[(.135,.079,4),(.144,.136,14),(.115,.161,4),
      (.104,.17,14),(.097,.168,4),(.09,.158,0)],(9,4),rot(.39))
plaque('Rombo del sello',[(0,-.091),(.054,0),(0,.091),(-.054,0)],.159,.012,3,rot(.39))

table('cambio', (1.45,-1,0))
lathe('Cabezal', 20,[(.442,0,1),(.516,.056,(1,2)),(.514,.128,3),
      (.487,.153,2),(.429,.171,1),(.396,.18,3),(.379,.162,0)], (1,8))
for i in range(2):
    plaque('Pasador',[(-.267,-.088),(-.116,-.214),(.109,-.214),(.109,-.307),
        (.314,-.151),(.104,.009),(.104,-.101),(-.09,-.101),(-.185,-.053)],
        .161,.045,3,rot(pi*i),.008)
lathe('Eje central', 10,[(.049,.163,1),(.049,.201,3),(.031,.214,0)],(1,2))


def export(group):
    # La conectividad se comparte entre los troqueles. Nueve bytes como
    # máximo por punto. Las normales planas se recuperan al componer la malla.
    vertices, faces, ids = bytearray(),bytearray(),{}
    dg = bpy.context.evaluated_depsgraph_get()
    for obj in group.objects:
        evaluated = obj.evaluated_get(dg)
        me = evaluated.to_mesh()
        me.calc_loop_triangles()
        for tri in me.loop_triangles:
            f = []
            for v in tri.vertices:
                p = tuple(round(vv*4096) for vv in me.vertices[v].co)
                if p not in ids:
                    ids[p] = len(ids)
                    vertices.extend(pack('<hhh', *p))
                f.append(ids[p])
            if len(set(f)) == 3:
                faces.extend(pack('<HHHB', *f, tri.material_index))
        evaluated.to_mesh_clear()
    assert len(ids)<65536
    print(group.name, len(ids), 'vértices', len(faces)//7, 'triángulos')
    return base64.b64encode(pack('<H',len(ids))+vertices+faces).decode('ascii')


STUDIO.mkdir(exist_ok=True,parents=True)
bpy.context.view_layer.update()
data = {g.name:export(g) for g in groups}
data['paleta'] = [c for m,c in PIGMENTS]
OUTPUT.write_text(json.dumps(data, ensure_ascii=True, indent=2)+'\n', encoding='utf8')
sc.world = bpy.data.worlds.new('Taller')
sc.world.color = (.042,.032,.026)
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(STUDIO/'Piezas de Bran.blend'),compress=True)
