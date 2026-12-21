"""Cofre B1 del Patio. Ejecutar con Blender 4.5 en segundo plano, véase README."""

import argparse
import gzip
import math
import struct
import sys
from math import atan2, cos, pi, sin
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

root = Path(__file__).resolve().parents[2]
src = root / "services/patio-de-ceniza"
cli = argparse.ArgumentParser()
cli.add_argument("--salida", default=str(root / "output/velada-blender"))
cli.add_argument("--vistas", default="cerrado,abierto,planta,frente")
cli.add_argument("--ancho", type=int, default=1280)
cli.add_argument("--muestras", type=int, default=24)
cli.add_argument("--malla", action="store_true")
cli.add_argument("--guardar", action="store_true")
args = cli.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])
dest = Path(args.salida).resolve()
dest.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.render.engine = "CYCLES"
scene.cycles.samples = args.muestras
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 6
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.view_settings.exposure = -0.14
prefs = bpy.context.preferences.addons["cycles"].preferences
for mode in ("OPTIX", "CUDA", "HIP", "METAL"):
    try:
        prefs.compute_device_type = mode
        prefs.refresh_devices()
    except (TypeError, RuntimeError):
        continue
    if not any(d.type == mode for d in prefs.devices):
        continue
    for d in prefs.devices:
        d.use = d.type == mode
    scene.cycles.device = "GPU"
    break


def coll(name):
    co = bpy.data.collections.new(name)
    scene.collection.children.link(co)
    return co


base = coll("01 · Caja y herrajes")
lid = coll("02 · Tapa articulada")
studio = coll("03 · Estudio y cámaras")
group = base
pivot = Vector((0, -0.157, 0.182))
hinge = bpy.data.objects.new("Abrir · eje X de 0 a 101,4 grados", None)
lid.objects.link(hinge)
hinge.empty_display_type = "ARROWS"
hinge.empty_display_size = 0.047
hinge.location = pivot
hinge.lock_location = (True, True, True)
hinge.lock_rotation = (False, True, True)
hinge.lock_scale = (True, True, True)
con = hinge.constraints.new("LIMIT_ROTATION")
con.owner_space = "LOCAL"
con.use_limit_x = True
con.max_x = 1.77
hinge["instrucciones"] = (
    "Gira la tapa con R X. En la línea de tiempo, 1 cerrado y 48 abierto."
)
units = 0.001
codes = {}


def finish(name, code, palette, metal, rough, depth, scale, style="metal"):
    mat = bpy.data.materials.new(name)
    codes[mat.name] = code
    mat.use_nodes = True
    nd = mat.node_tree.nodes
    link = mat.node_tree.links.new

    def add(typ, x, y, **attrs):
        n = nd.new("ShaderNode" + typ)
        n.location = (x, y)
        for k, v in attrs.items():
            setattr(n, k, v)
        return n

    def rgb(x):
        return (*x, 1)

    def connect(a, b):
        link(a, b)

    def noise(val, fac, detail, y):
        n = add("TexNoise", -780, y)
        n.inputs["Scale"].default_value = fac
        n.inputs["Detail"].default_value = detail
        n.inputs["Roughness"].default_value = 0.63
        n.inputs["Distortion"].default_value = 0.41 if style == "timber" else 0.17
        connect(val, n.inputs["Vector"])
        return n.outputs["Fac"]

    def mix(a, b, x, y, amount=0.5, op="MIX"):
        n = add("MixRGB", x, y, blend_type=op)
        connect(a, n.inputs[1])
        connect(b, n.inputs[2])
        n.inputs[0].default_value = amount
        return n.outputs[0]

    nd.clear()
    out = add("OutputMaterial", 700, 160)
    p = add("BsdfPrincipled", 390, 160)
    connect(p.outputs[0], out.inputs[0])
    p.inputs["Metallic"].default_value = metal
    if style == "velvet":
        p.inputs["Sheen Weight"].default_value = 0.32
        p.inputs["Sheen Tint"].default_value = (0.51, 0.072, 0.045, 1)
        p.inputs["Sheen Roughness"].default_value = 0.63
    if style == "timber":
        p.inputs["Coat Weight"].default_value = 0.097
        p.inputs["Coat Roughness"].default_value = 0.48
    tc = add("TexCoord", -1480, 100)
    v = add("VectorMath", -999, 160, operation="MULTIPLY")
    connect(tc.outputs["Object"], v.inputs[0])
    v.inputs[1].default_value = scale
    cloud = noise(v.outputs[0], 1.0, 5, 280)
    fine = noise(v.outputs[0], 6.9 if style == "timber" else 12, 3, 10)
    fleck = noise(tc.outputs["Object"], 1950 if style != "stone" else 700, 2, -300)
    body = mix(cloud, fine, -525, 260, 0.28)
    if style == "timber":
        img = add("TexImage", -810, 618)
        img.image = bpy.data.images.load(
            str(src / "original/arte/nogal-de-mesa.webp"), check_existing=True
        )
        img.extension = "MIRROR"
        connect(tc.outputs["UV"], img.inputs[0])
        sat = add("RGBToBW", -510, 630)
        connect(img.outputs["Color"], sat.inputs[0])
        amp = add("Math", -310, 607, operation="MULTIPLY")
        connect(sat.outputs[0], amp.inputs[0])
        amp.inputs[1].default_value = 6.6
        body = mix(body, amp.outputs[0], -224, 325, 0.24, "ADD")
    ramp = add("ValToRGB", 32, 391).color_ramp
    ramp.elements[0].position = 0.25
    ramp.elements[1].position = 0.79 if style == "timber" else 0.72
    for i, c in enumerate(palette):
        f = (
            ramp.elements[0]
            if not i
            else ramp.elements[-1]
            if i == 2
            else ramp.elements.new(0.55 if style == "timber" else 0.5)
        )
        f.color = rgb(c)
    rn = next(a for a in nd if a.type == "VALTORGB")
    connect(body, rn.inputs[0])
    connect(rn.outputs[0], p.inputs["Base Color"])
    dirt = mix(fine, fleck, -277, -135, 0.38)
    rr = add("MapRange", 32, 110)
    connect(dirt, rr.inputs["Value"])
    rr.inputs[3].default_value = rough - 0.21
    rr.inputs[4].default_value = rough + 0.21
    connect(rr.outputs[0], p.inputs["Roughness"])
    b = add("Bump", 52, -199)
    b.inputs["Distance"].default_value = depth * 0.001
    b.inputs["Strength"].default_value = 0.53
    connect(mix(body, dirt, -185, -370, 0.56), b.inputs["Height"])
    connect(b.outputs[0], p.inputs["Normal"])
    mat.diffuse_color = rgb(palette[1])
    return mat


