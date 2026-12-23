"""Bocetos de dados para Velada. Cinco ideas, una por imagen.

blender -b --factory-startup -P scripts/blender/dados/ideas.py -- --idea 1 --lado 560 --muestras 64 --salida /tmp/1.png

Las formas y la numeración son las de la mesa (formas.js y poliedros.js).
"""
import argparse
import sys
from math import cos, pi, sin, sqrt, radians
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector, noise
import random

RAIZ = Path(__file__).resolve().parents[3]
ARTE = RAIZ / 'services/patio-de-ceniza/original/arte'


# ---------------------------------------------------------------- formas
def forma(caras):
    """Vértices, caras, valores y hacia qué vértice mira la cabeza del número."""
    if caras == 6:
        v = [(-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1), (-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)]
        f = [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (3, 2, 6, 7), (0, 3, 7, 4), (1, 2, 6, 5)]
        valores, puntas = [6, 1, 2, 5, 3, 4], [None] * 6
    elif caras == 8:
        v = [(1, 0, 0), (0, 1, 0), (-1, 0, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)]
        f = [(4, 0, 1), (4, 1, 2), (4, 2, 3), (4, 3, 0), (5, 0, 1), (5, 1, 2), (5, 2, 3), (5, 3, 0)]
        valores, puntas = [1, 3, 5, 7, 4, 2, 8, 6], [4] * 4 + [5] * 4
    elif caras == 10:
        h, c = 1.19, cos(pi / 5)
        o = h * (1 - c) / (1 + c)
        v = [(0, 0, h), (0, 0, -h)] + [(cos(i * pi / 5), sin(i * pi / 5), -o if i % 2 else o) for i in range(10)]
        f = [(i % 2, 2 + i, 2 + (i + 1) % 10, 2 + (i + 2) % 10) for i in range(10)]
        valores, puntas = [9, 2, 5, 8, 3, 0, 7, 4, 1, 6], [i % 2 for i in range(10)]
    else:
        phi, ico = (1 + sqrt(5)) / 2, []
        for a in (-1, 1):
            for b in (-phi, phi):
                ico += [(0, a, b), (a, b, 0), (b, 0, a)]
        P = [Vector(p) for p in ico]
        tri = [(i, j, k) for i in range(12) for j in range(i + 1, 12) for k in range(j + 1, 12)
               if all(abs((P[a] - P[b]).length - 2) < 1e-6 for a, b in ((i, j), (i, k), (j, k)))]
        tallas = [(20, 0), (14, 0), (2, 0), (18, 0), (4, 0), (8, 8), (6, 3), (16, 1), (12, 4), (10, 2),
                  (9, 7), (3, 9), (19, 9), (15, 6), (17, 9), (7, 9), (5, 10), (11, 11), (13, 5), (1, 9)]
        v, f = ico, tri
        if caras == 12:
            dual = [sum((P[i] for i in t), Vector()).normalized() for t in tri]
            pent = []
            for i, p in enumerate(P):
                n = p.normalized()
                u = n.cross(Vector((0, 0, 1)) if abs(n.z) < .85 else Vector((0, 1, 0))).normalized()
                w = n.cross(u)
                ids = [j for j, t in enumerate(tri) if i in t]
                pent.append(tuple(sorted(ids, key=lambda a: __import__('math').atan2(dual[a].dot(w), dual[a].dot(u)))))
            v, f = [tuple(d) for d in dual], pent
            tallas = [(12, 3), (9, 7), (11, 9), (10, 6), (6, 8), (8, 18),
                      (3, 13), (7, 10), (5, 5), (1, 11), (4, 16), (2, 17)]
        valores, puntas = [a for a, _ in tallas], [b for _, b in tallas]
    r = max(Vector(p).length for p in v)
    V = [Vector(p) / r for p in v]
    F = []
    for t in f:
        c = sum((V[i] for i in t), Vector()) / len(t)
        n = (V[t[1]] - V[t[0]]).cross(V[t[2]] - V[t[0]])
        F.append(tuple(t) if n.dot(c) > 0 else tuple(reversed(t)))
    return V, F, valores, puntas


def marco(V, cara, punta):
    """Centro, derecha, arriba y normal de una cara."""
    c = sum((V[i] for i in cara), Vector()) / len(cara)
    n = (V[cara[1]] - V[cara[0]]).cross(V[cara[2]] - V[cara[0]]).normalized()
    arriba = ((V[punta] if punta is not None else (V[cara[0]] + V[cara[1]]) / 2) - c).normalized()
    return c, arriba.cross(n).normalized(), arriba, n


# ---------------------------------------------------------------- piezas
def objeto(nombre, bm, material=None):
    m = bpy.data.meshes.new(nombre)
    bm.to_mesh(m)
    bm.free()
    o = bpy.data.objects.new(nombre, m)
    bpy.context.collection.objects.link(o)
    if material:
        m.materials.append(material)
    return o


def solido(V, F, escala=1., canto=.05, pasos=4, corte=0):
    bm = bmesh.new()
    vs = [bm.verts.new(p * escala) for p in V]
    for f in F:
        bm.faces.new([vs[i] for i in f])
    if canto:
        bmesh.ops.bevel(bm, geom=bm.edges[:] + bm.verts[:], offset=canto, segments=pasos, profile=.5, affect='EDGES')
    if corte:
        bmesh.ops.triangulate(bm, faces=bm.faces[:])
        bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=corte, use_grid_fill=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    for f in bm.faces:
        f.smooth = True
    return bm


