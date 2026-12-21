"""Estudio cerrado de volumen y herrajes a partir de medidas exteriores reales.
Sin dependencia del exportador de Velada ni de la geometría de su cofre.
"""

import sys
from math import cos, pi, sin
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

dest = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
dest.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.samples = 24
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 5
sc.render.resolution_x, sc.render.resolution_y = 1560, 1020
sc.render.resolution_percentage = 100
sc.view_settings.look = "AgX - Medium High Contrast"
sc.unit_settings.system = "METRIC"
prefs = bpy.context.preferences.addons["cycles"].preferences
try:
    prefs.compute_device_type = "OPTIX"
    prefs.refresh_devices()
    for dev in prefs.devices:
        dev.use = dev.type == "OPTIX"
    if any(d.use for d in prefs.devices):
        sc.cycles.device = "GPU"
except (RuntimeError, TypeError):
    pass
sc.world = bpy.data.worlds.new("Estudio")
sc.world.color = (0.18, 0.19, 0.207)


def clay(name, color):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    surf = mat.node_tree.nodes.get("Principled BSDF")
    surf.inputs["Base Color"].default_value = mat.diffuse_color
    surf.inputs["Roughness"].default_value = 0.73
    return mat


shell = clay("Tierra cruda", (0.335, 0.264, 0.198))
trim = clay("Yeso", (0.55, 0.465, 0.349))
strap = clay("Grafito", (0.104, 0.09, 0.075))
edge = clay("Piedra", (0.274, 0.24, 0.192))
hole = clay("Hueco", (0.013, 0.009, 0.008))
floor = clay("Fondo", (0.033, 0.048, 0.045))


def point(xyz):
    return Vector(xyz) * 0.001


def mesh(name, verts, faces, mat, b=0):
    data = bpy.data.meshes.new(name)
    data.from_pydata([point(p) for p in verts], [], faces)
    bm = bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(data)
    bm.free()
    data.update()
    ob = bpy.data.objects.new(name, data)
    sc.collection.objects.link(ob)
    data.materials.append(mat)
    if b:
        m = ob.modifiers.new("Bisel", "BEVEL")
        m.width = b * 0.001
        m.segments = 3
        m.harden_normals = True
        ob.modifiers.new("Normales", "WEIGHTED_NORMAL")
    return ob


def extrude(name, pts, axis, a, b, material, bevel=0):
    n = len(pts)

    def insert(p, z):
        return (*p[:axis], z, *p[axis:])

    return mesh(
        name,
        [insert(p, z) for z in (a, b) for p in pts],
        [list(range(n)), list(range(n, 2 * n))]
        + [[i, (i + 1) % n, (i + 1) % n + n, n + i] for i in range(n)],
        material,
        bevel,
    )