wood = finish(
    "Nogal encerado · al hilo",
    81,
    [(0.022, 0.0045, 0.0018), (0.086, 0.021, 0.007), (0.262, 0.092, 0.032)],
    0.03,
    0.48,
    1.13,
    (10, 111, 125),
    "timber",
)
endwood = finish(
    "Nogal · testeros",
    81,
    [(0.021, 0.003, 0.001), (0.091, 0.022, 0.009), (0.222, 0.074, 0.024)],
    0,
    0.42,
    0.67,
    (91, 8, 113),
    "timber",
)
oak = finish(
    "Madera de raíz · remates",
    81,
    [(0.016, 0.002, 0.001), (0.075, 0.017, 0.007), (0.24, 0.061, 0.021)],
    0,
    0.40,
    0.42,
    (12, 96, 72),
    "timber",
)
steel = finish(
    "Hierro bruñido",
    83,
    [(0.048, 0.043, 0.041), (0.32, 0.33, 0.32), (0.58, 0.54, 0.42)],
    0.91,
    0.32,
    0.44,
    (24, 37, 44),
)
iron = finish(
    "Hierro pavonado",
    82,
    [(0.009, 0.007, 0.006), (0.052, 0.048, 0.045), (0.196, 0.13, 0.074)],
    0.79,
    0.44,
    0.69,
    (32, 31, 43),
)
gold = finish(
    "Latón viejo",
    84,
    [(0.116, 0.048, 0.009), (0.49, 0.245, 0.063), (0.88, 0.64, 0.26)],
    0.84,
    0.32,
    0.36,
    (46, 36, 74),
)
brass = finish(
    "Bronce ahumado",
    84,
    [(0.061, 0.014, 0.004), (0.246, 0.081, 0.017), (0.52, 0.261, 0.064)],
    0.68,
    0.37,
    0.45,
    (47, 31, 29),
)
shadow = finish(
    "Bajo la talla",
    85,
    [(0.003, 0.001, 0.0005), (0.011, 0.005, 0.002), (0.024, 0.009, 0.005)],
    0.16,
    0.54,
    0.22,
    (21, 46, 22),
)
silk = finish(
    "Terciopelo granate",
    86,
    [(0.034, 0.001, 0.003), (0.079, 0.003, 0.008), (0.16, 0.008, 0.013)],
    0.0,
    0.8,
    0.38,
    (12, 12, 16),
    "velvet",
)
slate = finish(
    "Pizarra verde",
    82,
    [(0.009, 0.018, 0.018), (0.022, 0.046, 0.039), (0.04, 0.081, 0.082)],
    0.14,
    0.59,
    1.57,
    (9, 12, 16),
    "stone",
)


# Todos los planos están en milímetros. El modelo final mide 0,498 × 0,304 m.
def mesh(name, verts, faces, m, bev=0, soft=False, web=True, detail=False):
    data = bpy.data.meshes.new(name)
    data.from_pydata([tuple(a * units for a in v) for v in verts], [], faces)
    data.materials.append(m)
    bm = bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    for edge in bm.edges:
        edge.smooth = soft and edge.calc_face_angle(0) < 1.02
    for face in bm.faces:
        face.smooth = soft
    bm.to_mesh(data)
    bm.free()
    data.update()
    uv = data.uv_layers.new()
    for loop in data.loops:
        x, y, z = data.vertices[loop.vertex_index].co
        u = 0.5 + ((y if m == endwood else x) * 1.78)
        v = 0.46 + (y if group == lid else z - 0.09) * 2.65
        uv.data[loop.index].uv = (u, v)
    ob = bpy.data.objects.new(name, data)
    group.objects.link(ob)
    ob["web"] = web
    ob["bisel_web"] = detail
    if group == lid:
        ob.parent = hinge
        ob.matrix_parent_inverse = hinge.matrix_basis.inverted()
    if bev:
        mod = ob.modifiers.new("Canto pulido", "BEVEL")
        mod.width = bev * units
        mod.segments = 3
        mod.limit_method = "ANGLE"
        mod.angle_limit = 0.56
        mod.harden_normals = True
        mod.use_clamp_overlap = True
        mod = ob.modifiers.new("Normales de la talla", "WEIGHTED_NORMAL")
        mod.keep_sharp = True
    return ob