def suavizar(o, grados=32):
    """Fijar los modificadores y dejar vivas sólo las aristas marcadas."""
    if o.modifiers:
        m = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        o.modifiers.clear()
        o.data = m
    for f in o.data.polygons:
        f.use_smooth = True
    o.data.set_sharp_from_angle(angle=radians(grados))


FUENTE = None


def cifra(texto, em, grosor, bisel=0.):
    global FUENTE
    FUENTE = FUENTE or bpy.data.fonts.load(str(ARTE / 'cinzel.woff2'))
    c = bpy.data.curves.new('cifra', 'FONT')
    c.font, c.body, c.size = FUENTE, texto, em
    c.align_x, c.align_y = 'CENTER', 'CENTER'
    c.extrude, c.bevel_depth, c.bevel_resolution, c.resolution_u = grosor, bisel, 1, 5
    c.space_character = .96
    o = bpy.data.objects.new('cifra', c)
    bpy.context.collection.objects.link(o)
    m = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    xs, ys = [v.co.x for v in m.vertices], [v.co.y for v in m.vertices]
    m.transform(Matrix.Translation((-(min(xs) + max(xs)) / 2, -(min(ys) + max(ys)) / 2, 0)))
    bpy.data.objects.remove(o)
    return m


EM = {8: (.74, .74), 10: (.56, .5), 12: (.60, .53), 20: (.40, .33)}
BAJA = {8: -.05, 10: .045, 12: 0., 20: -.02}


def cifras(caras, V, F, valores, puntas, altura, grosor, bisel=0., escala=1., salvo=(), solo=None):
    """Todas las cifras en una malla. 6 y 9 llevan su trazo."""
    bm = bmesh.new()
    for cara, valor, punta in zip(F, valores, puntas):
        if valor in salvo or solo is not None and valor != solo:
            continue
        c, d, a, n = marco(V, cara, punta)
        t = str(valor)
        m = cifra(t, EM[caras][len(t) > 1] * escala, grosor, bisel)
        ymin = min(v.co.y for v in m.vertices)
        M = Matrix((d, a, n)).transposed().to_4x4()
        M.translation = c + a * BAJA[caras] + n * altura
        if t in '69':
            ancho, alto = .13 * escala * EM[caras][0] / .6, .021 * escala
            b2 = bmesh.new()
            bmesh.ops.create_cube(b2, size=1)
            for v in b2.verts:
                v.co = Vector((v.co.x * ancho * 2, v.co.y * alto * 2 + ymin - .055 * escala, v.co.z * 2 * (grosor + bisel)))
            tmp = bpy.data.meshes.new('trazo')
            b2.to_mesh(tmp)
            b2.free()
            tmp.transform(M)
            bm.from_mesh(tmp)
        m.transform(M)
        bm.from_mesh(m)
    return bm


def puntos(V, F, valores, altura, radio, hacer):
    """Los puntos del d6, en su sitio de siempre."""
    s = {1: [(0, 0)], 2: [(-1, -1), (1, 1)], 3: [(-1, -1), (0, 0), (1, 1)], 4: [(-1, -1), (-1, 1), (1, -1), (1, 1)],
         5: [(-1, -1), (-1, 1), (0, 0), (1, -1), (1, 1)], 6: [(-1, -1), (-1, 0), (-1, 1), (1, -1), (1, 0), (1, 1)]}
    for cara, valor in zip(F, valores):
        c, d, a, n = marco(V, cara, None)
        M = Matrix((d, a, n)).transposed().to_4x4()
        for x, y in s[valor]:
            T = M.copy()
            T.translation = c + (d * x + a * y) * .292 + n * altura
            hacer(T, radio * (1.35 if valor == 1 else 1))


def restar(o, otra, solver='EXACT'):
    m = o.modifiers.new('talla', 'BOOLEAN')
    m.operation, m.object, m.solver, m.use_self = 'DIFFERENCE', otra, solver, True
    with bpy.context.temp_override(object=o, active_object=o):
        bpy.ops.object.modifier_apply(modifier=m.name)


