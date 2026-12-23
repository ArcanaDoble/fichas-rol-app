"""Boceto del cajón de dados. Fondo transparente para colocarlo sobre una captura de la mesa.

blender -b --factory-startup -P scripts/blender/dados/repositorio.py -- --vista jugador --ancho 900 --muestras 24 --salida /tmp/cajon.png
"""
import argparse
import sys
from math import atan2, cos, radians, sin
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import ideas as I

GRADOS = (4, 6, 8, 10, 12, 20)
PASO, FILA, MARGEN = 1.10, 1.04, .66
TAM = .47
CAIDA = 24
PIEDRA = {4: ('#4a1f10', '#8a4325', '#c07a4c'), 6: ('#a08a62', '#cdb98d', '#efe3c4'), 8: ('#0c3a2b', '#1f6b4e', '#5aa47f'),
          10: ('#7a3d08', '#c0701a', '#eeb155'), 12: ('#0d2350', '#1f4a94', '#5f8ed0'), 20: ('#120e16', '#2b2433', '#574b60')}
_mat = {}


def mat(clave, hacer):
    if clave not in _mat:
        _mat[clave] = hacer()
    return _mat[clave]


def tetraedro():
    v = [Vector(p) / 3 ** .5 for p in ((1, 1, 1), (1, -1, -1), (-1, 1, -1), (-1, -1, 1))]
    F = []
    for t in ((0, 1, 2), (0, 1, 3), (0, 2, 3), (1, 2, 3)):
        c = sum((v[i] for i in t), Vector()) / 3
        n = (v[t[1]] - v[t[0]]).cross(v[t[2]] - v[t[0]])
        F.append(t if n.dot(c) > 0 else tuple(reversed(t)))
    return v, F, [1, 2, 3, 4], [t[0] for t in F]


_forma = I.forma
I.forma = lambda c: tetraedro() if c == 4 else _forma(c)


def cifras4(V, F, altura, grosor, bisel, material):
    bm = bmesh.new()
    for cara in F:
        c = sum((V[i] for i in cara), Vector()) / 3
        for i in cara:
            _, d, a, n = I.marco(V, cara, i)
            m = I.cifra(str(i + 1), .44, grosor, bisel)
            M = Matrix((d, a, n)).transposed().to_4x4()
            M.translation = c + (V[i] - c) * .47 + n * altura
            m.transform(M)
            bm.from_mesh(m)
    return I.objeto('cifras', bm, material)


def dado(clase, caras):
    """Mismo torno para toda la familia. El metal dice la clase."""
    if clase == 'hielo' and caras not in (4, 6):
        o, f = I.idea_hielo(caras)
        return o, f
    oro = ('oro', lambda: I.metal('oro', '#e8b45c', .22))
    vivo, campo, tinta = {
        'accion': (('laton', lambda: I.metal('laton', '#d6a14e', .25)),
                   ('p%d' % caras, lambda: I.piedra('p%d' % caras, *PIEDRA[caras], caras * 1.7)), None),
        'forja': (('acero', lambda: I.metal('acero', '#c3ccd1', .26)), ('hoja', I.damasco), oro),
        'critico': (oro, ('gra', lambda: I.piedra('gra', '#2b0206', '#7d0d16', '#c32a2b', 3.3, None, .25)), None),
        'bronce': (('b1', lambda: I.bronce('b1', 1.)), ('b1c', lambda: I.bronce('b1c', 1., True)), None),
        'brasa': (('hierro', lambda: I.metal('hierro', '#6d6864', .42)), ('brasa', brasa), oro),
        'hielo': (('plata', lambda: I.metal('plata', '#dfe9ee', .2)), ('bloque', escarcha),
                  ('nieve', lambda: I.liso('nieve', '#ffffff', .5))),
        'hueso': (('peltre', lambda: I.metal('peltre', '#5c5148', .4)),
                  ('marfil', lambda: I.piedra('marfil', '#a08a62', '#d3c096', '#f1e6c9', 6.)), None),
    }[clase]
    vivo, campo, tinta = mat(*vivo), mat(*campo), mat(*(tinta or vivo))
    o, f = I.torno(caras, {4: .085, 6: .085, 20: .034, 12: .045}.get(caras, .058), .03, .024, vivo, campo)
    objs = [o]
    if caras == 6:
        bm = bmesh.new()

        def punto(T, r):
            b = bmesh.new()
            bmesh.ops.create_uvsphere(b, u_segments=20, v_segments=10, radius=r)
            for v in b.verts:
                v.co.z = v.co.z * .3 - .01
            m = bpy.data.meshes.new('p')
            b.to_mesh(m)
            b.free()
            m.transform(T)
            bm.from_mesh(m)
        I.puntos(f[0], f[1], f[2], -.012, .088, punto)
        q = I.objeto('puntos', bm, tinta)
        for p in q.data.polygons:
            p.use_smooth = True
        objs.append(q)
    elif caras == 4:
        objs.append(cifras4(f[0], f[1], -.014, .012, .006, tinta))
    else:
        objs.append(I.objeto('cifras', I.cifras(caras, *f, -.012, .012, .007, {8: 1.22, 10: 1.25, 12: 1.22, 20: 1.3}[caras]), tinta))
    return objs, f


