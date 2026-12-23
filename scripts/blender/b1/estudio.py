"""Luz de taller y encuadres de revisión a escala constante."""

import bpy
from mathutils import Vector
from taller import suave


def enfocar(obj, p):
    obj.rotation_euler = (Vector(p) - obj.location).to_track_quat("-Z", "Y").to_euler()


def montar(dest, ancho, muestras):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.use_denoising = True
    sc.cycles.samples = muestras
    sc.cycles.max_bounces = 6
    sc.render.resolution_percentage = 100
    sc.render.resolution_x = ancho
    sc.render.resolution_y = round(0.71 * ancho)
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGB"
    sc.view_settings.look = "AgX - Medium High Contrast"
    sc.unit_settings.system = "METRIC"
    sc.world = bpy.data.worlds.new("Ambiente")
    sc.world.color = (0.139, 0.158, 0.18)
    dest.mkdir(parents=True, exist_ok=True)
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for modo in ("OPTIX", "CUDA", "HIP", "METAL"):
        try:
            prefs.compute_device_type = modo
            prefs.refresh_devices()
            if any(d.type == modo for d in prefs.devices):
                for dev in prefs.devices:
                    dev.use = dev.type == modo
                sc.cycles.device = "GPU"
                break
        except (RuntimeError, TypeError):
            pass
    return sc


def arcilla():
    colores = {
        "tabla": (0.35, 0.29, 0.232),
        "piso": (0.33, 0.249, 0.179),
        "boveda": (0.35, 0.29, 0.232),
        "lado": (0.343, 0.274, 0.221),
        "raiz": (0.264, 0.218, 0.173),
        "plata": (0.539, 0.476, 0.384),
        "acero": (0.27, 0.238, 0.205),
        "hierro": (0.093, 0.084, 0.079),
        "oscuro": (0.009, 0.005, 0.004),
        "fondo": (0.034, 0.051, 0.048),
        "laton": (0.436, 0.328, 0.21),
        "talla": (0.19, 0.132, 0.096),
    }
    res = {}
    for estilo, c in colores.items():
        m = bpy.data.materials.new(estilo)
        m.use_nodes = True
        m.diffuse_color = (*c, 1)
        n = m.node_tree.nodes.get("Principled BSDF")
        n.inputs["Base Color"].default_value = m.diffuse_color
        n.inputs["Roughness"].default_value = 0.71
        res[estilo] = m
    return res


def estudio(b):
    b.grupo = 3
    suelo = b.caja("Base de estudio", 0, 0, -12.8, 90000, 90000, 25.6, "fondo", 0)
    for nombre, pos, potencia, tam, rgb in [
        ("Ventana", (0.64, 0.56, 0.88), 13.1, (0.61, 0.39), (1, 0.82, 0.63)),
        ("Contraluz", (-0.13, -0.65, 0.84), 11.2, (0.65, 0.23), (1, 0.78, 0.55)),
        ("Reflejo", (-0.83, 0.08, 0.51), 6.8, (0.43, 0.2), (0.63, 0.795, 1)),
        ("Frente", (-0.32, 1, 0.41), 4.4, (0.68, 0.37), (1, 0.908, 0.785)),
    ]:
        luz = bpy.data.lights.new(nombre, "AREA")
        luz.energy = potencia
        luz.shape = "RECTANGLE"
        luz.size, luz.size_y = tam
        luz.color = rgb
        o = bpy.data.objects.new(nombre, luz)
        b.partes[3].objects.link(o)
        o.location = pos
        enfocar(o, (0, 0, 0.165))
    vistas = {
        "cerrado": ((-0.845, 1.51, 0.903), (0, 0, 0.159), 0.867, 1),
        "abierto": ((-0.497, 1.52, 1.48), (0, -0.099, 0.244), 1.136, 61),
        "medio": ((-0.845, 1.51, 0.903), (0, -0.071, 0.238), 1.104, 31),
        "lengueta": ((-0.45, 0.79, 0.51), (0, 0.148, 0.209), 0.308, 12),
        "perfil": ((-1.4, 0.15, 0.365), (0, -0.068, 0.235), 1.011, 42),
        "bisagras": ((0.72, -1.23, 0.951), (0, -0.089, 0.181), 0.884, 21),
        "cenital": ((0, 0.0001, 2.1), (0, 0, 0.14), 0.706, 1),
        "talla": ((-0.119, 0.315, 1.3), (0, 0, 0.279), 0.419, 1),
        "mesa": ((-0.478, 1.118, 1.745), (0, 0, 0.137), 0.877, 1),
        "rasante": ((-0.263, 1.164, 0.539), (0, 0, 0.294), 0.497, 1),
        "frontal": ((0, 1.6, 0.165), (0, 0, 0.16), 0.753, 1),
        "asa": ((-0.97, 0.409, 0.385), (-0.272, 0, 0.135), 0.495, 1),
        "cierre": ((-0.33, 0.98, 0.46), (0, 0.139, 0.166), 0.294, 1),
        "planta": ((0, 0.0001, 2.1), (0, -0.095, 0.19), 0.922, 61),
    }
    cams = {}
    for nombre, (pos, mira, ancho, fotograma) in vistas.items():
        cam = bpy.data.cameras.new(nombre)
        cam.type = "ORTHO"
        cam.ortho_scale = ancho
        o = bpy.data.objects.new(nombre, cam)
        b.partes[3].objects.link(o)
        o.location = pos
        enfocar(o, mira)
        cams[nombre] = o, fotograma
    return cams, suelo