# ---------------------------------------------------------------- materiales
class Nodos:
    def __init__(self, nombre):
        self.m = bpy.data.materials.new(nombre)
        self.m.use_nodes = True
        self.t = self.m.node_tree
        self.t.nodes.clear()
        self.salida = self.n('OutputMaterial')
        self.p = self.n('BsdfPrincipled')
        self.une(self.p, 'BSDF', self.salida, 'Surface')

    def n(self, tipo, **props):
        x = self.t.nodes.new('ShaderNode' + tipo)
        for k, v in props.items():
            if k in x.inputs:
                x.inputs[k].default_value = v
            else:
                setattr(x, k, v)
        return x

    def une(self, a, s, b, e):
        self.t.links.new(a.outputs[s], b.inputs[e])

    def pon(self, **k):
        for a, v in k.items():
            self.p.inputs[a.replace('_', ' ')].default_value = v
        return self

    def rampa(self, *paradas):
        r = self.n('ValToRGB')
        e = r.color_ramp.elements
        while len(e) < len(paradas):
            e.new(.5)
        for x, (pos, col) in zip(e, paradas):
            x.position, x.color = pos, (*rgb(col), 1)
        return r

    def coord(self, escala=1., desp=0.):
        c = self.n('TexCoord')
        m = self.n('Mapping')
        m.inputs['Scale'].default_value = (escala,) * 3
        m.inputs['Location'].default_value = (desp,) * 3
        self.une(c, 'Object', m, 'Vector')
        return m

    def ruido(self, base, escala, detalle=6., rugosidad=.55, distorsion=0.):
        x = self.n('TexNoise', Scale=escala, Detail=detalle, Roughness=rugosidad, Distortion=distorsion)
        self.une(base, 'Vector', x, 'Vector')
        return x

    def deja_luz(self, color):
        """Sin cáusticas, lo que hay dentro del cristal se quedaría a oscuras."""
        sale = self.salida.inputs['Surface'].links[0].from_socket
        rayo, tr, mx = self.n('LightPath'), self.n('BsdfTransparent'), self.n('MixShader')
        tr.inputs['Color'].default_value = (*color, 1)
        self.une(rayo, 'Is Shadow Ray', mx, 'Fac')
        self.t.links.new(sale, mx.inputs[1])
        self.une(tr, 'BSDF', mx, 2)
        self.une(mx, 'Shader', self.salida, 'Surface')
        return self

    def canto(self, radio=.05, ganancia=(.02, .3)):
        """Máscara de canto vivo. Blanco donde la mano y la mesa pulen."""
        b = self.n('Bevel', samples=6, Radius=radio)
        g = self.n('NewGeometry')
        d = self.n('VectorMath', operation='DOT_PRODUCT')
        self.une(b, 'Normal', d, 0)
        self.une(g, 'Normal', d, 1)
        r = self.n('MapRange')
        r.inputs['From Min'].default_value, r.inputs['From Max'].default_value = 1 - ganancia[0] * .1, 1 - ganancia[1]
        self.une(d, 'Value', r, 'Value')
        return r

    def hueco(self, distancia=.06):
        a = self.n('AmbientOcclusion', samples=8, Distance=distancia)
        return a

    def relieve(self, fuente, salida, fuerza=.1, distancia=.02):
        b = self.n('Bump', Strength=fuerza, Distance=distancia)
        self.une(fuente, salida, b, 'Height')
        self.une(b, 'Normal', self.p, 'Normal')
        return b


def rgb(h):
    h = h.lstrip('#')
    return tuple(((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i + 2], 16) > 10
                 else int(h[i:i + 2], 16) / 255 / 12.92 for i in (0, 2, 4))


def metal(nombre, color, rugosidad=.28, oscuro=None, grano=30., fuerza=.018):
    k = Nodos(nombre)
    k.pon(Metallic=1., Roughness=rugosidad, Base_Color=(*rgb(color), 1))
    co = k.coord()
    r = k.ruido(co, grano, 5, .6)
    mr = k.n('MapRange')
    mr.inputs['To Min'].default_value, mr.inputs['To Max'].default_value = rugosidad * .75, rugosidad * 1.45
    k.une(r, 'Fac', mr, 'Value')
    k.une(mr, 'Result', k.p, 'Roughness')
    k.relieve(r, 'Fac', fuerza, .01)
    if oscuro:
        a = k.hueco(.05)
        ramp = k.rampa((.35, oscuro), (.85, color))
        k.une(a, 'AO', ramp, 'Fac')
        k.une(ramp, 'Color', k.p, 'Base Color')
    return k.m


def piedra(nombre, oscuro, medio, claro, desp=0., veta=None, transl=.12):
    k = Nodos(nombre)
    co = k.coord(1, desp)
    a = k.ruido(co, 1.7, 9, .62, 1.6)
    ramp = k.rampa((.26, oscuro), (.5, medio), (.74, claro))
    k.une(a, 'Fac', ramp, 'Fac')
    col = ramp
    if veta:
        v = k.ruido(co, 2.3, 5, .5, 2.6)
        w = k.n('MapRange')
        w.inputs['From Min'].default_value, w.inputs['From Max'].default_value = .012, .0
        x = k.n('Math', operation='SUBTRACT')
        x.inputs[1].default_value = .5
        y = k.n('Math', operation='ABSOLUTE')
        k.une(v, 'Fac', x, 0)
        k.une(x, 'Value', y, 0)
        k.une(y, 'Value', w, 'Value')
        mz = k.n('MixRGB')
        mz.inputs['Color2'].default_value = (*rgb(veta), 1)
        k.une(w, 'Result', mz, 'Fac')
        k.une(ramp, 'Color', mz, 'Color1')
        col = mz
    k.une(col, 'Color', k.p, 'Base Color')
    k.pon(Roughness=.2, IOR=1.6, Coat_Weight=.6, Coat_Roughness=.06, Subsurface_Weight=transl, Subsurface_Scale=.12)
    k.p.inputs['Subsurface Radius'].default_value = (.5, 1., .8)
    return k.m


