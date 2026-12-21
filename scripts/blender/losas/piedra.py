"""Cortes de pizarra verde. Color y altura comparten las mismas vetas.

Un área de reserva alrededor de cada corte cubre la vuelta de la piedra
sobre el canto y evita mezclar dibujos vecinos al reducir la textura.
"""

from math import cos, sin
from pathlib import Path

import bpy
import numpy as np

LADO = 3
PASO = 512
CAMPO = 0.82


def sat(v):
    return np.clip(v, 0, 1)


def pulso(a, b, x):
    s = sat((x - a) / (b - a))
    return s * s * (3 - 2 * s)


def ruido(x, y, semilla):
    """Campo de valor continuo. Las coordenadas se expresan en periodos."""
    r = np.random.default_rng(semilla)
    t = r.uniform(-1, 1, (257, 257)).astype("f")
    t[256, :] = t[0, :]
    t[:, 256] = t[:, 0]
    i = np.floor(x).astype("i")
    j = np.floor(y).astype("i")
    u = x - i.astype("f")
    v = y - j.astype("f")
    a = u * u * (3 - 2 * u)
    b = v * v * (3 - 2 * v)
    i &= 255
    j &= 255
    return (t[j, i] * (1 - a) + t[j, i + 1] * a) * (1 - b) + (
        t[j + 1, i] * (1 - a) + t[j + 1, i + 1] * a
    ) * b


def estrato(corte, paso):
    seed = 11677 + corte * 4097
    r = np.random.default_rng(seed)
    y, x = (np.indices((paso, paso), dtype="f") + 0.5 - paso * 0.5) / (paso * CAMPO)
    theta = (0.14, -0.46, 0.69, -0.21, 0.38, -0.72, 0.23, -0.52, 0.04)[corte]
    u = x * cos(theta) + y * sin(theta) + r.uniform(-1.0, 1.0)
    v = y * cos(theta) - x * sin(theta) + r.uniform(-1.0, 1.0)

    def n(i, a, b):
        return ruido(a, b, seed + i)

    def banda(i, a, b, niveles=5, caida=0.54):
        f = np.zeros_like(x)
        for k in range(niveles):
            f += n(i + k, a, b) * caida**k
            a, b = (a * 1.846 + b * 0.834), (b * 1.846 - a * 0.834)
        return f

    # Deposición en láminas inclinadas, plegadas por una falla común.
    ancho = banda(10, u * 1.72, v * 2.52)
    rotura = banda(20, u * 5.7, v * 7.7, 6, 0.58)
    fino = banda(30, u * 19, v * 24, 4, 0.63)
    fibra = banda(40, u * 9, v * 86, 3, 0.47)
    a = u + 0.093 * ancho + 0.034 * rotura + 0.006 * fino
    b = v + 0.147 * ancho + 0.059 * rotura + 0.012 * fino + 0.0019 * fibra
    pliegue = banda(50, a * 2.6, b * 5.8)
    laja = banda(60, a * 4, b * 23, 4, 0.51)
    tinta = banda(70, a * 11, b * 57, 3, 0.51)
    sedimento = pulso(-0.64, 0.74, pliegue + 0.43 * ancho + 0.21 * rotura)
    raso = 1 - pulso(0.017, 0.085, np.abs(laja + 0.38 * tinta - 0.16))
    relieve = pulso(-0.42, 0.51, laja + 0.29 * pliegue + 0.17 * fibra) - 0.5
    grain = r.standard_normal(x.shape).astype("f")
    puntos = n(81, x * 181, y * 181)
    micro = n(82, u * 88, v * 316)

    # La calcita sigue los planos de exfoliación, con un filón secundario
    # más quebrado. Su anchura varía y se pierde bajo los depósitos opacos.
    nucleo = np.zeros_like(x)
    veladura = np.zeros_like(x)
    veta_oscura = np.zeros_like(x)
    for i, (direccion, cota, ancho_veta) in enumerate(
        (
            ((0.23, 1.0), r.uniform(-0.34, 0.34), 0.0062),
            ((0.96, -0.46), r.uniform(-0.4, 0.4), 0.0027),
            ((0.44, 1.0), r.uniform(-0.5, 0.5), 0.002),
        )
    ):
        dx, dy = direccion
        f = (x * cos(theta) + y * sin(theta)) * dx + (
            y * cos(theta) - x * sin(theta)
        ) * dy
        g = banda(100 + 12 * i, u * 3.48, v * 3.1)
        p = f + cota + 0.128 * g + 0.042 * rotura + 0.011 * fino + 0.0032 * fibra
        w = ancho_veta * (0.83 + 0.24 * g + 0.44 * pliegue + 0.17 * tinta)
        w = np.maximum(0.0009, w)
        distancia = np.abs(p)
        intensidad = pulso(
            -0.58, 0.33, g * 0.29 + n(122 + i, a * 3.16, b * 4.44) + 0.12 * fino
        )
        intensidad *= np.clip(0.6 + 0.25 * ancho + 0.13 * tinta, 0.11, 0.99)
        nucleo += intensidad * (1 - pulso(w * 0.23, w + 0.0017, distancia))
        veladura += intensidad * np.exp(-distancia / (5.2 * w))
        veta_oscura += intensidad * np.exp(-np.abs(p + 1.6 * w) / (w * 1.28))
    # Mica y huellas de uso. La distribución deja áreas extensas en reposo.
    mica = pulso(0.69, 0.94, puntos + grain * 0.134) * pulso(
        0.29, 0.92, tinta + 0.51 * rotura
    )
    oro = pulso(0.79, 0.98, puntos + micro * 0.082) * pulso(
        0.52, 0.96, laja + 0.39 * pliegue
    )
    oquedad = pulso(0.66, 0.95, -puntos - 0.11 * grain) * pulso(-0.13, 0.91, -laja)
    raspa = np.zeros_like(x)
    for _ in range(35):
        q = r.uniform(-2.2, 2.2)
        ax, ay = r.uniform(-0.57, 0.57, 2)
        du = (x - ax) * cos(q) + (y - ay) * sin(q)
        dv = (y - ay) * cos(q) - (x - ax) * sin(q)
        largo = r.uniform(0.015, 0.16)
        raspa += np.exp(-((du / largo) ** 2) - (dv / 0.00097) ** 2)
    abrasion = raspa * sat(0.57 + 0.36 * fibra + 0.28 * grain)
    luz = (
        2.3 * ancho
        + 4.4 * rotura
        + 2.5 * fino
        + 4.7 * relieve
        + 1.32 * tinta
        + 3.4 * raso * sedimento
        + 1.51 * micro
        + 2.52 * grain
        + r.uniform(-3.2, 3.2)
        + 13 * mica
        - 16 * oquedad
        + 7 * abrasion
        - 11 * veta_oscura
    )
    base = np.array([52.5, 71.0, 69.0], dtype="f")
    rgb = base + luz[..., None] * np.array([0.92, 0.98, 0.98], dtype="f")

    def pigmento(mask, color):
        rgb[:] += mask[..., None] * np.array(color, dtype="f")

    pigmento(sedimento, (14.8, 14.0, 11.3))
    pigmento(pliegue, (-0.63, 1.03, 0.82))
    pigmento(pulso(0.45, 1.1, tinta + rotura * 0.72), (6, 2.8, -1.7))
    pigmento(nucleo, (58, 60, 54))
    pigmento(veladura, (19, 21, 19))
    pigmento(oro, (47, 31, 9))
    pigmento(1.0 - pulso(0.17, 0.61, sedimento), (-0.7, -2.1, 1.2))
    h = (
        0.65
        + 0.034 * ancho
        + 0.036 * rotura
        + 0.027 * fino
        + 0.083 * relieve
        + 0.021 * tinta
    )
    h += (
        0.029 * nucleo
        + 0.033 * mica
        - 0.12 * oquedad
        - 0.066 * abrasion
        + 0.009 * micro
        + 0.006 * grain
    )
    return np.concatenate(
        [sat(rgb / 255), np.round(np.clip(h, 0.32, 0.96) * 51)[..., None] / 51], axis=-1
    ).astype("f")


