"""Nogal al aceite para el larguero. Vetas, poros abiertos y radios medulares."""

import numpy as np
from piedra import pulso, ruido, sat


def tablilla(ancho=2048, alto=512):
    y, x = np.indices((alto, ancho), dtype="f") + 0.5
    y /= alto
    x /= ancho
    al = np.random.default_rng(14531)

    def n(i, a, b):
        return ruido(a, b, 18985 + i)

    def veta(i, u, v):
        return (
            n(i, u, v)
            + 0.58 * n(i + 1, 1.93 * u, 1.93 * v)
            + 0.31 * n(i + 2, u * 4.77, v * 4.77)
        )

    grano = al.normal(0, 1, size=(alto, ancho)).astype("f")
    pieza = veta(1, x * 6, y * 4)
    eje = 0.46 + 0.14 * np.sin(10.3 * x) + 0.028 * n(129, x * 19, y)
    # Las catedrales se estrechan hacia el extremo de la tabla. El hilo
    # más fino acompaña la misma curvatura incluso en el labio exterior.
    figura = np.sqrt(((x - 0.247) * 1.12) ** 2 + ((y - eje) * 0.7) ** 2 + 0.013)
    onda = (
        0.228 * figura
        + 0.067 * veta(8, x * 4, y * 1.6)
        + 0.012 * veta(11, x * 14, y * 3)
    )
    v = (
        y
        + 0.16 * x
        + onda
        + 0.00285 * veta(14, x * 36, y * 8)
        + 0.00135 * veta(17, x * 81, y * 23)
    )
    chorro = veta(20, x * 7, v * 24)
    doble = veta(23, x * 6, v * 55)
    ceniza = n(26, x * 6, v * 98)
    tinta = 1 - pulso(
        0.025, 0.16, abs((v * 19.5 + 0.185 * chorro + 0.2 * pieza) % 1 - 0.5)
    )
    corte = veta(27, x * 29, v * 182)
    luz = veta(30, x * 4, v * 5)
    chapa = veta(33, x * 83, y * 138)
    hilo = n(36, x * 45, v * 375)
    radio = n(37, x * 197, v * 49)
    veta_clara = pulso(0.49, 0.85, hilo + 0.3 * chapa) * pulso(-0.65, 0.45, corte)
    poro = pulso(0.47, 0.96, n(38, x * 231, v * 351) + hilo * 0.57 + 0.12 * grano)
    poro *= pulso(-0.52, 0.46, -doble + 0.55 * corte)
    corte_fino = pulso(0.36, 0.79, -n(101, x * 48, v * 366) - 0.59 * corte)
    reflejo = 0.44 + 0.56 * pulso(-0.92, 1.0, luz + pieza * 0.22)
    tono = (
        0.97
        + 0.1 * luz
        + 0.073 * doble
        + 0.062 * chorro
        + 0.03 * radio
        + 0.034 * ceniza
        + 0.062 * corte
        + 0.051 * hilo
        + 0.028 * chapa
        + 0.034 * grano
        - 0.13 * tinta
        - 0.24 * poro
        - 0.104 * corte_fino
        + 0.158 * veta_clara
    )
    rgb = tono[..., None] * np.array([112.0, 65.0, 36.0], dtype="f")
    rgb += np.maximum(0, tono - 0.86)[..., None] * np.array(
        [4.0, 13.0, 17.0], dtype="f"
    )
    rgb += (0.9 * pieza + 0.6 * luz)[..., None] * np.array([1.0, 2.0, 3.0], dtype="f")
    rgb += (reflejo * tinta)[..., None] * np.array([6.0, 3.0, 1.0], dtype="f")
    altura = (
        0.68
        + 0.032 * chorro
        + 0.035 * corte
        + 0.022 * hilo
        + 0.014 * grano
        + 0.004 * luz
    )
    altura += 0.026 * veta_clara - 0.17 * poro - 0.051 * corte_fino - 0.025 * tinta
    alpha = np.round(np.clip(altura, 0.32, 0.96) * 51) / 51
    return np.concatenate([sat(rgb / 255), alpha[..., None]], axis=-1).astype("f")