def bronce(nombre, uso, fondo=False):
    """0 recién fundido, 1 después de muchas partidas. El fondo no lo toca la mano."""
    k = Nodos(nombre)
    co = k.coord()
    mancha = k.ruido(co, 2.8, 9, .64, .7)
    fino = k.ruido(co, 38, 6, .62)
    if fondo:
        base = k.rampa((.30, '#120b07'), (.52, '#2a1b10'), (.70, '#2f4a3e'), (.86, '#5d9483')) if uso > .5 else \
            k.rampa((.30, '#1a100a'), (.6, '#2e1d12'), (.85, '#3b2718'))
        k.pon(Metallic=.35, Roughness=.55)
        k.une(mancha, 'Fac', base, 'Fac')
        k.une(base, 'Color', k.p, 'Base Color')
        k.relieve(fino, 'Fac', .25, .014)
        return k.m
    base = k.rampa((.28, '#a5702f'), (.5, '#d39a4b'), (.74, '#f1c884')) if uso > .5 else \
        k.rampa((.3, '#4b2f1b'), (.55, '#69442a'), (.8, '#845a36'))
    k.une(mancha, 'Fac', base, 'Fac')
    k.une(base, 'Color', k.p, 'Base Color')
    ru = k.n('MapRange')
    ru.inputs['To Min'].default_value, ru.inputs['To Max'].default_value = (.12, .30) if uso > .5 else (.34, .5)
    k.une(mancha, 'Fac', ru, 'Value')
    k.une(ru, 'Result', k.p, 'Roughness')
    k.pon(Metallic=1.)
    k.relieve(fino, 'Fac', .05 if uso > .5 else .12, .01)
    return k.m


def hielo():
    k = Nodos('hielo')
    co = k.coord()
    k.pon(Base_Color=(.90, .97, 1, 1), Roughness=.045, IOR=1.31, Transmission_Weight=1.)
    onda = k.ruido(co, 3.2, 3, .5, .4)
    k.relieve(onda, 'Fac', .16, .05)
    ab = k.n('VolumeAbsorption', Density=.34)
    ab.inputs['Color'].default_value = (*rgb('#86cbe4'), 1)
    k.une(ab, 'Volume', k.salida, 'Volume')
    # Escarcha sólo en los cantos.
    esc = k.n('BsdfPrincipled')
    esc.inputs['Base Color'].default_value = (.86, .95, 1, 1)
    esc.inputs['Roughness'].default_value = .62
    esc.inputs['Transmission Weight'].default_value = .35
    filo = k.canto(.085, (.03, .34))
    rot = k.ruido(co, 13, 8, .7)
    mul = k.n('Math', operation='MULTIPLY')
    k.une(filo, 'Result', mul, 0)
    k.une(rot, 'Fac', mul, 1)
    mx = k.n('MixShader')
    k.une(mul, 'Value', mx, 'Fac')
    k.une(k.p, 'BSDF', mx, 1)
    k.une(esc, 'BSDF', mx, 2)
    k.une(mx, 'Shader', k.salida, 'Surface')
    k.deja_luz((.80, .93, .97))
    return k.m


def velo(nombre, color, densidad, escala=5., corte=(.5, .74)):
    """Plano de fractura: casi todo aire, blanco donde la grieta abre."""
    k = Nodos(nombre)
    co = k.coord()
    r = k.ruido(co, escala, 9, .68, 1.2)
    ramp = k.n('MapRange')
    ramp.inputs['From Min'].default_value, ramp.inputs['From Max'].default_value = corte
    ramp.inputs['To Max'].default_value = densidad
    k.une(r, 'Fac', ramp, 'Value')
    k.pon(Base_Color=(*rgb(color), 1), Roughness=.3, Transmission_Weight=.25)
    tr = k.n('BsdfTransparent')
    mx = k.n('MixShader')
    k.une(ramp, 'Result', mx, 'Fac')
    k.une(tr, 'BSDF', mx, 1)
    k.une(k.p, 'BSDF', mx, 2)
    k.une(mx, 'Shader', k.salida, 'Surface')
    return k.m


def granate():
    k = Nodos('granate')
    k.pon(Base_Color=(*rgb('#b3121c'), 1), Roughness=.07, IOR=1.74, Transmission_Weight=.55, Coat_Weight=1.)
    k.p.inputs['Emission Color'].default_value = (*rgb('#e0202a'), 1)
    k.p.inputs['Emission Strength'].default_value = .10
    k.deja_luz((.9, .25, .2))
    return k.m


def basalto():
    k = Nodos('basalto')
    co = k.coord()
    g = k.ruido(co, 3., 10, .7, .3)
    ramp = k.rampa((.30, '#15120f'), (.55, '#2a2521'), (.82, '#453d36'))
    k.une(g, 'Fac', ramp, 'Fac')
    filo = k.canto(.06, (.03, .5))
    mz = k.n('MixRGB')
    mz.inputs['Color2'].default_value = (*rgb('#7d7064'), 1)
    k.une(filo, 'Result', mz, 'Fac')
    k.une(ramp, 'Color', mz, 'Color1')
    k.une(mz, 'Color', k.p, 'Base Color')
    f = k.ruido(co, 17, 12, .72)
    k.relieve(f, 'Fac', .8, .05)
    k.pon(Roughness=.72)
    return k.m


