"""Fichas A y D. Ejecutar con Blender 4.5 en segundo plano desde el repositorio.

Los dos tornos comparten una estampa plana. Las dos densidades de malla
conservan el mismo óleo. Para abrir las antiguas tallas del estudio sólo en
Blender se puede añadir -- --estudio-relieve al comando.
"""
from math import cos, sin, tau
from pathlib import Path
import sys
import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from malla import Mesh, export, material, save, start
from acabados_taller import grano
from profundidad_peanas import ART, PORTRAITS, SAMPLES, sample

PLANE = .101
RADIUS = .414
FRAME = .84
MOLDS = ('Ogro', 'Cíclope', 'Trol', 'Duende', 'Goblin', 'Bran')


def polish(field, n):
    """Quitar escalones de la estimación sin borrar el labio ni los colmillos."""
    for _ in range(n):
        for axis in (0, 1):
            t = np.pad(field, 1, mode='edge')
            if axis:
                field = (t[1:-1, :-2] + t[1:-1, 2:] + 2 * field) * .25
            else:
                field = (t[:-2, 1:-1] + t[2:, 1:-1] + 2 * field) * .25
    return field


def carve(u, v, r, name, data, lite):
    # La perspectiva del óleo exagera el hombro del ogro. Repartir el espesor
    # a mano entre cráneo, pómulos y mandíbula, por delante de la armadura.
    def lens(cx, cy, width, height, slope=0):
        x, y = u-cx, v-cy
        a, b = cos(slope), sin(slope)
        return np.exp(-(((a*x+b*y)/width)**2 + ((a*y-b*x)/height)**2))

    def stroke(points, width):
        d = np.ones_like(u)
        for (x, y), (x1, y1) in zip(points, points[1:]):
            a, b = x1-x, y1-y
            f = np.clip(((u-x)*a+(v-y)*b)/(a*a+b*b), 0, 1)
            d = np.minimum(d, (u-x-f*a)**2 + (v-y-f*b)**2)
        return np.exp(-d / width**2)

    field = data[name].astype(float)/4095
    soft = sample(polish(field, 38), u, v)
    detail = sample(polish(field, 5), u, v)
    base = .73*soft + .27*detail
    height = .064 * base
    if name == 'Ogro':
        height = base * (.026 + .046*lens(.32, .485, .335, .49, -.22))
        height += .021*lens(.26,.32,.222,.218) + .022*lens(.3,.84,.215,.165,-.37)
        height += .013*lens(.426,.526,.126,.069,-.46)
        height += .022*stroke([(.085,.45),(.16,.439),(.242,.418),(.328,.353),(.401,.326)],.046)
        height -= .014*lens(.397,.417,.057,.032,-.48)+.011*lens(.15,.517,.046,.029,-.27)
        height += .044*lens(.26,.532,.078,.07,-.24)+.017*lens(.25,.471,.046,.098,-.48)
        height -= .009*lens(.226,.58,.026,.014,.28) + .009*lens(.331,.537,.027,.014,-.66)
        height -= .014*lens(.352,.704,.153,.048,-.392)
        height += .016*lens(.356,.773,.14,.042,-.323)
        height += .025*stroke([(.264,.78),(.201,.79),(.151,.752)],.021)
        height += .027*stroke([(.499,.695),(.503,.655),(.487,.609)],.020)
        height += .013*stroke([(.576,.25),(.653,.176),(.67,.28),(.656,.364)],.032)
    elif name == 'Cíclope':
        height = base*(.03+.048*lens(.505,.412,.322,.447))
        height += .027*lens(.49,.41,.224,.28)
        height += .014*lens(.483,.204,.186,.06,-.48)
        height -= .023*lens(.476,.314,.095,.089)
        height += .034*lens(.487,.312,.046,.046)
        height += .011*stroke([(.42,.346),(.464,.364),(.512,.35),(.55,.307)],.021)
        height -= .048*lens(.504,.59,.10,.138,.31)
        height += .021*lens(.526,.501,.102,.049,-.21)
        height += .013*stroke([(.4,.55),(.476,.567),(.574,.547)],.019)
        height += .019*lens(.48,.707,.123,.052,-.15)
    elif name == 'Trol':
        height = base*(.028+.047*lens(.31,.44,.302,.366))
        height += .027*lens(.266,.395,.215,.176)
        height += .022*lens(.169,.488,.135,.077,-.43)
        height -= .017*lens(.257,.306,.058,.032,-.36)
        height += .023*lens(.236,.252,.132,.052,-.365)
        height += .036*stroke([(.486,.584),(.503,.68),(.446,.809),(.374,.851),(.255,.828)],.044)
        height -= .018*lens(.218,.677,.155,.037,-.13)
        height += .018*stroke([(.62,.208),(.69,.117),(.822,.033)],.046)
    elif name == 'Bran':
        # La perspectiva de Bran coloca el hombro por delante del busto.
        # Levantar la cabeza completa sin engrosar la cadena que le cruza.
        height = base*(.027+.072*lens(.389,.321,.279,.298))
        height += .021*lens(.383,.197,.09,.028,-.36)
        height -= .012*lens(.4,.219,.045,.02,-.29)
        height += .033*stroke([(.488,.198),(.545,.265),(.516,.277)],.035)
        height += .022*lens(.375,.301,.088,.05,-.27)
        height += .015*lens(.515,.391,.083,.045,-.2)
        height += .023*lens(.506,.486,.118,.053,-.24)
        height += .013*lens(.145,.36,.038,.058,-.32)
    elif name == 'Duende':
        height = base*(.026+.049*lens(.54,.399,.243,.281))
        height += .023*lens(.527,.444,.195,.214)
        height += .021*stroke([(.46,.345),(.588,.41),(.68,.423)],.032)
        height -= .015*lens(.49,.4,.048,.03,.47) + .012*lens(.651,.462,.035,.02)
        height += .035*stroke([(.58,.47),(.578,.56),(.552,.641)],.041)
        height += .022*lens(.48,.642,.059,.042)
        height += .011*lens(.634,.147,.061,.163,.06)
    elif name == 'Goblin':
        height += .027*lens(.521,.416,.249,.268)
        height += .016*lens(.353,.364,.099,.022,.535)
        height += .016*lens(.711,.353,.108,.022,-.52)
        height += .037*stroke([(.535,.382),(.547,.51)],.052)
        height -= .014*lens(.538,.55,.129,.027)
        height += .028*lens(.536,.642,.083,.042)
        height += .016*lens(.555,.19,.26,.039,-.365)
    # El relieve desaparece bajo el labio del aro, en todos los ángulos.
    t = np.clip((1-r)/.256, 0, 1)
    z = np.maximum(0, height) * t*t*(3-2*t)
    z = polish(z, 1 if lite else 2)
    return z * np.minimum(1., (1.-r)*30).clip(min=0)