def sweep(name, rings, m, bev=0, soft=False, cap=True, **kw):
    count = len(rings[0])
    n = len(rings)
    f = []
    for j in range(n - 1):
        for i in range(count):
            a = count * j + i
            b = count * j + (i + 1) % count
            f.append([a, b, b + count, a + count])
    if cap:
        f.extend([list(range(count))[::-1], list(range(count * (n - 1), count * n))])
    return mesh(name, [v for r in rings for v in r], f, m, bev, soft, **kw)


def box(name, x, y, z, w, d, h, m, bev=0, **kw):
    return sweep(
        name,
        [
            [
                (x + dx * w / 2, y + dy * d / 2, Z)
                for dx, dy in ((1, 1), (-1, 1), (-1, -1), (1, -1))
            ]
            for Z in (z - h / 2, z + h / 2)
        ],
        m,
        bev,
        **kw,
    )


def axes(normal):
    N = Vector(normal).normalized()
    a = N.orthogonal().normalized()
    return a, N.cross(a)


def rod(name, p, q, r, m, n=10, bev=0, **kw):
    a, b = axes(Vector(q) - Vector(p))
    return sweep(
        name,
        [
            [
                Vector(v) + r * (cos(i * 2 * pi / n) * a + sin(i * 2 * pi / n) * b)
                for i in range(n)
            ]
            for v in (p, q)
        ],
        m,
        bev,
        True,
        **kw,
    )


def tack(p, normal, r=3.1, m=gold, **kw):
    n = Vector(normal).normalized()
    a, b = axes(n)
    return sweep(
        "Remache",
        [
            [
                Vector(p)
                + r * (n * z + k * (cos(i * pi / 4) * a + sin(i * pi / 4) * b))
                for i in range(8)
            ]
            for k, z in [(1, -0.28), (0.94, 0.16), (0.54, 0.44)]
        ],
        m,
        0,
        True,
        **kw,
    )


def pipe(name, pts, r, m, n=6, **kw):
    pts = [Vector(p) for p in pts]
    rings = []
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        if not i:
            a, b = axes(d)
        else:
            a = (a - d * d.dot(a)).normalized()
            b = d.cross(a)
        rings.append(
            [
                p + r * (a * cos(j * 2 * pi / n) + b * sin(j * 2 * pi / n))
                for j in range(n)
            ]
        )
    return sweep(name, rings, m, 0, True, **kw)


def plate(name, xz, y0, y1, m, b=0, **kw):
    return sweep(name, [[(x, y, z) for x, z in xz] for y in (y0, y1)], m, b, **kw)


def arch(t, l=0):
    a, b = 152, 94
    u, v = b * sin(t), a * cos(t)
    h = math.hypot(u, v)
    return Vector((0, a * sin(t) + l * u / h, 181 + b * cos(t) + l * v / h))


def roof(x, t, l):
    return Vector((x, 0, 0)) + arch(t, l)


def band(name, x, w, l, r, m, bev=0, a=-pi / 2, b=pi / 2, n=34, **kw):
    return sweep(
        name,
        [
            [
                roof(x + dx * w / 2, t, l + d * r)
                for dx, d in ((1, 0), (-1, 0), (-1, 1), (1, 1))
            ]
            for t in (a + (b - a) * i / n for i in range(n + 1))
        ],
        m,
        bev,
        True,
        **kw,
    )