def plancha(paso=PASO):
    completa = np.empty((LADO * paso, LADO * paso, 4), dtype="f")
    for j in range(LADO):
        for i in range(LADO):
            completa[paso * j : paso * (j + 1), paso * i : paso * (i + 1)] = estrato(
                j * LADO + i, paso
            )
    return completa


def grabar(datos, destino: Path, calidad=93):
    """Alfa de datos, sin premultiplicar el color de la piedra."""
    h, w = datos.shape[:2]
    sc = bpy.context.scene
    fmt = sc.render.image_settings
    im = bpy.data.images.new(destino.stem, w, h, alpha=True, is_data=True)
    im.colorspace_settings.name = "Non-Color"
    im.alpha_mode = "CHANNEL_PACKED"
    im.pixels.foreach_set(datos[::-1].ravel())
    im.update()
    vista = sc.view_settings
    prev = (
        vista.view_transform,
        vista.look,
        fmt.file_format,
        fmt.color_mode,
        fmt.quality,
    )
    try:
        vista.view_transform = "Raw"
        vista.look = "None"
        fmt.file_format = "WEBP"
        fmt.color_mode = "RGBA"
        fmt.quality = calidad
        im.save_render(str(destino.resolve()), scene=sc)
    finally:
        (
            vista.view_transform,
            vista.look,
            fmt.file_format,
            fmt.color_mode,
            fmt.quality,
        ) = prev
        bpy.data.images.remove(im)
    print("Corte", destino.name, w, h, destino.stat().st_size, "bytes", flush=True)