def block(name, x, y, z, w, d, h, mat, bevel=1):
    return extrude(
        name,
        [
            (x + i * w / 2, y + j * d / 2)
            for i, j in [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        ],
        2,
        z - h / 2,
        z + h / 2,
        mat,
        bevel,
    )


def wire(name, pts, r, mat):
    data = bpy.data.curves.new(name, "CURVE")
    data.dimensions = "3D"
    data.bevel_depth = r * 0.001
    data.bevel_resolution = 4
    data.use_fill_caps = True
    s = data.splines.new("POLY")
    s.points.add(len(pts) - 1)
    for v, p in zip(s.points, pts):
        v.co = (*point(p), 1)
    ob = bpy.data.objects.new(name, data)
    sc.collection.objects.link(ob)
    data.materials.append(mat)


def bead(pos, r, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=16, ring_count=10, radius=r * 0.001, location=point(pos)
    )
    bpy.context.object.name = "Remache"
    bpy.context.object.data.materials.append(mat)


# Envolvente objetivo 570 × 305 × 320 mm sin asas. Las bandas exteriores
# rematan el arco. La relación alto/caja se ensaya aparte de la decoración.
z0 = 185


def roof(t, off=0):
    return ((147 + off) * sin(t), z0 + (128 + off) * cos(t))


def arc(off):
    return [roof((i / 96 - 0.5) * pi, off) for i in range(97)]


def bow(x, w, bottom, top, mat):
    extrude("Arco", arc(top) + arc(bottom)[::-1], 0, x - w / 2, x + w / 2, mat, 0.47)


ground = block("Suelo", 0, 0, -13, 7000, 7000, 26, floor, 0)
block("Basamento", 0, 0, 9, 570, 303, 18, strap, 3)
block("Base", 0, 0, 22, 568, 300, 9, edge, 1.3)
block("Caja", 0, 0, 97, 560, 288, 153, shell, 2)
block("Marco", 0, 0, 176, 565, 298, 12, edge, 1.6)
block("Junta", 0, 0, 183, 563, 295, 4, hole, 0.6)
extrude("Tapa", arc(0), 0, -282, 282, shell, 1.65)
for sign in (-1, 1):
    x = sign * 282
    bow(x, 4, -10, 1, strap)
    bow(x, 6, -3, 1, trim)
    for u, w, n in [(171, 42, 11), (269, 21, 15)]:
        x = u * sign
        bow(x, w, -1, 3.8, strap)
        for side in (-1, 1):
            block("Fleje", x, side * 147, 98, w, 6, 150, strap, 1.2)
            for k in (-1, 1):
                block(
                    "Perfil",
                    x + k * (w / 2 - 2),
                    side * 150.5,
                    98,
                    2,
                    1.9,
                    147,
                    edge,
                    0.57,
                )
            for z in (37, 155):
                bead((x, side * 150, z), 3.7, trim)
        for k in (-1, 1):
            bow(x + k * (w / 2 - 2.2), 2.3, 3, 5.2, trim)
        for i in range(n):
            t = pi * ((i + 0.5) / n - 0.5)
            a = pi * 0.46 / n
            h = w / 2 - 4
            mesh(
                "Pirámide",
                [
                    (x, *roof(t - a, 3.7)),
                    (x - h, *roof(t, 3.7)),
                    (x, *roof(t + a, 3.7)),
                    (x + h, *roof(t, 3.7)),
                    (x, *roof(t, 7)),
                ],
                [[j, (j + 1) % 4, 4] for j in range(4)] + [[0, 1, 2, 3]],
                edge,
                0.41,
            )
        if w > 30:
            for z in (71, 121):
                extrude(
                    "Rombo",
                    [(x, z - 10), (x - 10, z), (x, z + 10), (x + 10, z)],
                    1,
                    -152,
                    -149,
                    edge,
                    1,
                )
                bead((x, -152, z), 2, strap)
    # Suspensión del asa y tope de apoyo lateral.
    for side in (-1, 1):
        block("Soporte", 283 * sign, side * 47, 124, 11, 26, 34, strap, 3.2)
        wire("Ojo", [(sign * 296, side * 47 + y, 125) for y in (-10, 10)], 9, edge)
        bead((293 * sign, side * 47, 112), 3, trim)
    wire(
        "Asa",
        [(sign * 296, 47, 126), (sign * 301, 62, 126), (sign * 301, 62, 103)]
        + [
            (sign * 301, 62 * cos(i * pi / 48), 103 - 50 * sin(i * pi / 48))
            for i in range(1, 49)
        ]
        + [(sign * 301, -62, 126), (sign * 296, -47, 126)],
        4.3,
        edge,
    )


# Recercado de la bocallave embutida, con la lengüeta unida a la tapa.
def front(name, outline, back, thick, mat, bev):
    return extrude(name, outline, 1, -back - thick, -back, mat, bev)


support = [
    (-43, 160),
    (-23, 169),
    (0, 164),
    (23, 169),
    (43, 160),
    (37, 141),
    (38, 106),
    (16, 94),
    (0, 80),
    (-16, 94),
    (-38, 106),
    (-37, 141),
]
front("Placa rebajada", support, 143, 5, strap, 1.7)
front(
    "Escudo",
    [(x * 0.83, 126 + (z - 126) * 0.87) for x, z in support],
    148,
    2.1,
    edge,
    1,
)
for s in [-1, 1]:
    for z in (111, 151):
        bead((s * 27, -150, z), 2.9, trim)
    # Remates del rombo vistos desde arriba.
    wire(
        "Voluta",
        [
            (
                s * (38 + 17 * (1 - i / 70) * cos(i * 0.125 - 1.6)),
                -149 + 2 * sin(i * 0.125),
                217 + 17 * (1 - i / 70) * sin(i * 0.125 - 1.6),
            )
            for i in range(56)
        ],
        3.3,
        edge,
    )
    wire(
        "Remate",
        [(s * 38, -149, 200), (s * 26, -149, 203), (s * 14, -149, 215)],
        3.3,
        edge,
    )
front(
    "Rombo de la tapa", [(0, 249), (26, 217), (0, 187), (-26, 217)], 133, 17, strap, 1.6
)
front("Careta", [(0, 241), (20, 217), (0, 194), (-20, 217)], 150, 2.4, edge, 1)
front("Resalte", [(0, 232), (10, 217), (0, 203), (-10, 217)], 152, 2.6, trim, 0.85)
block("Apoyo de charnela", 0, -148, 192, 43, 9, 10, strap, 1.3)
for x in (-17, 0, 17):
    wire(
        "Charnela",
        [(x - 7.9, -153, 187), (x + 7.9, -153, 187)],
        5.7,
        strap if x else edge,
    )
front(
    "Aldaba",
    [(-11, 184), (-10, 168), (-16, 154), (0, 139), (16, 154), (10, 168), (11, 184)],
    151,
    4,
    edge,
    1.2,
)
front("Botón", [(0, 163), (9, 154), (0, 145), (-9, 154)], 155, 3, trim, 1)
bpy.ops.mesh.primitive_cylinder_add(
    vertices=40,
    radius=0.010,
    depth=0.003,
    location=point((0, -151, 122)),
    rotation=(pi / 2, 0, 0),
)
bpy.context.object.data.materials.append(strap)
front(
    "Bocallave",
    [(5 * cos(t * pi / 16), 122 + 5 * sin(t * pi / 16)) for t in range(-5, 22)]
    + [(-4, 108), (4, 108)],
    152,
    1,
    hole,
    0.17,
)


def aim(o, xyz):
    o.rotation_euler = (point(xyz) - o.location).to_track_quat("-Z", "Y").to_euler()


for pos, power, size in [
    ((-480, -430, 900), 12, 0.48),
    ((270, 440, 620), 9, 0.46),
    ((650, -490, 280), 4, 0.6),
]:
    lamp = bpy.data.lights.new("Luz", "AREA")
    lamp.energy = power
    lamp.size = size
    o = bpy.data.objects.new("Luz", lamp)
    sc.collection.objects.link(o)
    o.location = point(pos)
    aim(o, (0, 0, 130))
cam = bpy.data.cameras.new("Perfil")
cam.type = "ORTHO"
sc.camera = bpy.data.objects.new("Vista", cam)
sc.collection.objects.link(sc.camera)
bpy.context.preferences.filepaths.save_version = 0
for name, pos, scale in [
    ("forma", (820, -1470, 870), 0.848),
    ("lado", (1800, 0, 154), 0.724),
    ("frontal", (0, -1750, 154), 0.724),
]:
    sc.camera.location = point(pos)
    aim(sc.camera, (0, 0, 154))
    cam.ortho_scale = scale
    ground.visible_camera = name == "forma"
    if name == "forma":
        for area in bpy.context.screen.areas:
            if area.type == "VIEW_3D":
                space = area.spaces.active
                space.overlay.show_overlays = False
                space.shading.color_type = "MATERIAL"
                space.shading.show_cavity = True
                space.region_3d.view_perspective = "CAMERA"
        bpy.ops.wm.save_as_mainfile(filepath=str(dest / "Volumen.blend"))
    else:
        sc.world.color = (0.045, 0.061, 0.059)
    sc.render.filepath = str(dest / (name + ".png"))
    bpy.ops.render.render(write_still=True)