sides = (-1, 1)
box("Zócalo", 0, 0, 8, 498, 304, 16, iron, 3, detail=True)
box("Piso", 0, 0, 18, 487, 292, 10, wood, 1)
box("Fondo acolchado", 0, 0, 23, 454, 255, 9, silk, 3, detail=True)
for s in sides:
    for j in range(3):
        z = 41 + j * 53
        box("Tablón", 0, s * 142, z, 494, 20, 52.7, wood, 1.8, detail=True)
        box("Testero", s * 237, 0, z, 20, 265, 52.7, endwood, 1.7, detail=True)
    for z in (14, 171):
        box("Perfil", 0, s * 153, z, 492, 5, 8, iron, 1.05)
        box("Filete", 0, s * 155.4, z, 493, 1.4, 1.85, steel, 0.6)
        box("Canto", s * 247, 0, z, 5, 302, 9, iron, 1.1)
    box("Forro", 0, s * 129, 94, 452, 6, 142, silk, 2)
    box("Forro lateral", s * 224, 0, 94, 7, 253, 142, silk, 2)
    for z in (28, 163):
        rod("Cordón", (-220, s * 124, z), (220, s * 124, z), 1.45, brass, 7)
        rod("Cordón", (219 * s, -124, z), (219 * s, 124, z), 1.45, brass, 7)
    box("Labio", 0, s * 139.8, 173, 498, 26, 12, oak, 1.8, detail=True)
    box("Labio", s * 235, 0, 173, 26, 255, 12, oak, 1.8)
    box("Junquillo", 0, s * 137, 179, 467, 1.9, 0.85, gold, 0.3)
    box("Junquillo", s * 233, 0, 179, 1.9, 274, 0.85, gold, 0.3)
    for X in (153, 237):
        x = s * X
        w = 42 if X == 153 else 19
        for d in sides:
            box("Fleje", x, d * 155, 90, w, 7, 177, iron, 1.6, detail=True)
            for k in sides:
                box(
                    "Borde del fleje",
                    x + k * (w / 2 - 2),
                    d * 158.5,
                    90,
                    2.4,
                    2,
                    172,
                    steel,
                    0.66,
                )
            for z in (24, 153):
                tack((x, d * 159, z), (0, d, 0), 4, steel)
            for z in (61, 104):
                if X == 153:
                    di = [
                        (x + u, z + v)
                        for u, v in [(0, 18), (14, 0), (0, -18), (-14, 0)]
                    ]
                    plate("Rombo", di, 158 * d, 160 * d, steel, 0.8)
                    tack((x, d * 160.4, z), (0, d, 0), 3.7, iron)
                else:
                    tack((x, d * 159, z), (0, d, 0), 3, steel)
    for d in sides:
        box("Esquinera", s * 247, d * 142, 91, 7, 27, 176, iron, 1.5)
        for z in (26, 147):
            tack((s * 251, d * 142, z), (s, 0, 0), 4, steel)
        box("Apoyo del asa", s * 249, d * 50, 118, 9, 24, 36, iron, 2.5, detail=True)
        for z in (106, 130):
            tack((s * 254, d * 50, z), (s, 0, 0), 2.6, steel)
        rod(
            "Perno de asa",
            (s * 252, d * 50, 117),
            (s * 263, d * 50, 117),
            7.8,
            brass,
            12,
            1,
        )
        tack((s * 263, d * 50, 117), (s, 0, 0), 5.2, steel)
    pipe(
        "Asa abatible",
        [
            (s * (259 + 10 * sin(t)), 51 * cos(t), 114 - 54 * sin(t))
            for t in [i * pi / 22 for i in range(23)]
        ],
        5,
        steel,
        10,
    )
    rod("Puño del asa", (s * 269, -19, 61), (s * 269, 19, 61), 6.6, iron, 10, 1.3)
    for d in sides:
        rod("Tope del asa", (s * 269, 17 * d, 61), (s * 269, d * 20, 61), 7.3, brass)
    rod("Pasador", (s * 153 - 35, -157, 182), (s * 153 + 35, -157, 182), 4, steel, 12)
    for k in sides:
        rod(
            "Nudo fijo",
            (s * 153 + k * 16, -157, 182),
            (s * 153 + k * 32, -157, 182),
            7.1,
            iron,
            12,
            0.8,
        )
        tack((s * 153 + k * 35, -157, 182), (k, 0, 0), 6, gold)

# Escudo de la bocallave con tres labios metálicos y dos clavijas.
crest = [
    (-39, 170),
    (-45, 161),
    (-40, 125),
    (-29, 109),
    (-13, 99),
    (0, 95),
    (13, 99),
    (29, 109),
    (40, 125),
    (45, 161),
    (39, 170),
]
# Boca perforada a través de los dos metales. El hueco acaba sobre hierro ennegrecido.
hole = [
    (6.6 * math.cos(t), 136 + 6.6 * math.sin(t))
    for t in (math.radians(-60 + i * 15) for i in range(21))
]
hole.extend([(-5.3, 116), (5.3, 116)])
punch = plate("Troquel de llave", hole, 158.6, 167, shadow, web=False)
punch.hide_render = True
punch.hide_set(True)
for k, u, v, m in [
    (1, 150, 155, shadow),
    (0.966, 154, 158, steel),
    (0.89, 157, 160, iron),
    (0.71, 159, 162, gold),
    (0.62, 161, 162.6, brass),
]:
    esc = plate(
        "Escudo",
        [(x * k, 135 + (z - 135) * k) for x, z in crest],
        u,
        v,
        m,
        1.35,
        detail=True,
    )
    if m in (gold, brass):
        mod = esc.modifiers.new("Bocallave", "BOOLEAN")
        mod.operation = "DIFFERENCE"
        mod.object = punch
        mod.solver = "EXACT"
        esc.modifiers.move(2, 0)
        esc.modifiers["Canto pulido"].width = 0.00039
plate(
    "Sombra de la cerradura",
    [(-10, 146), (-10, 112), (10, 112), (10, 146)],
    159.9,
    160.22,
    shadow,
)
for s in sides:
    for z in (149, 128):
        tack((s * (33 if z > 130 else 28), 160.3, z), (0, 1, 0), 2.75, steel)
group = lid
for s in sides:
    box("Asiento de la tapa", 0, s * 140, 181.8, 495, 23, 3.8, iron, 0.8)
    box("Asiento lateral", s * 237, 0, 181.8, 22, 259, 3.8, oak, 0.9)
    rod(
        "Nudo móvil",
        (s * 153 - 14.7, -157, 182),
        (s * 153 + 14.7, -157, 182),
        7.1,
        brass,
        16,
        1.2,
    )
    box("Bisagra", s * 153, -153, 190, 27, 5, 16, brass, 0.8)
    # Testeros ciegos con los bordes suavizados.
    sweep(
        "Tímpano",
        [
            [tuple(roof(x, -pi / 2 + pi * i / 36, -2)) for i in range(37)]
            for x in (224 * s, 248 * s)
        ],
        endwood,
        2.4,
        False,
        detail=True,
    )
    band("Moldura del tímpano", 246 * s, 5, -11, 11, iron, 1.25)
    band("Borde interior", 223 * s, 4, -21, 6, brass, 1.1)
    for d in sides:
        tack((249 * s, 90 * d, 203), (s, 0, 0), 4, steel)
    tack((249 * s, 0, 220), (s, 0, 0), 11, iron)
    tack((254 * s, 0, 220), (s, 0, 0), 6, brass)
