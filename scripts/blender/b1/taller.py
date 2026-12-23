"""Formas de carpintería y de forja en milímetros. El modelo mira hacia +Y."""

from math import cos, sin, tau

import bmesh
import bpy
from mathutils import Vector

# Ejes a partir de los cuales se modelan las piezas, en su posición cerrada.
PERNIO = (0, -152.4, 183.5)
PASADOR = (0, 162, 189)
TOPE = 1.77
ALZADA = 0.79
AMBOS = (-1, 1)


def metros(xyz):
    return Vector(xyz) * 0.001


def suave(t, inicio, fin):
    k = max(0.0, min(1.0, (t - inicio) / (fin - inicio)))
    return k * k * (3 - 2 * k)


def giros(t):
    # La aldaba abandona el ojo antes de subir. El pivote queda sobre la
    # tapa, por lo que su ángulo es relativo al giro de la bisagra.
    return TOPE * suave(t, 0.134, 1.0), ALZADA * suave(t, 0, 0.185) * (
        1.0 - suave(t, 0.185, 0.67)
    )


class Banco:
    def __init__(self, acabados):
        self.acabados = acabados
        self.partes = []
        self.ejes = [None]
        for i, nombre in enumerate(["Caja", "Tapa", "Aldaba", "Estudio"]):
            coleccion = bpy.data.collections.new(f"{i + 1:02} · {nombre}")
            bpy.context.scene.collection.children.link(coleccion)
            self.partes.append(coleccion)
            if i in (1, 2):
                eje = bpy.data.objects.new(f"Articulación · {nombre}", None)
                coleccion.objects.link(eje)
                eje.empty_display_type = "ARROWS"
                eje.empty_display_size = 0.035
                eje.location = metros(PERNIO if i == 1 else PASADOR)
                if i == 2:
                    eje.parent = self.ejes[1]
                    eje.location -= metros(PERNIO)
                eje.lock_location = (True, True, True)
                eje.lock_rotation = (False, True, True)
                eje.lock_scale = (True, True, True)
                self.ejes.append(eje)
        self.ejes.append(None)
        self.grupo = 0

    def pose(self, t):
        a, b = giros(t)
        self.ejes[1].rotation_euler.x = a
        self.ejes[2].rotation_euler.x = b
        bpy.context.view_layer.update()

    def animar(self, n=60):
        sc = bpy.context.scene
        sc.frame_start = 1
        sc.frame_end = n + 1
        sc.render.fps = 48
        for i in range(n + 1):
            self.pose(i / n)
            for eje in self.ejes[1:3]:
                eje.keyframe_insert("rotation_euler", frame=i + 1, index=0)
        sc.frame_set(1)
        for i, label in [
            (1, "Cerrado"),
            (12, "Suelta"),
            (41, "Descanso"),
            (61, "Abierto"),
        ]:
            sc.timeline_markers.new(label, frame=i)

    def malla(
        self, nombre, verts, caras, material, bisel=0, pulir=False, *, incluye=True
    ):
        data = bpy.data.meshes.new(nombre)
        data.from_pydata([metros(v) for v in verts], [], caras)
        bm = bmesh.new()
        bm.from_mesh(data)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        bm.to_mesh(data)
        bm.free()
        data.update()
        if pulir:
            for poly in data.polygons:
                poly.use_smooth = True
            data.set_sharp_from_angle(angle=0.64)
        obj = bpy.data.objects.new(nombre, data)
        self.partes[self.grupo].objects.link(obj)
        obj["visor"] = incluye and self.grupo < 3
        obj["acabado"] = material
        data.materials.append(self.acabados[material])
        eje = self.ejes[self.grupo]
        if eje:
            obj.parent = eje
            obj.location = -metros(PERNIO if self.grupo == 1 else PASADOR)
        if bisel:
            m = obj.modifiers.new("Canto", "BEVEL")
            m.width = bisel * 0.001
            m.angle_limit = 0.49
            m.segments = 3
            m.harden_normals = True
            m.use_clamp_overlap = True
            obj.modifiers.new("Normales", "WEIGHTED_NORMAL").keep_sharp = True
        return obj

    def barrido(
        self,
        nombre,
        filas,
        material,
        bisel=0,
        pulir=False,
        *,
        ciclo=False,
        incluye=True,
    ):
        n = len(filas[0])
        m = len(filas)
        caras = [] if ciclo else [list(range(n)), list(range((m - 1) * n, m * n))]
        for i in range(m if ciclo else m - 1):
            a, b = i * n, ((i + 1) % m) * n
            for j in range(n):
                k = (j + 1) % n
                caras.append((a + j, b + j, b + k, a + k))
        return self.malla(
            nombre,
            [p for row in filas for p in row],
            caras,
            material,
            bisel,
            pulir,
            incluye=incluye,
        )

    def perfil(
        self,
        nombre,
        contorno,
        eje,
        a,
        b,
        material,
        bisel=0,
        pulir=False,
        *,
        incluye=True,
    ):
        return self.barrido(
            nombre,
            [[(*p[:eje], z, *p[eje:]) for p in contorno] for z in (a, b)],
            material,
            bisel,
            pulir,
            incluye=incluye,
        )

    def caja(self, nombre, x, y, z, w, d, h, material, bisel=0.85, *, incluye=True):
        pts = [
            (x + i * w / 2, y + j * d / 2)
            for i, j in [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        ]
        return self.perfil(
            nombre, pts, 2, z - h / 2, z + h / 2, material, bisel, incluye=incluye
        )

    def torno(
        self,
        nombre,
        origen,
        eje,
        radios,
        material,
        pasos=16,
        *,
        incluye=True,
        taladro=0,
    ):
        p = Vector(origen)
        a = Vector(eje).normalized()
        u = a.orthogonal().normalized()
        v = a.cross(u)
        corona = [
            u * cos(tau * i / pasos) + v * sin(tau * i / pasos) for i in range(pasos)
        ]
        if taladro:
            radios = [(radios[0][0], taladro), *radios, (radios[-1][0], taladro)]
        return self.barrido(
            nombre,
            [[p + a * h + r * x for x in corona] for h, r in radios],
            material,
            pulir=True,
            incluye=incluye,
            ciclo=taladro > 0,
        )

    def remache(self, p, eje, r, mat="plata", pasos=10):
        return self.torno(
            "Remache",
            p,
            eje,
            [
                (-r * 0.31, r * 0.91),
                (0, r),
                (0.34 * r, 0.91 * r),
                (0.61 * r, 0.54 * r),
                (0.68 * r, 0.16 * r),
            ],
            mat,
            pasos,
        )

    def alambre(self, nombre, puntos, r, mat, lados=9):
        pts = [Vector(p) for p in puntos]
        filas = []
        up = None
        for j, p in enumerate(pts):
            axis = (pts[min(j + 1, len(pts) - 1)] - pts[max(0, j - 1)]).normalized()
            if up is None:
                up = axis.orthogonal()
            side = axis.cross(up).normalized()
            up = side.cross(axis)
            radio = r[j] if isinstance(r, list) else r
            filas.append(
                [
                    p
                    + radio * (cos(i * tau / lados) * up + sin(i * tau / lados) * side)
                    for i in range(lados)
                ]
            )
        return self.barrido(nombre, filas, mat, pulir=True)

    def vaciar(self, objeto, corte):
        # Operar con las piezas en reposo, antes del bisel.
        exacto = objeto.modifiers.new("Vaciado", "BOOLEAN")
        exacto.operation = "DIFFERENCE"
        exacto.solver = "EXACT"
        exacto.object = corte
        objeto.modifiers.move(len(objeto.modifiers) - 1, 0)
        bpy.context.view_layer.objects.active = objeto
        bpy.ops.object.modifier_apply(modifier=exacto.name)
        bpy.data.objects.remove(corte, do_unlink=True)
        if len(objeto.data.polygons) == 0:
            raise ValueError(f"Vaciado incorrecto en {objeto.name}")
