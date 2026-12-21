"""Veta de corte longitudinal, relieve y tinte del cofre.

Una tabla tiene color propio, anillos ondulados y poros longitudinales.
La talla se hace en esa misma tabla. El mapa de alturas y su pigmento
comparten coordenadas entre el editor y la pieza ligera de la mesa.
"""

from math import atan2, pi

import numpy as np
from grabado import Gubia, escalon, sat

LADO = 2048
DUELAS = 1360
COLOR = "Tinte del cofre"
ALTURA = "Huella de gubia"


def ruido(x, y, ancho, alto, semilla):
    """Ruido de valor bicúbico. Usar un origen distinto en cada escala."""
    r = np.random.default_rng(semilla)
    datos = r.random((alto + 6, ancho + 6), dtype="f") - 0.5

    def i(t, n):
        t = t * n + 2
        e = np.floor(t).astype("i")
        f = t - e.astype("f")
        return e % (n + 5), f * f * (3 - 2 * f)

    ix, a = i(x, ancho)
    iy, b = i(y, alto)

    def linea(i):
        return datos[i, ix] * (1 - a) + datos[i, ix + 1] * a

    return linea(iy) * (1 - b) + linea(iy + 1) * b


def veta(w, h, duelas):
    # La testa exterior se desarrolla sobre un arco de más de 430 mm.
    # En el resto del atlas caben tablas horizontales de 205 mm de alto.
    x = (np.arange(w, dtype="f")[None, :] + 0.5) / w
    y = (np.arange(h, dtype="f")[:, None] + 0.5) / h
    a = 0 if duelas else 2313
    k = h / DUELAS

    def n(u, v, f=0, ox=0, oy=0):
        return ruido(x + ox, y + oy, u, round(v * k), a + f + 33 * u + 77 * v)

    resina = n(6, 5)
    poro = n(33, 126)
    rasgo = n(141, 317)
    mancha = n(18, 16)
    bruto = n(82, 68)
    fino = n(784, 596)
    # Dos escalas de fibra por encima de los anillos. Se comprimen y se
    # abren cerca de un nudo, donde el corte se vuelve más oscuro.
    curva = 0.035 * n(4, 5) + 0.011 * n(9, 8) + 0.0027 * n(29, 31) + 0.001 * n(67, 51)
    vetas = np.zeros((h, w), dtype="f")
    for cx, cy, r in (
        [
            (0.82, 0.38, 0.081),
            (0.38, 0.945, 0.051),
            (0.032, 0.72, 0.061),
            (0.615, 0.68, 0.031),
        ]
        if duelas
        else [(0.272, 0.35, 0.069), (0.87, 0.75, 0.062), (0.582, 0.91, 0.047)]
    ):
        u = (x - cx) * 0.43 / r
        v = (y - cy) * k / r
        d = u * u + v * v
        curva -= v * r * 0.77 * np.exp(-d * 1.35)
        vetas += np.exp(-3.8 * d) * (
            0.12 + 0.68 * np.exp(-21.0 * d) + 0.14 * np.sin(29.0 * np.sqrt(d))
        )
    largo = curva / k
    bandas = n(4, 41, oy=largo)
    fibras = n(26, 212, oy=largo)
    grietas = n(55, 510, oy=largo)
    anillos = (
        (y + largo) * 107 * k
        + 1.57 * n(9, 19, oy=largo)
        + 0.095 * rasgo
        + 0.132 * fibras
    )
    linea = 1.0 - escalon(0.0, 0.19, np.abs(anillos - np.round(anillos)))
    hilo = np.sin(5.1 * anillos + 1.26 * fibras) * 0.5
    poros = escalon(0.22, 0.44, -grietas - 0.17 * poro)
    polvo = escalon(0.22, 0.46, fino - 0.18 * mancha - 0.22 * bruto)
    v = (
        0.982
        + 0.51 * resina
        + 0.21 * mancha
        + 0.38 * bandas
        + 0.271 * fibras
        + 0.236 * grietas
        + 0.096 * hilo
        - 0.162 * linea
        - 0.216 * poros
        - 0.59 * vetas
        + 0.081 * poro
        + 0.126 * bruto
        + 0.112 * fino
    )
    h0 = (
        0.011 * bruto
        + 0.031 * fibras
        + 0.031 * grietas
        - 0.039 * poros
        - 0.019 * linea
        + 0.018 * fino
    )
    desgaste = sat(
        0.49 + mancha * 0.49 + resina * 0.46 + 0.42 * rasgo + 0.34 * fino + 0.32 * bruto
    )
    return (v, h0, desgaste, polvo, mancha)