band("Bóveda de nogal", 0, 485, -14, 14, wood, 1.6, n=54)
band("Terciopelo de la bóveda", 0, 447, -19, 5.5, silk, 1, n=36)
for s in sides:
    band("Nervio", s * 151, 13, -24, 7, oak, 1.7)
    band("Dorado del nervio", s * 151, 2.8, -25, 2, gold, 0.7)
    for t in (-1.28, -0.43, 0.43, 1.28):
        tack(roof(s * 151, t, -25), arch(t) - arch(t, 1), 3.5, brass)
    # Cuatro aros con ribete y talla de puntas de diamante.
    for X, w in ((153, 44), (237, 19)):
        x = s * X
        band("Fleje curvo", x, w, -1.2, 5.5, iron, 1.0)
        for d in sides:
            band("Orla de acero", x + d * (w / 2 - 1.6), 2.8, 4, 1.6, steel, 0.55, n=29)
        count = 9 if X == 153 else 12
        for j in range(count):
            a = (j / count - 0.5) * pi
            b = ((j + 1) / count - 0.5) * pi
            mid = (a + b) / 2
            # Cuatro facetas cuyo color alterna entre acero claro y hierro.
            u = w * 0.5 - 3.1
            q = [
                roof(x - u, mid, 4.35),
                roof(x, a + 0.009, 4.35),
                roof(x + u, mid, 4.35),
                roof(x, b - 0.009, 4.35),
                roof(x, mid, 8.2),
            ]
            mesh(
                "Clavo de punta",
                q,
                [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4], [3, 2, 1, 0]],
                steel,
                0.43,
            )
            if j % 2 == 1 and X == 153:
                tack(roof(x, a, 4.55), arch(a, 1) - arch(a), 2.25, brass)

# Pestaña sujeta a la tapa.
plate(
    "Lengüeta",
    [(0, 207), (19, 182), (13, 155), (0, 148), (-13, 155), (-19, 182)],
    163.9,
    170,
    brass,
    1.8,
    detail=True,
)
plate(
    "Cara del cierre",
    [(0, 201), (14, 182), (10, 158), (0, 154), (-10, 158), (-14, 182)],
    169,
    171.6,
    gold,
    0.92,
)
rod("Eje del cierre", (-20, 159, 188), (20, 159, 188), 6.5, steel, 16, 1.25)
box("Cuello", 0, 154, 194, 24, 12, 14, iron, 1.4)
tack((0, 172, 178), (0, 1, 0), 5.4, steel)


# Taracea. El dibujo se desarrolla en la longitud de arco de la tapa.
# Cada banda sigue la bóveda y tiene bisel propio, incluso en vista rasante.
def path(*commands):
    p = [Vector(commands[0])]
    for coords in commands[1:]:
        a = p[-1]
        z = Vector(coords[-2:])
        steps = max(2, math.ceil((a - z).length / 7))
        if len(coords) == 2:
            p.extend(a.lerp(z, i / steps) for i in range(1, steps + 1))
        else:
            c = Vector(coords[:2])
            d = Vector(coords[2:4])
            steps = max(
                6, math.ceil(((a - c).length + (c - d).length + (d - z).length) / 8)
            )
            for i in range(1, steps + 1):
                u = i / steps
                v = 1 - u
                p.append(v**3 * a + 3 * u * v**2 * c + 3 * u * u * v * d + u**3 * z)
    return p


def intarsia(points, r=2, m=gold, z=0.55, sx=1, sy=1, inner=False, web=True, edge=True):
    # Coordenada tangencial aproximada. El final de la bóveda se estrecha.
    def place(q, h):
        return roof(
            q.x * sx,
            sy * (q.y / 152 + 0.126 * (q.y / 152) ** 3),
            (-19 - h if inner else h),
        )

    def ribbon(w, h, mat, name):
        rings = []
        for i, q in enumerate(points):
            l = (
                points[min(i + 1, len(points) - 1)] - points[max(0, i - 1)]
            ).normalized()
            a = Vector((l.y, -l.x))
            if abs(q.x) < 0.001:
                a = Vector((0, -1 if l.x > 0 else 1))
            if abs(q.y) < 0.001:
                a = Vector((1 if l.y > 0 else -1, 0))
            rings.append(
                [
                    place(q + w * k * a, height)
                    for k, height in [
                        (-1, h - 0.52),
                        (-0.58, h + 0.17),
                        (0.58, h + 0.17),
                        (1, h - 0.52),
                        (0.75, -0.78),
                        (-0.75, -0.78),
                    ]
                ]
            )
        sweep(name, rings, mat, soft=True, web=False)
        if not web or mat == shadow:
            return
        # En juego basta la cara y su canal tallado. La parte de estudio se
        # conserva oculta a la exportación y a la inversa.
        pts = [
            v for ring in rings for v in (ring[0], (ring[1] + ring[2]) * 0.5, ring[3])
        ]
        ob = mesh(
            name + " · juego",
            pts,
            [
                [j, j + 1, j + 4, j + 3]
                for j in range(0, len(pts) - 3, 3)
                for j in (j, j + 1)
            ],
            mat,
            soft=True,
        )
        ob.hide_render = True
        ob.hide_viewport = True
        ob.hide_set(True)
        # Aseguramos que las normales de esta superficie abierta miren fuera.
        n = ob.data.polygons[0].normal
        t = sy * points[0].y / 152
        if n.dot(arch(t, 1) - arch(t)) * (1 if not inner else -1) < 0:
            ob.data.flip_normals()

    if edge:
        ribbon(r + 1.35, 0.59, shadow if not inner else oak, "Entalle")
    ribbon(r, z + 1.02, m, "Hilo de metal" if m in (gold, brass) else "Talla")


