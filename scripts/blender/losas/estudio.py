"""Estudio de sobremesa. Todas las medidas en metros, sin luces horneadas."""

from pathlib import Path

import bpy
from cantera import PASO, muestra
from mathutils import Vector


def acabado(path: Path):
    mat = bpy.data.materials.new("Pizarra verde · seda mineral")
    mat.use_nodes = True
    nodos = mat.node_tree.nodes
    conectar = mat.node_tree.links.new
    bsdf = nodos.get("Principled BSDF")
    bsdf.location = (290, 380)
    bsdf.inputs["IOR"].default_value = 1.48
    bsdf.inputs["Specular IOR Level"].default_value = 0.31
    nodos.get("Material Output").location = (620, 380)
    textura = nodos.new("ShaderNodeTexImage")
    textura.location = (-570, 380)
    textura.width = 260
    im = bpy.data.images.load(str(path.resolve()))
    im.alpha_mode = "CHANNEL_PACKED"
    im.colorspace_settings.name = "sRGB"
    im.pack()
    textura.image = im
    textura.label = "RGB · color     A · relieve"
    conectar(textura.outputs["Color"], bsdf.inputs["Base Color"])
    rug = nodos.new("ShaderNodeMapRange")
    rug.location = (-150, 380)
    rug.label = "Filo de la veta"
    for i, valor in enumerate([0.32, 0.96, 0.78, 0.36]):
        rug.inputs[i + 1].default_value = valor
    conectar(textura.outputs["Alpha"], rug.inputs[0])
    conectar(rug.outputs[0], bsdf.inputs["Roughness"])
    bump = nodos.new("ShaderNodeBump")
    bump.location = (-125, 35)
    bump.label = "Incisiones · 90 µm"
    bump.inputs["Strength"].default_value = 0.53
    bump.inputs["Distance"].default_value = 0.00009
    conectar(textura.outputs["Alpha"], bump.inputs["Height"])
    conectar(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def colocar(nombre, data, desde, hacia=(0, 0, 0)):
    obj = bpy.data.objects.new(nombre, data)
    bpy.context.collection.objects.link(obj)
    obj.location = desde
    obj.rotation_euler = (
        (Vector(hacia) - Vector(desde)).to_track_quat("-Z", "Y").to_euler()
    )
    return obj


def lampara(nombre, desde, w, h, potencia, tinte):
    d = bpy.data.lights.new(nombre, "AREA")
    d.shape = "RECTANGLE"
    d.size = w
    d.size_y = h
    d.energy = potencia
    d.color = tinte
    colocar(nombre, d, desde)


def camara(nombre, desde, hacia, ancho):
    data = bpy.data.cameras.new(nombre)
    data.type = "ORTHO"
    data.ortho_scale = ancho
    data.clip_start = 0.001
    data.clip_end = 5.0
    return colocar(nombre, data, desde, hacia)


def montar(malla, imagen):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGB"
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 4
    sc.cycles.diffuse_bounces = 2
    sc.cycles.glossy_bounces = 2
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.exposure = -1.24
    sc.view_settings.look = "AgX - Medium High Contrast"
    sc.unit_settings.system = "METRIC"
    sc.unit_settings.length_unit = "MILLIMETERS"
    sc.world = bpy.data.worlds.new("Estudio")
    sc.world.color = (0.145, 0.17, 0.19)
    sc.render.resolution_percentage = 100
    sc.render.resolution_x = 1440
    sc.render.resolution_y = 904
    sc.cycles.samples = 64
    sc.camera = camara("Canto", (0.112, -0.245, 0.23), (0, 0, 0), 0.128)
    camara("Planta", (0.001, -0.125, 0.34), (0, 0, 0), 0.149)
    camara("Junta", (-0.067, -0.218, 0.09), (0.001, -0.01, -0.001), 0.091)
    lampara("Luz de ventana", (-0.18, -0.038, 0.195), 0.115, 0.22, 1.8, (1, 0.86, 0.71))
    lampara("Luz del cielo", (0.09, 0.18, 0.13), 0.27, 0.042, 0.64, (0.83, 0.93, 1))
    lampara(
        "Reflejo de la sala", (0.17, -0.135, 0.19), 0.25, 0.25, 0.58, (1, 0.94, 0.87)
    )
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, -0.157 * PASO))
    fondo = bpy.context.object
    fondo.name = "Lecho"
    fondo.dimensions = (PASO * 5, PASO * 5, PASO * 0.098)
    lecho = bpy.data.materials.new("Lecho · carbón")
    lecho.diffuse_color = (0.012, 0.011, 0.01, 1)
    lecho.roughness = 0.83
    fondo.data.materials.append(lecho)
    piedra = acabado(imagen)
    for j in range(5):
        for i in range(5):
            k = (i - 1) % 3 + 3 * ((j - 1) % 3)
            muestra(malla, piedra, i - 2, j - 2, k, realce=(i == j == 2))
    bpy.ops.object.select_all(action="DESELECT")
    return sc


def acelerador(sc):
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for modo in ("OPTIX", "CUDA", "HIP", "METAL"):
        try:
            prefs.compute_device_type = modo
            prefs.refresh_devices()
            if any(d.type == modo for d in prefs.devices):
                for d in prefs.devices:
                    d.use = d.type == modo
                sc.cycles.device = "GPU"
                break
        except (TypeError, RuntimeError):
            continue


def renderizar(sc, carpeta, camaras, ancho, muestras):
    acelerador(sc)
    sc.render.resolution_x = ancho
    sc.render.resolution_y = round(ancho * 0.628)
    sc.cycles.samples = muestras
    for nombre in camaras:
        sc.camera = bpy.data.objects[nombre]
        sc.render.filepath = str((carpeta / (nombre.lower() + ".png")).resolve())
        bpy.ops.render.render(write_still=True)