def damasco():
    k = Nodos('damasco')
    co = k.coord()
    d = k.ruido(co, 1.5, 4, .55, .5)
    onda = k.n('TexWave', wave_type='BANDS', bands_direction='DIAGONAL', Scale=4.3, Distortion=0., Detail=0.)
    sumar = k.n('VectorMath', operation='MULTIPLY_ADD')
    sumar.inputs[1].default_value = (1.05,) * 3
    k.une(d, 'Color', sumar, 0)
    k.une(co, 'Vector', sumar, 2)
    k.une(sumar, 'Vector', onda, 'Vector')
    ramp = k.rampa((.10, '#282d31'), (.50, '#41484d'), (.76, '#626b70'), (.94, '#98a2a7'))
    k.une(onda, 'Fac', ramp, 'Fac')
    # El temple deja paja y azul en el canto, como el lomo de una hoja.
    filo = k.canto(.15, (.0, .36))
    temple = k.rampa((.0, '#ffffff'), (.34, '#e9c88b'), (.62, '#9a6a86'), (.86, '#4a6ea6'), (1., '#c9d9e6'))
    k.une(filo, 'Result', temple, 'Fac')
    mz = k.n('MixRGB', blend_type='MULTIPLY')
    mz.inputs['Fac'].default_value = .92
    k.une(ramp, 'Color', mz, 'Color1')
    k.une(temple, 'Color', mz, 'Color2')
    k.une(mz, 'Color', k.p, 'Base Color')
    ru = k.n('MapRange')
    ru.inputs['To Min'].default_value, ru.inputs['To Max'].default_value = .46, .2
    k.une(onda, 'Fac', ru, 'Value')
    k.une(ru, 'Result', k.p, 'Roughness')
    k.pon(Metallic=1.)
    k.relieve(onda, 'Fac', .09, .02)
    return k.m


def liso(nombre, color, rugosidad=.5, **extra):
    k = Nodos(nombre)
    k.pon(Base_Color=(*rgb(color), 1), Roughness=rugosidad, **extra)
    return k.m


def tela(nombre, archivo, escala, tinte=None, rugosidad=.55, fuerza=.12):
    k = Nodos(nombre)
    c = k.n('TexCoord')
    m = k.n('Mapping')
    m.inputs['Scale'].default_value = (escala[0], escala[1], 1)
    m.inputs['Location'].default_value = (.52, .58, 0)
    k.une(c, 'Object', m, 'Vector')
    i = k.n('TexImage')
    i.image = bpy.data.images.load(str(archivo), check_existing=True)
    i.extension = 'MIRROR'
    k.une(m, 'Vector', i, 'Vector')
    col = i
    if tinte:
        x = k.n('MixRGB', blend_type='MULTIPLY')
        x.inputs['Fac'].default_value = 1
        x.inputs['Color2'].default_value = (*rgb(tinte), 1)
        k.une(i, 'Color', x, 'Color1')
        col = x
    k.une(col, 'Color', k.p, 'Base Color')
    k.relieve(i, 'Color', fuerza, .03)
    k.pon(Roughness=rugosidad)
    return k.m


# ---------------------------------------------------------------- ideas
def posar(objs, V, F, valores, puntas, valor, giro, sitio=(0, 0), tam=1., alza=0.):
    """Deja la cara pedida arriba y el número derecho para quien mira."""
    i = valores.index(valor)
    c, d, a, n = marco(V, F[i], puntas[i])
    R = Matrix((d, a, n)).to_4x4()
    alto = c.dot(n)
    M = Matrix.Translation((*sitio, alto * tam + alza)) @ Matrix.Rotation(radians(giro), 4, 'Z') @ R @ Matrix.Scale(tam, 4)
    for o in objs:
        o.matrix_world = M @ o.matrix_world


def torno(caras, aro, canto, hondo, vivo, campo):
    """Aro continuo en las aristas y cada cara un poco hundida dentro de él."""
    V, F, val, pun = forma(caras)
    bm = bmesh.new()
    vs = [bm.verts.new(v) for v in V]
    dentro = [bm.faces.new([vs[i] for i in f]) for f in F]
    filos = bm.edges[:]
    bm.normal_update()
    bmesh.ops.inset_individual(bm, faces=dentro, thickness=aro, depth=0, use_even_offset=True)
    bmesh.ops.inset_individual(bm, faces=dentro, thickness=.010, depth=-hondo, use_even_offset=True)
    for f in dentro:
        f.material_index = 1
    bmesh.ops.bevel(bm, geom=[e for e in filos if e.is_valid], offset=canto, segments=5, profile=.5, affect='EDGES')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    o = objeto('dado', bm, vivo)
    o.data.materials.append(campo)
    suavizar(o, 34)
    return o, (V, F, val, pun)


def engaste(caras, mat_piedra, mat_metal):
    o, f = torno(caras, .066, .034, .024, mat_metal, mat_piedra)
    return [o, objeto('cifras', cifras(caras, *f, -.014, .012, .006, .92), mat_metal)], f


def acunado(caras, uso):
    """Aro y cifra al mismo nivel; el campo queda hundido entre los dos."""
    vivo, hondo = bronce('vivo%s' % uso, uso), bronce('campo%s' % uso, uso, True)
    o, f = torno(caras, .030, .022 if uso > .5 else .012, .028, vivo, hondo)
    return [o, objeto('cifras', cifras(caras, *f, -.022, .013, .007, .98), vivo)], f