for sx in sides:
    for sy in sides:

        def line(points, w=2, m=brass, z=0.55, *, sx=sx, sy=sy, **kw):
            intarsia(path(*points), w, m, z, sx, sy, **kw)

        # Marco hexagonal con doble junquillo de nogal.
        line([(0, 141), (121, 74), (121, 0)], 3.2, oak)
        line([(0, 133), (115, 68), (115, 0)], 1.2, gold)
        line([(38, 156), (132, 100)], 1.45, oak)
        line([(14, 151), (130, 85)], 1.23, brass)
        # Lazos y brotes que rodean el centro del dibujo.
        line(
            [
                (0, 26),
                (24, 38),
                (11, 55),
                (2, 67, 1, 92, 16, 101),
                (35, 114, 42, 89, 29, 79),
                (19, 71, 16, 82, 21, 88),
            ],
            2.3,
        )
        line(
            [(8, 7), (26, 16), (40, 5), (100, 48), (107, 25, 90, 18, 81, 22)],
            2.33,
            gold,
            1.31,
        )
        line(
            [
                (2, 7),
                (28, 31),
                (49, 49, 80, 54, 71, 70),
                (65, 80, 47, 82, 46, 65),
                (45, 51, 60, 54, 59, 63),
            ],
            2.65,
        )
        line([(36, 47), (20, 57, 38, 78, 45, 87)], 1.41, oak, 0.77)
        line([(77, 11), (90, 4, 99, 10, 109, 0)], 2.1, oak)
        line([(99, 56), (80, 70), (70, 82, 61, 86, 52, 87)], 1.45, oak, 0.55)
        line([(28, 0), (41, 9), (54, 4)], 1.24, oak)
        # Arabesco lateral del panel estrecho.
        line(
            [
                (184, 0),
                (211, 36, 181, 64, 204, 81),
                (225, 99, 226, 54, 212, 59),
                (206, 61, 207, 68, 212, 69),
            ],
            1.9,
            brass,
        )
        line([(180, 120), (192, 96, 214, 124, 224, 87)], 2, oak)
        line(
            [(182, 0), (221, 10, 220, 46, 203, 39), (190, 34, 203, 21, 207, 28)],
            1.7,
            gold,
            1,
        )
        # Forro interior con bordado mate y un pequeño sol de ocho puntas.
        line(
            [(0, 137), (106, 137), (110, 121, 125, 109, 136, 109), (136, 0)],
            1.1,
            brass,
            0.25,
            inner=True,
            edge=False,
        )
        line(
            [(0, 65), (9, 20), (31, 31), (20, 9), (65, 0)],
            1.48,
            gold,
            0.4,
            inner=True,
            edge=False,
        )
        line([(0, 40), (15, 14), (40, 0)], 1.09, brass, 0.33, inner=True, edge=False)
        # Profundidad en las esquinas de la estrella.
        line([(0, 15), (15, 0)], 2.74, gold, 1.84)
for d in sides:
    for y in (-130, 130):
        tack(roof(d * 194, y / 152, 1), arch(y / 152, 1) - arch(y / 152), 4.4, iron)
tack(roof(0, 0, 1.6), (0, 0, 1), 8.65, shadow)
tack(roof(0, 0, 4), (0, 0, 1), 5.95, gold)
tack(roof(0, 0, -19), (0, 0, -1), 8, brass)


# Atlas de la madera. Desplegar la curva por su ángulo evita que la veta se
# estire al llegar al cierre. La imagen guarda pigmento y oclusión de contacto.
def unroll(side, p):
    x, y, z = p
    if side == 0:
        t = atan2(y / 0.152, (z - 0.181) / 0.094)
        return (0.5 + x * 1.98, 0.28 + 0.535 * t / pi)
    if abs(side) == 1:
        return (0.33 + 1.27 * x, (0.655 if side > 0 else 0.883) + 1.08 * (z - 0.09))
    return (0.835 + y, (0.655 if side > 0 else 0.883) + 1.08 * (z - 0.09))


def surface(name, points):
    if name.startswith("Bóveda de nogal") and all(
        (p.y / 0.152) ** 2 + ((p.z - 0.181) / 0.094) ** 2 > 0.97 for p in points
    ):
        return 0
    if name.startswith("Tablón") and all(abs(p.y) > 0.149 for p in points):
        return 1 if points[0].y > 0 else -1
    if name.startswith("Testero") and all(abs(p.x) > 0.244 for p in points):
        return 2 if points[0].x > 0 else -2
    return None