def escarcha():
    return I.piedra('bloque', '#123a4c', '#3f87a3', '#c4eaf6', 1., None, .4)


def brasa():
    k = I.Nodos('brasa')
    co = k.coord(1, 4)
    a = k.ruido(co, 3.4, 9, .66, 1.1)
    r = k.rampa((.40, '#0d0a09'), (.50, '#1c1412'), (.60, '#3a1a10'))
    k.une(a, 'Fac', r, 'Fac')
    k.une(r, 'Color', k.p, 'Base Color')
    e = k.rampa((.52, '#000000'), (.60, '#ff4a0c'), (.70, '#ffb347'))
    k.une(a, 'Fac', e, 'Fac')
    k.une(e, 'Color', k.p, 'Emission Color')
    k.pon(Roughness=.8, Emission_Strength=1.5)
    return k.m


ARRIBA = {4: 4, 6: 5, 8: 8, 10: 0, 12: 12, 20: 20}


def colocar(objs, f, caras, sitio, z, tam=TAM):
    V, F, val, pun = f
    if caras == 4:
        # Descansa sobre la cara opuesta al 4.
        c, d, a, n = I.marco(V, F[0], F[0][0])
        R = Matrix((d, a, -n)).to_4x4() if Matrix((d, a, -n)).determinant() > 0 else Matrix((-d, a, -n)).to_4x4()
        alto = c.dot(n)
        M = Matrix.Translation((*sitio, z + alto * tam)) @ R @ Matrix.Scale(tam, 4)
        for o in objs:
            o.matrix_world = M @ o.matrix_world
        return
    I.posar(objs, V, F, val, pun, ARRIBA[caras], 0, sitio, tam, z)


def silueta(caras, holgura=1.10):
    """Contorno del dado visto desde arriba, para tallar su huella."""
    e = bpy.data.objects.new('tmp', None)
    f = I.forma(caras)
    colocar([e], f, caras, (0, 0), 0)
    P = [e.matrix_world @ v for v in f[0]]
    bpy.data.objects.remove(e)
    pts = sorted((p.x, p.y) for p in P)

    def media(ps):
        h = []
        for p in ps:
            while len(h) > 1 and (h[-1][0] - h[-2][0]) * (p[1] - h[-2][1]) - (h[-1][1] - h[-2][1]) * (p[0] - h[-2][0]) <= 1e-9:
                h.pop()
            h.append(p)
        return h[:-1]
    H = media(pts) + media(pts[::-1])
    return [Vector((x * holgura, y * holgura)) for x, y in H]


def caja(x0, x1, y0, y1, z0, z1, material, canto=.05):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector(((x0 + x1) / 2 + v.co.x * (x1 - x0), (y0 + y1) / 2 + v.co.y * (y1 - y0), (z0 + z1) / 2 + v.co.z * (z1 - z0)))
    if canto:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=canto, segments=3, profile=.6, affect='EDGES')
    o = I.objeto('caja', bm, material)
    I.suavizar(o, 35)
    return o


def pano_verde():
    """La trama del paño del estuche con el verde de la ficha."""
    k = I.Nodos('pano')
    c, m, i = k.n('TexCoord'), k.n('Mapping'), k.n('TexImage')
    m.inputs['Scale'].default_value = (.42, .42, 1)
    i.image = bpy.data.images.load(str(I.ARTE / 'pano-del-estuche.webp'), check_existing=True)
    i.extension = 'MIRROR'
    k.une(c, 'Object', m, 'Vector')
    k.une(m, 'Vector', i, 'Vector')
    g = k.n('RGBToBW')
    k.une(i, 'Color', g, 'Color')
    r = k.rampa((.0, '#0c1c14'), (.22, '#2b4d39'), (.5, '#3f6a50'))
    k.une(g, 'Val', r, 'Fac')
    k.une(r, 'Color', k.p, 'Base Color')
    k.relieve(g, 'Val', .10, .03)
    k.pon(Roughness=.95)
    return k.m