def marcas(w, h, semilla):
    """Escamas en el tinte, pequeñas muescas y roces de distinta longitud."""
    rng = np.random.default_rng(semilla)
    dentado = np.zeros((h, w), dtype="f")
    for i in range(w * h // 360):
        x, y = rng.uniform(0, w), rng.uniform(0, h)
        longitud = rng.exponential(2.42) + 0.49
        if i % 19 == 0:
            longitud += rng.uniform(4, 27)
        ancho = rng.exponential(0.47) + 0.32
        giro = rng.normal(0.03, 0.34) if i % 3 else rng.uniform(-np.pi, np.pi)
        a, b = np.cos(giro), np.sin(giro)
        sx, sy = abs(a * longitud) + ancho + 2, abs(b * longitud) + ancho + 2
        x0, x1 = max(0, int(x - sx)), min(w, int(x + sx))
        y0, y1 = max(0, int(y - sy)), min(h, int(y + sy))
        u = np.arange(x0, x1, dtype="f")[None, :] - x
        v = np.arange(y0, y1, dtype="f")[:, None] - y
        r = ((a * u + b * v) / longitud) ** 2 + ((a * v - b * u) / ancho) ** 2
        dentado[y0:y1, x0:x1] += np.maximum(1.0 - r, 0) * rng.uniform(-1, 1)
    return dentado


def madera(brillo=1.0):
    alto = LADO - DUELAS
    altura = np.empty((LADO, LADO), dtype="f")
    surcos = np.empty((LADO, LADO), dtype="f")
    color = np.empty((LADO, LADO, 3), dtype="f")
    for dimensiones, offset, boveda in [(DUELAS, 0, True), (alto, DUELAS, False)]:
        veta_base, micro, roce, motas, pigmento = veta(LADO, dimensiones, boveda)
        huella = marcas(LADO, dimensiones, dimensiones)
        if boveda:
            fondo, corte, luz = Gubia(LADO // 2, DUELAS // 2).traceria()
            # Sombra corta de las abrazaderas que descansan sobre las duelas.
            x = abs((np.arange(LADO, dtype="f") + 0.5) / LADO - 0.5) * 528
            vano = np.minimum(abs(x - 171) - 21.5, 258.5 - x)
            corte *= 0.52 + 0.48 * escalon(-1, 11, vano)
            centro = np.abs(
                (np.arange(DUELAS, dtype="f")[:, None] + 0.5) / DUELAS - 0.5
            )
            # La mano roza sobre todo el frente y los cantos. El aceite
            # oscurece la madera sin enmascarar las fibras bajo la chapa.
            corte *= 1.0 - 0.274 * escalon(0.26, 0.497, centro)
            corte *= 0.77 + 0.23 * escalon(194, 215, x)
            corte *= 1.0 - 0.18 * escalon(209, 235, x) * escalon(0.10, 0.395, centro)
            roce = sat(
                roce * 0.87 + escalon(0.29, 0.489, centro) * 0.14 + pigmento * 0.36
            )
            pigmento += 0.151 * (luz - 0.5)
        else:
            fondo, corte, luz = 0.47, 1.0, 0
        region = np.s_[offset : offset + dimensiones, :]
        altura[region] = sat(fondo + micro - 0.084 * np.abs(huella))
        surcos[region] = sat(fondo)
        dorado = sat(
            luz
            * brillo
            * (0.47 + 0.55 * roce)
            * (0.88 + 0.21 * escalon(0.53, 1.34, veta_base))
        )
        refugio = sat(corte * 0.91)
        pulido = escalon(0.63, 1.24, veta_base) * 0.65 + roce * 0.23
        # Valores de pigmento antes de iluminar, en sRGB. Las fibras y
        # los pequeños arañazos continúan en la parte alta del grabado.
        for j, (raiz, sol, incrustacion) in enumerate(
            zip((0.176, 0.104, 0.096), (0.358, 0.222, 0.185), (0.684, 0.491, 0.261))
        ):
            madera = (raiz + (sol - raiz) * pulido) * (
                0.671 + 0.332 * veta_base + (0.061 if j == 0 else 0.013) * pigmento
            )
            filo = incrustacion * (0.658 + 0.229 * veta_base + 0.214 * roce)
            color[region][:, :, j] = sat(
                ((1 - dorado) * madera + dorado * filo) * corte
                + (
                    0.089 * motas
                    + 0.063 * (veta_base - 0.9)
                    + 0.235 * huella
                    + 0.073 * (roce - 0.5)
                )
                * refugio
            )
    return color, altura, surcos


def desarrollo(tipo, nombre, cara, x, y, z):
    """Escoger un plano que no colapse de canto. Los cortes de la duela
    y los nervios de la bóveda no comparten proyección con la ornamentación."""
    nx, ny, nz = map(abs, cara.normal)
    if tipo == "boveda":
        radial = cara.center.y * cara.normal.y + (cara.center.z - 0.185) * cara.normal.z
        if radial > 0.025:
            u = 0.5 + x / 528
            a = 0.5 + atan2(y / 147, (z - 185) / 128) / pi
            return u, (3 + a * (DUELAS - 6)) / LADO
        if radial < -0.025:
            u = 0.5 + x / 572
            a = 0.5 + atan2(y / 133.4, (z - 185) / 114.4) / pi
        elif nx > 0.5:
            u, a = 0.5 + y / 502, (z - 156) / 183
        else:
            u, a = 0.5 + x / 565, 0.5 + y / 389
    elif nombre.startswith("Nervio"):
        if nx > 0.5:
            u, a = 0.5 + y / 394, (z - 153) / 162
        elif cara.center.z < 0.18501:
            u, a = 0.5 + x / 510, 0.5 + y / 339
        else:
            u = 0.5 + atan2(y / 132, (z - 185) / 112) / (pi * 1.17)
            a = 0.5 + (abs(x) - 171) / 193
    elif nz >= max(nx, ny):
        if tipo == "piso":
            u, a = 0.5 + x / 598, 0.5 + y / 272
        elif tipo == "lado" or nombre.startswith(("Junta lateral", "Junquillo corto")):
            u, a = 0.5 + (y + 54) / 598, 0.5 + x / 599
        else:
            u, a = 0.5 + x / 598, 0.5 + y / 318
    else:
        u = 0.5 + ((y + 54) if nx > ny else x) / 598
        if tipo == "lado":
            a = (z - 14) / 309
        elif tipo == "raiz":
            a = (z + 9) / 217
        else:
            a = z / 204
    if not (0 <= u <= 1 and 0 <= a <= 1):
        raise ValueError(f"{nombre}: cara fuera del desarrollo {(u, a)}")
    return u, (DUELAS + 7 + a * (LADO - DUELAS - 14)) / LADO


def espacio_uv(b):
    for grupo in b.partes[:3]:
        for ob in grupo.objects:
            if ob.type != "MESH":
                continue
            tipo = ob["acabado"]
            if tipo not in ("tabla", "piso", "lado", "boveda", "raiz"):
                continue
            data = ob.data
            uv = data.uv_layers.new(name="Veta")
            for poly in data.polygons:
                for idx in poly.loop_indices:
                    p = data.vertices[data.loops[idx].vertex_index].co
                    uv.data[idx].uv = desarrollo(tipo, ob.name, poly, *(p * 1000))