def cuts(z):
    """Oclusión por el horizonte de la talla en ocho direcciones."""
    n = len(z)
    dz = FRAME/(n-1)
    shade = np.zeros_like(z)
    steps = sorted(set(max(1, round(d*(n-1))) for d in (.012, .023, .048, .096, .172)))
    pad = max(steps)
    edges = np.pad(z, pad, mode='edge')
    for dx, dy in [(1,0),(1,1),(0,1),(-1,1),(-1,0),(-1,-1),(0,-1),(1,-1)]:
        horizon = np.zeros_like(z)
        for d in steps:
            i, j = pad+dy*d, pad+dx*d
            slope = (edges[i:i+n,j:j+n] - z)/(d*dz*np.hypot(dx,dy))
            horizon = np.maximum(horizon, slope)
        shade += horizon**2/(1.+horizon**2)
    return np.clip(1.-shade*.152,.55,1.)


def plate(name, data, lite):
    mesh = Mesh()
    photo = []
    if name:
        n = 43 if lite else 97
        a, b = np.meshgrid(*([np.linspace(-1, 1, n)]*2))
        x = a*np.sqrt(1-b*b*.5)
        y = b*np.sqrt(1-a*a*.5)
        r = np.hypot(x, y)
        x, y = x*RADIUS, y*RADIUS
        relief = carve(.5+x/FRAME, .5+y/FRAME, r, name, data, lite)
        light = cuts(relief)
        # Compensar parte del escorzo en la talla (sin seguir la cámara).
        # En la nariz y el labio se conserva el espacio de la boca al girar.
        relief_y = y + .33*polish(relief, 2 if lite else 8)*(1-r**6)
        assert np.all(np.diff(relief_y,axis=0)>0)
        uv = []
        for i in range(n):
            for j in range(n):
                mesh.vert((x[i,j], relief_y[i,j], PLANE + relief[i,j]))
                photo.append((x[i,j], y[i,j]))
                uv.append((light[i,j],.5-y[i,j]/FRAME))
        for i in range(n-1):
            for j in range(n-1):
                k = n*i+j
                ids = [k,k+1,k+n+1,k+n]
                mesh.face(ids,[uv[v] for v in ids])
    else:
        n = 88 if lite else 192
        mesh.vert((0,0,PLANE))
        for i in range(n):
            a = tau*i/n
            mesh.vert((RADIUS*cos(a),RADIUS*sin(a),PLANE))
        for i in range(n):
            mesh.face([0, i+1, 1+(i+1)%n], [(.5,.5)]*3)
    # El visor reconstruye las UV en coordenadas locales. En Blender se guarda
    # el recorte real para poder retocar la escultura con el óleo a la vista.
    title = ('D · '+name) if name else 'A · Estampa'
    pigment = material(title, 236, (.37,.23,.09), rough=.745)
    obj = mesh.obj(title,[pigment])
    path, left, top, size = PORTRAITS[name or 'Bran']
    if not name:
        top = 0  # el encuadre nuevo de Bran conserva toda la frente
    nt = pigment.node_tree
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = bpy.data.images.load(str(ART / path),check_existing=True)
    if not tex.image.packed_file:
        tex.image.pack()
    tex.location = (-365,295)
    nt.links.new(tex.outputs['Color'],nt.nodes.get('Principled BSDF').inputs['Base Color'])
    if not lite:
        obj.data.uv_layers.new(name='Óleo')
        obj.data.uv_layers.active_index = 1
        uv = obj.data.uv_layers.active
        uv.active_render = True
        w, h = tex.image.size
        for loop, corner in zip(obj.data.loops,uv.data):
            i = loop.vertex_index
            x, y = photo[i] if photo else mesh.pos[i][:2]
            corner.uv = ((left+(.5+x/FRAME)*size)/w, 1-(top+(.5+y/FRAME)*size)/h)
        obj.data.uv_layers.active_index = 0
    return obj