def cajon(columnas):
    """columnas: [(materia, grados presentes)]. Una columna por materia y una fila por dado."""
    n = len(columnas)
    x0, x1, y0, y1 = -MARGEN, PASO * n + .10, -FILA * 6 - .10, .62
    nogal = I.tela('nogal', I.ARTE / 'nogal-de-mesa.webp', (.17, .26), '#c4a27f', .68, .12)
    pano = pano_verde()
    laton = I.metal('chapa', '#c99a50', .36)
    r, h, pie = .20, .26, .66
    cama = caja(x0, x1, y0, y1, -.62, 0, pano, 0)
    cortes = bmesh.new()
    for i in range(n):
        for j, g in enumerate(GRADOS):
            cx, cy = (i + .5) * PASO, -(j + .5) * FILA
            H = silueta(g)
            ar = [cortes.verts.new((cx + p.x, cy + p.y, .1)) for p in H]
            ab = [cortes.verts.new((cx + p.x * .97, cy + p.y * .97, -.20)) for p in H]
            cortes.faces.new(ar)
            cortes.faces.new(ab[::-1])
            for k in range(len(H)):
                q = (k + 1) % len(H)
                cortes.faces.new((ar[k], ab[k], ab[q], ar[q]))
    bmesh.ops.recalc_face_normals(cortes, faces=cortes.faces[:])
    t = I.objeto('huellas', cortes)
    I.restar(cama, t)
    bpy.data.objects.remove(t)
    for a in ((x0 - r, x0, y0 - pie, y1 + r), (x1, x1 + r, y0 - pie, y1 + r), (x0 - r, x1 + r, y1, y1 + r), (x0 - r, x1 + r, y0 - pie, y0)):
        caja(*a, -.66, h, nogal)
    f = .026
    for a in ((x0, x0 + f, y0, y1), (x1 - f, x1, y0, y1), (x0, x1, y1 - f, y1), (x0, x1, y0, y0 + f)):
        caja(*a, .0, h + .012, laton, .008)
    # La chapa donde se lee el dado que tocas.
    caja(x0 + .25, x1 - .25, y0 - pie + .13, y0 - .11, h - .05, h + .03, laton, .02)
    for i, (clase, tiene) in enumerate(columnas):
        for j, g in enumerate(GRADOS):
            if g in tiene:
                o, fo = dado(clase, g)
                colocar(o, fo, g, ((i + .5) * PASO, -(j + .5) * FILA), -.20)
    print('CHAPA', dict(x=(x0 + x1) / 2, y=y0 - pie / 2 + .01, z=h))
    return x0 - r, x1 + r, y0 - pie, y1 + r, h


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('--vista', default='jugador')
    p.add_argument('--ancho', type=int, default=700)
    p.add_argument('--muestras', type=int, default=12)
    p.add_argument('--salida', required=True)
    a = p.parse_args(sys.argv[sys.argv.index('--') + 1:])
    s, cam = I.escena(200, a.muestras, '', None)
    s.render.film_transparent = True
    todos = set(GRADOS)
    if a.vista == 'jugador':
        borde = cajon([('hielo', {4, 12}), ('bronce', {6, 8, 20}), ('forja', {6, 10}), ('brasa', set())])
    elif a.vista == 'master':
        borde = cajon([(c, todos) for c in ('hielo', 'bronce', 'forja', 'brasa')])
    else:
        clase, g = a.vista.split('-')
        o, fo = dado(clase, int(g))
        colocar(o, fo, int(g), (0, 0), 0)
        borde = (-.62, .62, -.62, .62, .5)
    x0, x1, y0, y1, h = borde
    # Sin fuga: cada punto del cajón se puede rotular después con una regla de tres.
    c, q = cos(radians(CAIDA)), sin(radians(CAIDA))
    m = .12
    W, H = x1 - x0 + 2 * m, (y1 - y0) * c + (h + .66) * q + 2 * m
    s.render.resolution_x, s.render.resolution_y = a.ancho, round(a.ancho * H / W)
    cam.data.type, cam.data.ortho_scale = 'ORTHO', max(W, H)
    v0, v1 = y0 * c - .66 * q, y1 * c + h * q
    centro = Vector(((x0 + x1) / 2, 0, 0)) + Vector((0, c, q)) * ((v0 + v1) / 2)
    cam.location = centro + Vector((0, -q, c)) * 20
    cam.rotation_euler = Vector((0, q, -c)).to_track_quat('-Z', 'Y').to_euler()
    # Luces a escala del mueble.
    k = max(1., (x1 - x0) / 3.2)
    medio = Vector(((x0 + x1) / 2, (y0 + y1) / 2, 0))
    for o in s.objects:
        if o.type == 'LIGHT':
            o.location = o.location * k + medio
            o.data.size *= k
            o.data.size_y *= k
            o.data.energy *= k * k * (.45 if o.name == 'contra' else 1)
    print('ROTULOS', dict(W=W, H=H, x0=x0 - m, v1=v1 + m, c=c, q=q, h=h))
    s.render.filepath = a.salida
    bpy.ops.render.render(write_still=True)