def camara_de_apertura(sc, b, cams):
    """F12 sigue la altura de la tapa en los 61 fotogramas del editable."""
    inicio, fin = (cams[n][0] for n in ("cerrado", "abierto"))
    cam = inicio.copy()
    cam.name = "Apertura"
    cam.data = inicio.data.copy()
    cam.data.name = cam.name
    b.partes[3].objects.link(cam)
    for f in range(sc.frame_start, sc.frame_end + 1):
        k = suave(f, 4, 60)
        cam.location = inicio.location.lerp(fin.location, k)
        cam.rotation_euler = (
            inicio.rotation_euler.to_quaternion()
            .slerp(fin.rotation_euler.to_quaternion(), k)
            .to_euler()
        )
        ancho = (
            inicio.data.ortho_scale
            + (fin.data.ortho_scale - inicio.data.ortho_scale) * k
        )
        cam.data.ortho_scale = ancho + 0.30 * k * (1 - k)
        # El borde del fondo gana altura sobre todo a mitad de recorrido.
        desfase = k * (0.041 + 0.18 * (1 - k)) * cam.data.ortho_scale * 0.71
        cam.location -= cam.rotation_euler.to_matrix() @ Vector((0, desfase, 0))
        cam.keyframe_insert("location", frame=f)
        cam.keyframe_insert("rotation_euler", frame=f)
        cam.data.keyframe_insert("ortho_scale", frame=f)
    sc.frame_set(sc.frame_start)
    return cam


def vista_de_trabajo(sombra):
    """Material visible al girar y editar sin tener que arrancar Cycles."""
    sombra.type = "SOLID"
    sombra.light = "STUDIO"
    sombra.studio_light = "studio.sl"
    sombra.color_type = "TEXTURE"
    sombra.show_object_outline = False
    sombra.show_specular_highlight = False
    sombra.show_shadows = True
    sombra.shadow_intensity = 0.32
    sombra.show_cavity = True
    sombra.cavity_type = "BOTH"
    sombra.curvature_ridge_factor = 0.66
    sombra.curvature_valley_factor = 1.48
    sombra.cavity_ridge_factor = 0.82
    sombra.cavity_valley_factor = 1.5


def fotos(sc, b, a):
    cams, suelo = estudio(b)
    sc.camera = cams["cerrado"][0]
    if a.guardar:
        sc.camera = camara_de_apertura(sc, b, cams)
        if a.comprobar:
            from comprobar import validar_encuadre

            validar_encuadre(sc, b.partes[:3])
        if a.tinte is not None:
            sc.display.light_direction = (0.53, 0.46, 0.96)
            b.acabados["fondo"].diffuse_color = (0.112, 0.145, 0.131, 1)
            vista_de_trabajo(sc.display.shading)
        for area in bpy.context.screen.areas:
            if area.type == "VIEW_3D":
                space = area.spaces.active
                space.overlay.show_overlays = False
                space.shading.color_type = "MATERIAL"
                space.shading.show_cavity = True
                if a.tinte is not None:
                    vista_de_trabajo(space.shading)
                space.region_3d.view_distance = 0.81
                space.region_3d.view_location = (0, -0.044, 0.22)
                space.region_3d.view_rotation = sc.camera.rotation_euler.to_quaternion()
                space.region_3d.view_perspective = "ORTHO"
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.file.pack_all()
        bpy.ops.wm.save_as_mainfile(filepath=str(a.salida / "Cofre.blend"))
    for nombre in filter(None, a.vistas.split(",")):
        sc.camera, fr = cams[nombre]
        suelo.visible_camera = nombre != "frontal"
        sc.frame_set(fr)
        sc.render.filepath = str(a.salida / (nombre + ".png"))
        bpy.ops.render.render(write_still=True)