def lathe(dark, lite):
    # Perfil de la pieza de abajo arriba. Radio, altura, material del paño que
    # sigue, acceso a la luz, y profundidad del moleteado en esa sección.
    mesh = Mesh()
    mats = [
        material('Cobre viejo',237,(.37,.132,.069),metallic=.77,rough=.52),
        material('Canto pulido',238,(.61,.26,.115),metallic=.74,rough=.38),
        material('Arista',239,(.822,.441,.246),metallic=.8,rough=.36),
        material('Pátina',211,(.103,.042,.022),metallic=.57,rough=.59),
        material('Bronce pavonado',234,(.285,.159,.059),metallic=.77,rough=.39),
        material('Madera oscura',235,(.047,.018,.006),rough=.76),
    ]
    # La madera es lisa. Con 128 lados la desviación del perfil queda
    # por debajo de un cuarto de píxel incluso a 700 px de radio.
    n = (72 if lite else 128) if dark else (168 if lite else 448)
    profile = ([
        # Dos labios de bronce envuelven el alma torneada. Un surco en
        # sombra separa la boca de la estampa de la arista que toma luz.
        (.360,.008,5,.79,0),(.38,.008,4,.86,0),(.382,.003,4,.86,0),
        (.418,.003,4,.82,0),(.425,.006,4,.91,0),(.428,.011,4,.97,0),
        (.428,.015,4,.96,0),(.426,.019,4,.74,0),(.423,.020,5,.50,0),
        (.422,.023,5,.77,0),(.423,.028,5,.92,0),(.424,.060,5,.98,0),
        (.423,.067,5,.87,0),(.423,.071,4,.51,0),(.426,.073,4,.67,0),
        (.426,.078,4,.73,0),(.429,.081,4,.96,0),(.430,.091,4,1.,0),
        (.429,.100,4,1.,0),(.426,.106,4,1.,0),(.422,.109,4,1.,0),
        (.418,.109,4,.96,0),(.416,.108,4,.82,0),(.414,.106,4,.50,0),
        (.412,.106,4,.61,0),(.409,.108,4,.95,0),(.407,.108,4,1.,0),
        (.405,.105,4,.76,0),(.404,.102,4,.55,0),(.403,.099,4,.41,0),
        (.401,.094,5,.43,0)
    ] if dark else [
        (.373,.009,3,.84,0),(.38,.009,3,.81,0),(.382,.006,0,.84,0),
        (.412,.004,0,.89,0),(.42,.006,1,.92,0),(.428,.012,0,.92,0),
        (.428,.017,0,.76,0),(.429,.021,0,.93,1),(.429,.079,0,1.,1),
        (.429,.082,3,.85,.85),(.427,.085,0,.65,0),(.43,.089,1,.98,0),
        (.43,.098,2,1,0),(.428,.104,2,1,0),(.425,.108,1,.98,0),
        (.421,.108,1,.86,0),(.416,.108,2,.90,0),(.412,.105,3,.94,0),(.410,.099,3,.57,0),
        (.408,.094,0,.45,0)
    ])
    if lite:
        drop = (1,4,6,9,12,15,18,22,24,27) if dark else (1,4,6,9,12,15)
        profile = [p for i,p in enumerate(profile) if i not in drop]
    rows = []
    for radius,z,mat,light,reed in profile:
        row = []
        for i in range(n):
            angle = tau*i/n
            depth = (.0077 if lite else .0074) * (.5+.5*cos(tau*i/(3 if lite else 4)))
            tool = .00031*sin(angle*31)+.00026*sin(angle*13+.2)+.00016*sin(angle*7-.4)
            r = radius - reed*depth + tool
            shade = light*(1.-reed*depth*84)
            row.append((mesh.vert((r*cos(angle),r*sin(angle),z+tool*.33)),(shade,.5)))
        rows.append(row)
    for row, nxt, (_,_,mat,*_) in zip(rows, rows[1:], profile):
        for j in range(n):
            k = (j+1)%n
            verts, uv = zip(row[j], row[k], nxt[k], nxt[j])
            mesh.face(verts, uv, mat)
    for front in (False,True):
        row = rows[-1] if front else rows[0]
        k = mesh.vert((0,0,.094 if front else .008 if dark else .009))
        for j in range(n):
            verts, uv = zip((k,(.9,.5)), row[j], row[(j+1)%n])
            mesh.face(verts if front else verts[::-1], uv if front else uv[::-1], 5 if dark else 0)
    return mesh.obj('D · Torno de madera' if dark else 'A · Canto de cobre', mats)