def idea_hielo(caras=12):
    V, F, val, pun = forma(caras)
    o = objeto('hielo', solido(V, F, 1, .055, 4), hielo())
    t = objeto('punzon', cifras(caras, V, F, val, pun, 0, .05))
    restar(o, t)
    bpy.data.objects.remove(t)
    suavizar(o, 30)
    nieve = Nodos('nieve')
    nieve.pon(Base_Color=(.93, .98, 1, 1), Roughness=.8, Subsurface_Weight=.3, Subsurface_Scale=.05)
    nieve.p.inputs['Emission Color'].default_value = (.8, .93, 1, 1)
    nieve.p.inputs['Emission Strength'].default_value = .34
    s = objeto('escarcha', cifras(caras, V, F, val, pun, -.036, .008), nieve.m)
    azar = random.Random(7)
    objs = [o, s]
    grieta = velo('grieta', '#eaf6fb', .5, 4.2, (.45, .66))
    for k in range(7):
        bm = bmesh.new()
        bmesh.ops.create_grid(bm, x_segments=26, y_segments=26, size=.56)
        for v in bm.verts:
            v.co.z += .13 * noise.noise(v.co * 2.1 + Vector((k * 3.1, 0, 0)))
        bm.verts.ensure_lookup_table()
        fuera = [v for v in bm.verts if v.co.length > .56 + .16 * noise.noise(v.co * 3 + Vector((0, k, 0)))]
        bmesh.ops.delete(bm, geom=fuera, context='VERTS')
        g = objeto('grieta', bm, grieta)
        g.matrix_world = Matrix.Rotation(azar.uniform(0, pi), 4, 'X') @ Matrix.Rotation(azar.uniform(0, pi), 4, 'Y') \
            @ Matrix.Translation((0, 0, azar.uniform(-.2, .2)))
        objs.append(g)
    aire = Nodos('aire')
    aire.pon(Base_Color=(1, 1, 1, 1), Roughness=.02, IOR=.764, Transmission_Weight=1.)
    bm = bmesh.new()
    for _ in range(74):
        d = Vector((azar.gauss(0, 1), azar.gauss(0, 1), azar.gauss(0, 1))).normalized()
        q = d * azar.uniform(.12, .66)
        r = azar.uniform(.006, .021)
        b2 = bmesh.new()
        bmesh.ops.create_icosphere(b2, subdivisions=2, radius=r)
        # El aire escapa hacia fuera mientras se hiela.
        E = Matrix.Scale(azar.uniform(1.2, 4.2), 3, d)
        for v in b2.verts:
            v.co = E @ v.co + q
        for f in b2.faces:
            f.smooth = True
        tmp = bpy.data.meshes.new('b')
        b2.to_mesh(tmp)
        b2.free()
        bm.from_mesh(tmp)
    objs.append(objeto('aire', bm, aire.m))
    return objs, (V, F, val, pun)


