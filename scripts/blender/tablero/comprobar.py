"""Prueba del archivo de estudio ya reabierto en Blender sin scripts automáticos."""

import bpy
from mathutils import Vector


def limites(obj):
    pts = [obj.matrix_world @ Vector(p) for p in obj.bound_box]
    return [(min(x), max(x)) for x in zip(*pts, strict=True)]


def cerca(a, b):
    # Tolerancia de dos micras en el modelo.
    assert abs(a - b) < 0.000002, (a, b)


def revisar():
    partida, regla = [bpy.data.scenes[x] for x in ("01 · Partida", "02 · Cartografía")]
    assert bpy.context.scene == partida and partida.camera.name == "Velada"
    assert regla.camera.name == "Medir"
    assert not bpy.data.libraries
    fotos = {i.name: i for i in bpy.data.images}
    for key in [
        "pizarra.webp",
        "moldura.webp",
        "rio.webp",
        "creciente.png",
        "nogal-de-mesa.webp",
    ]:
        assert fotos[key].packed_file and min(fotos[key].size) > 0, key
    assert any("Velada" in f.name and f.packed_file for f in bpy.data.fonts)
    assert "cinzel-OFL.txt" in bpy.data.texts
    assert all(not t.use_module for t in bpy.data.texts)
    bpy.context.view_layer.update()
    mesa = partida.objects
    cajas = regla.objects
    assert mesa["Brújula"] == cajas["Brújula"]
    assert mesa["Aguja imantada"].parent == mesa["Brújula"]
    for forma in ["Medir", "Señalar"]:
        key = "Alojamiento · " + forma
        assert key in mesa and key not in cajas
    for forma in ["Ancho", "Alto"]:
        key = "Alojamiento · " + forma
        assert key in cajas and key not in mesa
        assert any(o.name.startswith("Corona moleteada") for o in cajas[key].children)
        assert any(o.name.startswith("Esfera de marfil") for o in cajas[key].children)
    for util, alojamiento in [
        ("Carrete de medida", "Medir"),
        ("Pluma de señales", "Señalar"),
        ("Tintero", "Señalar"),
        ("Muestra del río · zócalo y agua", "Zonas"),
    ]:
        assert mesa[util].parent == mesa["Alojamiento · " + alojamiento]
    marco = limites(mesa["Listones de nogal y taracea"])
    cerca(marco[2][0], limites(mesa["Sobre"])[2][1])
    cama = limites(mesa["Lecho de la pizarra"])
    for i in range(6):
        for j in range(4):
            n = f"Pizarra {chr(65 + i)}{j + 1}"
            p = mesa[n]
            assert p == cajas[n] and len(p.data.polygons) == 226
            cerca(p.location.x, (i - 2.5) * 0.05)
            cerca(p.location.y, (1.5 - j) * 0.05)
            cerca(limites(p)[2][0], cama[2][1])
            cerca(limites(p)[2][1], 0)
    for prefijo, casillas in [
        ("Creciente", ["A1", "A4", "F1", "F4"]),
        ("Rosa", ["C2", "C3", "D2", "D3"]),
    ]:
        for casilla in casillas:
            hijo = mesa[prefijo + " · " + casilla]
            assert (
                hijo.parent == mesa["Pizarra " + casilla]
                and len(hijo.data.polygons) > 900
            )
            for eje, calado in zip(
                limites(hijo)[:2], limites(hijo.parent)[:2], strict=True
            ):
                assert calado[0] < eje[0] < eje[1] < calado[1]
    # Accionar C3 y comprobar que el resto de la taracea sigue en la piedra.
    pos = {o.name: o.matrix_world.translation.copy() for o in mesa}
    c3 = mesa["Pizarra C3"]
    try:
        c3.location.z += 0.003125
        bpy.context.view_layer.update()
        for o in mesa:
            delta = o.matrix_world.translation - pos[o.name]
            esperado = 0.003125 if o.name in ("Rosa · C3", "Pizarra C3") else 0
            cerca(delta.z, esperado)
            cerca(delta.xy.length, 0)
    finally:
        c3.location.z = 0
        bpy.context.view_layer.update()
    print(
        "Dos escenas, 24 piedras, juntas, herrajes, tipografía y cinco imágenes integradas."
    )
    print(
        "Huella del bastidor", *(round(1000 * (b - a), 3) for a, b in marco[:2]), "mm"
    )


if __name__ == "__main__":
    revisar()