def bake():
    # Copias de las cinco superficies en reposo a una décima de mm del
    # original, que permanece en la escena para calcular los contactos.
    target = bpy.data.images.new("Veta y contacto", 1536, 1536, alpha=False)
    mesh_data = bpy.data.meshes.new("Patrón")
    obj = bpy.data.objects.new("Patrón", mesh_data)
    studio.objects.link(obj)
    vertices = []
    faces = []
    coords = []
    slots = []

    def quad(face, key):
        if (face[1] - face[0]).cross(face[2] - face[0]).dot(
            face[0] - Vector((0, 0, 0.181))
        ) < 0:
            face.reverse()
        faces.append(list(range(len(vertices), len(vertices) + 4)))
        slots.append(1 if abs(key) == 2 else 0)
        vertices.extend(face)
        for v in face:
            coords.append(unroll(key, v))

    for j in range(54):
        quad(
            [
                roof(x, pi * (k / 54 - 0.5), 0.09) * units
                for x, k in ((-242.5, j), (242.5, j), (242.5, j + 1), (-242.5, j + 1))
            ],
            0,
        )
    for d in sides:
        quad(
            [
                Vector((x, d * 0.1521, z))
                for x, z in [
                    (-0.247, 0.01),
                    (0.247, 0.01),
                    (0.247, 0.17),
                    (-0.247, 0.17),
                ]
            ],
            d,
        )
        quad(
            [
                Vector((d * 0.2471, y, z))
                for y, z in [
                    (-0.133, 0.01),
                    (0.133, 0.01),
                    (0.133, 0.17),
                    (-0.133, 0.17),
                ]
            ],
            2 * d,
        )
    mesh_data.from_pydata(vertices, [], faces)
    mesh_data.update()
    shape = mesh_data.uv_layers.new(name="Atlas")
    grain = mesh_data.uv_layers.new(name="Veta")
    for loop in mesh_data.loops:
        x, y, z = vertices[loop.vertex_index]
        u, v = coords[loop.vertex_index]
        shape.data[loop.index].uv = (u, 1 - v)
        grain.data[loop.index].uv = (
            0.5 + (y if slots[loop.vertex_index // 4] else x) * 1.78,
            0.46 + (y if z > 0.18 else z - 0.09) * 2.65,
        )
    mesh_data.uv_layers.active_index = 0
    for m in (wood, endwood):
        mat = m.copy()
        mesh_data.materials.append(mat)
        tree = mat.node_tree
        n = tree.nodes
        connect = tree.links.new
        orig = n.new("ShaderNodeUVMap")
        orig.uv_map = "Veta"
        tex = next(q for q in n if q.type == "TEX_IMAGE")
        connect(orig.outputs[0], tex.inputs[0])
        color = next(q for q in n if q.type == "VALTORGB")
        ao = n.new("ShaderNodeAmbientOcclusion")
        ao.inputs["Distance"].default_value = 0.024
        ao.samples = 12
        mix = n.new("ShaderNodeMixRGB")
        mix.blend_type = "MULTIPLY"
        mix.inputs[0].default_value = 0.806
        connect(color.outputs[0], mix.inputs[1])
        connect(ao.outputs["AO"], mix.inputs[2])
        emission = n.new("ShaderNodeEmission")
        connect(mix.outputs[0], emission.inputs[0])
        connect(
            emission.outputs[0],
            next(q for q in n if q.type == "OUTPUT_MATERIAL").inputs[0],
        )
        img = n.new("ShaderNodeTexImage")
        img.image = target
        n.active = img
    for f, idx in zip(mesh_data.polygons, slots):
        f.material_index = idx
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    scene.cycles.device = "CPU"
    scene.cycles.samples = 6
    bpy.ops.object.bake(type="EMIT", margin=10, margin_type="EXTEND", uv_layer="Atlas")
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.quality = 93
    file = dest / "nogal.webp"
    target.save_render(str(file), scene=scene)
    blob = (dest / "malla.bin").read_bytes() + file.read_bytes()
    target = dest / "cofre-b1.bin"
    tmp = target.with_suffix(".tmp")
    tmp.write_bytes(blob)
    tmp.replace(target)
    print(
        "Atlas",
        file.stat().st_size,
        "total",
        len(blob),
        "gzip",
        len(gzip.compress(blob, 4)),
    )


# Exportación para el motor del Patio. Se conserva el mismo eje y la misma
# postura de reposo en ambas mitades. Los biseles finos quedan en la fuente.
def emit():
    deps = bpy.context.evaluated_depsgraph_get()
    res = bytearray(8)
    counts = []
    pack = struct.Struct("<hhhbbbBHH").pack
    for co in (base, lid):
        for obj in co.objects:
            if obj.type != "MESH" or not obj["web"]:
                continue
            if obj["bisel_web"]:
                obj.modifiers["Canto pulido"].segments = 1
    bpy.context.view_layer.update()
    for co in (base, lid):
        start = len(res)
        for obj in co.objects:
            if obj.type != "MESH" or not obj["web"]:
                continue
            if obj["bisel_web"]:
                obj = obj.evaluated_get(deps)
            data = obj.data
            data.calc_loop_triangles()
            code = codes[data.materials[0].name]
            uv = data.uv_layers[0].data
            normals = data.corner_normals
            verts = data.vertices
            for tri in data.loop_triangles:
                pos = [verts[i].co for i in tri.vertices]
                if (pos[1] - pos[0]).cross(pos[2] - pos[0]).length < 1e-10:
                    continue
                sheet = surface(obj.name, pos)
                material = (
                    91
                    if sheet is not None
                    else (
                        97
                        if code == 81
                        else 98
                        if data.materials[0] == brass
                        else 10 + code
                    )
                )
                for i, p in zip(tri.loops, pos):
                    # El metal y el forro sólo usan posición y normal en el
                    # visor. Omitir sus UV evita costuras y redondeos dispares.
                    if sheet is not None:
                        st = unroll(sheet, p)
                    elif material == 97:
                        st = uv[i].uv
                    else:
                        st = (0, 0)
                    res.extend(
                        pack(
                            *(round(v * 60000) for v in p),
                            *(round(v * 127) for v in normals[i].vector),
                            material,
                            *(round(max(0, min(1, v)) * 65535) for v in st),
                        )
                    )
        counts.append((len(res) - start) // 14)
    for co in (base, lid):
        for obj in co.objects:
            if obj.type == "MESH" and obj["bisel_web"]:
                obj.modifiers["Canto pulido"].segments = 3
    bpy.context.view_layer.update()
    struct.pack_into("<II", res, 0, *counts)
    (dest / "malla.bin").write_bytes(res)
    print(
        "B1",
        sum(counts) // 3,
        "triangles",
        counts,
        "gzip",
        len(gzip.compress(res, 5)),
        flush=True,
    )


bpy.context.view_layer.update()
if args.malla:
    emit()
group = studio
for i in range(-2, 3):
    for j in range(-2, 3):
        box("Piedra de la mesa", i * 624, j * 493, -27.5, 622, 491, 55, slate, 3.8)
for s in sides:
    for x, w in [(293, 1.3), (297, 0.55)]:
        box("Taracea", s * x, 0, 0.03, w, 452, 0.12, brass)
        box("Taracea", 0, s * (x - 70), 0.03, 586, w, 0.12, brass)
    for t in sides:
        for x, y, z in [(293, 223, 0), (283, 213, 0)]:
            p = [
                (x * s + u, y * t + v, 0.2)
                for u, v in [(0, -6), (-6, 0), (0, 6), (6, 0), (0, -6)]
            ]
            pipe("Rombo", p, 0.69, gold)
world = bpy.data.worlds.new("Umbría")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.24, 0.31, 0.39, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = 0.31


def aim(o, p):
    o.rotation_euler = (Vector(p) - o.location).to_track_quat("-Z", "Y").to_euler()


def light(name, xyz, size, power, rgb):
    d = bpy.data.lights.new(name, "AREA")
    d.energy = power
    d.color = rgb
    d.shape = "RECTANGLE"
    d.size, d.size_y = size
    o = bpy.data.objects.new(name, d)
    studio.objects.link(o)
    o.location = xyz
    aim(o, (0, 0, 0.17))


light("Ventana", (0.48, 0.52, 0.86), (0.52, 0.61), 12, (1, 0.82, 0.62))
light("Rebote", (-0.72, 0.1, 0.44), (0.54, 0.17), 7.4, (0.60, 0.79, 1))
light("Contraluz", (0.07, -0.52, 0.62), (0.55, 0.21), 9.2, (1, 0.71, 0.42))
light("Lector", (-0.18, 1, 0.32), (0.72, 0.36), 3.3, (1, 0.86, 0.63))


def camera(name, arr, at, width):
    cam = bpy.data.cameras.new(name)
    cam.type = "ORTHO"
    cam.ortho_scale = width
    ob = bpy.data.objects.new(name, cam)
    studio.objects.link(ob)
    ob.location = arr
    aim(ob, at)
    return ob


cams = {
    "cerrado": (camera("Tres cuartos", (-0.59, 1.38, 1.03), (0, 0, 0.128), 0.81), 0),
    "abierto": (camera("Interior", (-0.54, 1.66, 1.45), (0, -0.078, 0.216), 1.148), 1),
    "planta": (camera("Cenital", (0, 0.0001, 2), (0, 0, 0.14), 0.733), 0),
    "frente": (camera("Alzado", (0, 1.6, 0.151), (0, 0, 0.148), 0.760), 0),
    "detalle": (camera("Orfebrería", (0.42, 0.64, 0.45), (0, 0.14, 0.167), 0.287), 0),
    "bisagra": (
        camera("Trasera", (-0.75, -1.23, 0.94), (0, -0.05, 0.207), 0.966),
        0.64,
    ),
}
scene.camera = cams["cerrado"][0]
scene.frame_end = 48
for fr, angle in ((1, 0), (48, 1.77)):
    hinge.rotation_euler.x = angle
    hinge.keyframe_insert(data_path="rotation_euler", frame=fr, index=0)
scene.frame_set(1)
scene.render.resolution_x = args.ancho
scene.render.resolution_y = round(args.ancho * 0.70)
bpy.context.view_layer.objects.active = hinge
hinge.select_set(True)
if args.guardar:
    # Un encuadre útil incluso antes de entrar en la vista de cámara.
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                space = area.spaces.active
                space.overlay.show_overlays = False
                space.region_3d.view_distance = 0.94
                space.region_3d.view_location = (0, 0, 0.135)
                space.region_3d.view_rotation = (
                    scene.camera.rotation_euler.to_quaternion()
                )
                space.region_3d.view_perspective = "ORTHO"
                space.shading.color_type = "MATERIAL"
                space.shading.show_cavity = True
    bpy.ops.file.pack_all()
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(dest / "Cofre-B1.blend"))
for name in filter(None, args.vistas.split(",")):
    scene.camera, k = cams[name]
    scene.frame_set(1 + round(k * 47))
    scene.render.filepath = str(dest / (name + ".png"))
    bpy.ops.render.render(write_still=True)

if args.malla:
    scene.frame_set(1)
    bake()
