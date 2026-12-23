"""Grano periódico sin motivos dibujados. Cuatro frecuencias para el material."""

import numpy as np
from piedra import grabar


def fabricar(destino, n=768):
    # La misma materia sirve para los pequeños objetos y para los suelos.
    # Rojo: masa. Verde: áridos. Azul: bordes de fractura. Alfa: polvo y micas.
    y, x = (np.indices((n, n), dtype="f") + 0.5) / n
    azar = np.random.default_rng(9864)

    def ruido(u, v, lado):
        values = azar.standard_normal((lado, lado), dtype=np.float32)
        i, j = u * lado, v * lado
        s, t = i % 1, j % 1
        a, b = np.floor(i).astype("int32"), np.floor(j).astype("int32")
        s = s * s * (3 - 2 * s)
        t = t * t * (3 - 2 * t)
        p, q = values[b % lado, a % lado], values[b % lado, (a + 1) % lado]
        h, k = values[(b + 1) % lado, a % lado], values[(b + 1) % lado, (a + 1) % lado]
        return (p + (q - p) * s) * (1 - t) + (h + (k - h) * s) * t

    u = x + 0.048 * ruido(x, y, 4) + 0.011 * ruido(x, y, 9) + 0.005 * ruido(x, y, 24)
    v = y + 0.042 * ruido(x, y, 4) + 0.016 * ruido(x, y, 7) + 0.004 * ruido(x, y, 19)
    nube = ruido(u, v, 6) + 0.6 * ruido(u, v, 12) + 0.35 * ruido(u, v, 23) + 0.25 * ruido(u, v, 49)
    arido = (
        ruido(u, v, 36) * 0.65
        + ruido(x, y, 76) * 0.61
        + ruido(y, x, 146) * 0.43
        + ruido(u, v, 230) * 0.31
    )
    canal = ruido(u, v, 8) + 0.22 * ruido(u, v, 19) + 0.066 * ruido(x, y, 78) + 0.025 * arido
    borde = np.exp(-np.abs(canal) * 10.0) * (0.65 + 0.15 * arido)
    polvo = (
        0.44 * ruido(x, y, 180)
        + 0.72 * ruido(x, y, 346)
        + 0.31 * azar.standard_normal((n, n), dtype="f")
    )
    datos = np.stack(
        (0.5 + 0.19 * nube, 0.5 + 0.24 * arido, 0.27 + 0.72 * borde, 0.6 + 0.18 * polvo), axis=-1
    )
    grabar(np.clip(datos, 0.11, 1).astype("f"), destino, 100)