def build(lite):
    scene = start()
    objects = [lathe(False,lite),lathe(True,lite),plate(None,None,lite)]
    export('monedas-ligeras' if lite else 'monedas', [[o] for o in objects])
    if lite:
        return
    # Ambos materiales conservan la sombra que recibe cada punto del perfil.
    bronce, madera = objects[1].data.materials[4:6]
    grano(bronce, 'Pátina', (46,46,66),
          ((.045,.021,.009),(.285,.159,.059),(.675,.488,.218)), .10, luz=True)
    grano(madera, 'Veta', (8,8,176),
          ((.008,.003,.0015),(.047,.018,.006),(.128,.061,.025)), .16, luz=True)
    # La mesa comparte el disco de pigmento. El taller muestra una copia sobre cada base.
    stamped = objects[-1].copy()
    stamped.name = 'D · Estampa'
    bpy.context.collection.objects.link(stamped)
    objects.append(stamped)
    # El bajorrelieve queda sólo como antecedente de taller, nunca en la mesa.
    if '--estudio-relieve' in sys.argv:
        with np.load(SAMPLES) as data:
            objects.extend(plate(name, data, lite) for name in MOLDS)
    for i, obj in enumerate(objects):
        obj.scale.y = -1
        if i >= 2:
            obj.data.uv_layers.active_index = 1
        obj.location = (-.473 if i in (0,2) else .473,0,0)
        if i >= 4:
            obj.hide_set(True)
            obj.hide_render = True
    bpy.ops.mesh.primitive_cube_add(size=2,location=(0,0,-.045))
    floor = bpy.context.active_object
    floor.scale = (2.1,2.1,.045)
    floor.name = 'Fondo de estudio'
    floor.data.materials.append(material('Pizarra',0,(.044,.075,.069),rough=.95))
    scene.render.engine='CYCLES'
    scene.cycles.samples=12
    scene.cycles.use_denoising=True
    save('Monedas', (0,0,.05), 2.055, location=(0,-2.16,2.4), resolution=(1440,664))


build(True)
build(False)