def idea_geoda(caras=20, valor=20):
    V, F, val, pun = forma(caras)
    oro = metal('oro', '#e3b566', .26)
    bm = solido(V, F, 1, .03, 2, 5)
    i = val.index(valor)
    c, d, a, n = marco(V, F[i], pun[i])
    for v in bm.verts:
        # Piedra en bruto en todas las caras menos en la que guarda el máximo.
        lejos = min(1., max(0., (c.dot(n) - v.co.dot(n)) / .1))
        v.co += v.co.normalized() * (.034 * noise.noise(v.co * 3.4) + .017 * noise.noise(v.co * 9)) * lejos
    o = objeto('corteza', bm, basalto())
    t = objeto('punzon', cifras(caras, V, F, val, pun, 0, .05, salvo=(valor,)))
    restar(o, t)
    bpy.data.objects.remove(t)
    # La ventana sigue el contorno de la cara. Dentro, la geoda.
    def prisma(k, z0, z1, material, nombre):
        b = bmesh.new()
        arriba = [b.verts.new(c + (V[q] - c) * k + n * z1) for q in F[i]]
        abajo = [b.verts.new(c + (V[q] - c) * k * .92 + n * z0) for q in F[i]]
        b.faces.new(arriba)
        b.faces.new(list(reversed(abajo)))
        for q in range(len(arriba)):
            r = (q + 1) % len(arriba)
            b.faces.new((arriba[q], abajo[q], abajo[r], arriba[r]))
        bmesh.ops.recalc_face_normals(b, faces=b.faces[:])
        return objeto(nombre, b, material)
    pozo = prisma(.80, -.42, .1, None, 'pozo')
    restar(o, pozo)
    bpy.data.objects.remove(pozo)
    suavizar(o, 34)
    objs = [o]
    fondo = liso('fondo', '#3a0708', .4)
    objs.append(prisma(.795, -.415, -.40, fondo, 'fondo'))
    azar = random.Random(4)
    bm = bmesh.new()
    base = [V[q] - c for q in F[i]]
    for _ in range(64):
        w = [azar.random() ** .8 for _ in base]
        s = sum(w)
        p = sum((b * x for b, x in zip(base, w)), Vector()) / s * 1.05
        hondo = -.37 + .10 * (p.length / .5)
        eje = (n + (p * -.75) + Vector((azar.gauss(0, .16), azar.gauss(0, .16), azar.gauss(0, .16)))).normalized()
        r, l = azar.uniform(.028, .062), azar.uniform(.13, .27)
        u = eje.cross(d).normalized()
        w2 = eje.cross(u)
        q0 = c + p * .92 + n * hondo
        anillo = [[bm.verts.new(q0 + eje * z + (u * cos(k * pi / 3) + w2 * sin(k * pi / 3)) * r * f) for k in range(6)]
                  for z, f in ((-.03, 1), (l * .68, .92))]
        punta = bm.verts.new(q0 + eje * l)
        for k in range(6):
            m = (k + 1) % 6
            bm.faces.new((anillo[0][k], anillo[0][m], anillo[1][m], anillo[1][k]))
            bm.faces.new((anillo[1][k], anillo[1][m], punta))
        bm.faces.new(list(reversed(anillo[0])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    objs.append(objeto('cristales', bm, granate()))
    # Aro de oro y cifra calada, sujeta al aro por tres garras.
    for k0, k1, z0, z1 in ((.795, .845, -.035, .008),):
        b = bmesh.new()
        def aro(k, z):
            return [b.verts.new(c + (V[q] - c) * k + n * z) for q in F[i]]
        A, B, C2, D = aro(k0, z1), aro(k1, z1), aro(k1, z0), aro(k0, z0)
        m = len(A)
        for q in range(m):
            r = (q + 1) % m
            for x, y in ((A, B), (B, C2), (C2, D), (D, A)):
                b.faces.new((x[q], y[q], y[r], x[r]))
        bmesh.ops.recalc_face_normals(b, faces=b.faces[:])
        g = objeto('aro', b, oro)
        g.modifiers.new('c', 'BEVEL').width = .008
        objs.append(g)
    objs.append(objeto('cifra', cifras(caras, V, F, val, pun, -.018, .012, .006, 1.04, solo=valor), oro))
    objs.append(objeto('cifras', cifras(caras, V, F, val, pun, -.006, .012, .004, salvo=(valor,)), oro))
    return objs, (V, F, val, pun)


def idea_forja():
    V, F, val, pun = forma(6)
    o = objeto('acero', solido(V, F, 1, .062, 5), damasco())
    laton = metal('remache', '#d9a552', .24, '#6b431c')
    objs = []

    def pozo(T, r):
        b = bmesh.new()
        bmesh.ops.create_cone(b, cap_ends=True, segments=36, radius1=r * 1.14, radius2=r * 1.14, depth=.07)
        t = objeto('pozo', b)
        t.matrix_world = T
        restar(o, t)
        bpy.data.objects.remove(t)

    def remache(T, r):
        b = bmesh.new()
        bmesh.ops.create_uvsphere(b, u_segments=36, v_segments=18, radius=r)
        for v in b.verts:
            v.co.z = v.co.z * .34 - .012
        for f in b.faces:
            f.smooth = True
        t = objeto('remache', b, laton)
        t.matrix_world = T
        objs.append(t)
    puntos(V, F, val, 0, .083, pozo)
    puntos(V, F, val, 0, .083, remache)
    suavizar(o, 30)
    return [o] + objs, (V, F, val, pun)


def escena(lado, muestras, vista, fondo):
    s = bpy.context.scene
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    s.render.engine = 'CYCLES'
    c = s.cycles
    c.device, c.samples, c.use_adaptive_sampling, c.adaptive_threshold = 'CPU', muestras, True, .03
    c.use_denoising, c.denoiser = True, 'OPENIMAGEDENOISE'
    c.max_bounces, c.transmission_bounces, c.glossy_bounces, c.transparent_max_bounces = 12, 10, 5, 12
    c.caustics_reflective = c.caustics_refractive = False
    c.blur_glossy, c.sample_clamp_indirect = 1., 6.
    s.render.resolution_x, s.render.resolution_y = lado if isinstance(lado, tuple) else (lado, lado)
    s.view_settings.view_transform, s.view_settings.look = 'AgX', 'AgX - Medium High Contrast'
    w = bpy.data.worlds.new('sala')
    s.world = w
    w.use_nodes = True
    t = w.node_tree
    bg = t.nodes['Background']
    co, sep, ramp = t.nodes.new('ShaderNodeTexCoord'), t.nodes.new('ShaderNodeSeparateXYZ'), t.nodes.new('ShaderNodeValToRGB')
    t.links.new(co.outputs['Generated'], sep.inputs[0])
    t.links.new(sep.outputs['Z'], ramp.inputs['Fac'])
    e = ramp.color_ramp.elements
    e[0].position, e[0].color = .0, (.03, .024, .02, 1)
    e[1].position, e[1].color = .9, (.17, .15, .125, 1)
    # El metal y el hielo necesitan una sala que reflejar; el suelo no la nota.
    sala = t.nodes.new('ShaderNodeValToRGB')
    t.links.new(sep.outputs['Z'], sala.inputs['Fac'])
    q = sala.color_ramp.elements
    q[0].position, q[0].color = .0, (.05, .04, .03, 1)
    q[1].position, q[1].color = 1., (.95, .90, .80, 1)
    x = q.new(.45)
    x.color = (.30, .26, .21, 1)
    rayo, suma, mezcla = (t.nodes.new('ShaderNode' + n) for n in ('LightPath', 'Math', 'MixRGB'))
    suma.operation = 'MAXIMUM'
    t.links.new(rayo.outputs['Is Glossy Ray'], suma.inputs[0])
    t.links.new(rayo.outputs['Is Transmission Ray'], suma.inputs[1])
    t.links.new(suma.outputs[0], mezcla.inputs['Fac'])
    t.links.new(ramp.outputs['Color'], mezcla.inputs['Color1'])
    t.links.new(sala.outputs['Color'], mezcla.inputs['Color2'])
    t.links.new(mezcla.outputs['Color'], bg.inputs['Color'])
    s.view_settings.exposure = .34

    def foco(nombre, donde, a, tam, fuerza, color):
        l = bpy.data.lights.new(nombre, 'AREA')
        l.shape, l.size, l.size_y, l.energy, l.color = 'RECTANGLE', tam[0], tam[1], fuerza, color
        o = bpy.data.objects.new(nombre, l)
        o.location = donde
        o.rotation_euler = (Vector(a) - Vector(donde)).to_track_quat('-Z', 'Y').to_euler()
        s.collection.objects.link(o)
        return o
    foco('ventana', (-3.4, -1.5, 5.2), (0, 0, .4), (2.8, 2.8), 520, (1., .90, .76))
    foco('contra', (2.9, 4.0, 2.6), (0, 0, .7), (1.0, 3.0), 260, (.70, .85, 1.))
    foco('mesa', (2.6, -4.6, 2.0), (0, 0, .5), (3.4, 1.4), 130, (1., .82, .62))
    if fondo:
        bpy.ops.mesh.primitive_plane_add(size=40)
        g = bpy.context.object
        g.data.materials.append(fondo)
    cam = bpy.data.objects.new('camara', bpy.data.cameras.new('camara'))
    s.collection.objects.link(cam)
    s.camera = cam
    return s, cam


def mirar(cam, desde, a, lente, foco=None, f=0):
    cam.location = desde
    cam.rotation_euler = (Vector(a) - Vector(desde)).to_track_quat('-Z', 'Y').to_euler()
    cam.data.lens = lente
    if f:
        cam.data.dof.use_dof, cam.data.dof.aperture_fstop = True, f
        cam.data.dof.focus_distance = (Vector(foco or a) - Vector(desde)).length


def montar(idea):
    if idea == 0:
        # Los cinco al tamaño que tienen sobre el tablero.
        for k, (i, x, y) in enumerate(((1, -2.9, 1.5), (2, 0, 1.75), (3, 2.9, 1.5), (4, -1.5, -1.55), (5, 1.6, -1.55))):
            if i == 1:
                o, f = engaste(8, piedra('jade', '#0c3a2b', '#1f6b4e', '#5aa47f', 2.), metal('laton', '#d6a14e', .25))
            elif i == 2:
                o, f = acunado(20, 1.)
            else:
                o, f = (idea_hielo, idea_geoda, idea_forja)[i - 3]()
            posar(o, *f, {1: 8, 2: 20, 3: 12, 4: 20, 5: 5}[i], (12, -9, 7, -6, 21)[k], (x, y), 1.)
        return
    if idea == 1:
        laton, acero = metal('laton', '#d6a14e', .25, '#5c3917'), metal('hierro', '#aeb9bf', .27, '#2c3338')
        o, f = engaste(8, piedra('jade', '#0c3a2b', '#1f6b4e', '#5aa47f', 2.), laton)
        posar(o, *f, 8, 17, (-.34, -.12), 1.)
        o, f = engaste(8, piedra('jade2', '#0c3a2b', '#1f6b4e', '#5aa47f', 5.), acero)
        posar(o, *f, 7, -24, (1.02, 1.02), 1.)
    elif idea == 2:
        o, f = acunado(20, 1.)
        posar(o, *f, 20, 12, (-.42, -.16), 1.)
        o, f = acunado(20, 0.)
        posar(o, *f, 20, -20, (1.08, 1.12), 1.)
    elif idea == 3:
        o, f = idea_hielo()
        posar(o, *f, 12, 12, (0, 0), 1.12)
    elif idea == 4:
        o, f = idea_geoda()
        posar(o, *f, 20, 10, (0, 0), 1.12)
    elif idea == 5:
        o, f = idea_forja()
        posar(o, *f, 5, 24, (0, 0), 1.04)


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('--idea', type=int, required=True)
    p.add_argument('--lado', type=int, default=280)
    p.add_argument('--alto', type=int, default=0)
    p.add_argument('--muestras', type=int, default=24)
    p.add_argument('--salida', required=True)
    p.add_argument('--vista', default='retrato')
    a = p.parse_args(sys.argv[sys.argv.index('--') + 1:])
    suelo = tela('pizarra', ARTE.parents[1] / 'relieve/pizarra.webp', (.21, .21), '#7f8a82', .82, .10)
    s, cam = escena((a.lado, a.alto or a.lado), a.muestras, a.vista, suelo)
    montar(a.idea)
    if a.idea == 0:
        for o in s.objects:
            if o.type == 'LIGHT':
                o.location *= 2.6
                o.data.size, o.data.size_y, o.data.energy = o.data.size * 2.6, o.data.size_y * 2.6, o.data.energy * 6.8
    if a.idea == 3:
        # El reflejo cálido de la mesa manchaba el hielo.
        bpy.data.objects['mesa'].visible_glossy = False
        bpy.data.lights['mesa'].color = (.8, .9, 1.)
    if a.vista == 'retrato':
        pares = a.idea in (1, 2)
        if pares:
            mirar(cam, (.25, -4.9, 6.2), (.31, .38, .56), 72, (-.36, -.3, 1.1), 4.)
        else:
            mirar(cam, (0, -4.4, 5.6), (0, .06, .66), 84, (0, -.3, 1.2), 4.)
    else:
        mirar(cam, (0, -7., 26), (0, .1, .3), 74)
    s.render.filepath = a.salida
    bpy.ops.render.render(write_still=True)
