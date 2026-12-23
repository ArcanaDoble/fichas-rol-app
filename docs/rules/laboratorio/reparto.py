"""Un juego de dados. Variar qué se ve antes de comprometerse y qué se tira después.

Este módulo compara turnos de prueba sin puntos de clase, alhajas, otros ataques
ni adversarios que cambien de sitio. Los cuatro dados siempre se tiran una vez
en el recuento. El valor oculto no se consulta al escoger qué cara gastar.
"""

from collections import Counter
from fractions import Fraction as F
from functools import lru_cache
from itertools import pairwise

from comercio import resolver
from comparar import agrupar, falta
from maestro import porcentaje, tirar

DADOS = (6, 8, 10, 12)
N = 6 * 8 * 10 * 12


def resolver_mano(u, mano, oculta):
    a, b, c = sorted(mano, reverse=True)
    pago = (a, oculta)
    fin = agrupar(u, pago)
    total = agrupar(u, (*mano, oculta))
    return {
        # Solo puede pagar una acción al adversario.
        "dos": int(fin >= 2),
        "dos_con_apoyo": int(fin >= 2 or (fin == 1 and (falta(u, pago) or 999) <= 2)),
        # Para cubrirse con un único dado se conserva la cara mayor.
        "operar_parar": int(a >= u and agrupar(u, (b, oculta)) >= 1),
        "dos_y_parar": int(a >= u and agrupar(u, (b, c, oculta)) >= 2),
        "dos_paradas": int(a >= u and b >= u and agrupar(u, (c, oculta)) >= 1),
        "defensa": int(a >= u),
        "uno": fin,
        "dos_pagos": agrupar(u, (a, b, oculta)),
        "todos": total,
        # Supone que el texto de Crisol pasa de d12 al dado que se apartó.
        "crisol": resolver(u, tuple(mano), oculta, False, True)[1],
    }


@lru_cache(None)
def resumen(u, arma):
    manos = Counter()
    for valores in tirar(*DADOS):
        v = list(valores)
        oculta = v.pop(DADOS.index(arma))
        r = resolver_mano(u, v, oculta)
        # Al menos tres grupos sobre cuatro dados exigen dos caras completas.
        # Una de las dos se puede guardar para la parada.
        assert r["dos_y_parar"] == int(r["todos"] >= 3)
        manos.update(r)
    return {k: F(v, N) for k, v in manos.items()}


def independiente(u):
    """Otra comprobación de las dos situaciones de la hoja de ensayo.

    Para la primera se necesita una cara suficiente en la mano y otra en
    el arma. En la segunda se enumeran los pagos tras ver la mano, pero antes
    de ver el último dado. Basta guardar un dado para detener, gastar otro
    en el torno y lograr al menos una herida con el que queda y el arma.
    """
    for w in DADOS:
        dados = [k for k in DADOS if k != w]
        sin = F(1)
        for k in dados:
            sin *= F(u - 1, k)
        acertar = (1 - sin) * F(w + 1 - u, w)
        n = 0
        for v in tirar(*dados):
            opciones = [
                sum(v[j] + r >= u for r in range(1, w + 1))
                for i, d in enumerate(v)
                if d >= u
                for j in range(3)
                if j != i
            ]
            n += max(opciones, default=0)
        assert acertar == resumen(u, w)["dos"]
        assert F(n, N) == resumen(u, w)["operar_parar"]


def puntos(s, arma):
    r = resumen(6, arma)
    return s * r["dos"] + (1 - s) * r["operar_parar"]


def rangos():
    """Porción hipotética de turnos dedicados al remate, dos retos y un único reparto fijo."""
    for x, y in pairwise(DADOS):
        z = puntos(F(0), x) - puntos(F(0), y)
        corte = z / (z + puntos(F(1), y) - puntos(F(1), x))
        valor = puntos(corte, x)
        assert valor == puntos(corte, y) == max(puntos(corte, w) for w in DADOS)
        print(f"De d{x} a d{y}", corte, porcentaje(corte))
    print("Peso del remate y éxito con reparto fijo, d6 / d8 / d10 / d12")
    for s in (F(1, 10), F(1, 4), F(2, 5), F(1, 2)):
        print(porcentaje(s), *[porcentaje(puntos(s, w)) for w in DADOS])


def comprobar():
    for u in (4, 5, 6):
        independiente(u)
        assert len({resumen(u, w)["todos"] for w in DADOS}) == 1
        print("Cifra", u)
        print(
            "Arma / remate / con ayuda / torno / dos y parar / dos paradas / parada con una / par Crisol / medias 1-3 pagos"
        )
        for w in DADOS:
            r = resumen(u, w)
            print(
                w,
                *(
                    porcentaje(r[k])
                    for k in (
                        "dos",
                        "dos_con_apoyo",
                        "operar_parar",
                        "dos_y_parar",
                        "dos_paradas",
                        "defensa",
                        "crisol",
                    )
                ),
                *(round(float(r[k]), 4) for k in ("uno", "dos_pagos", "todos")),
            )
    assert resolver_mano(6, (2, 3, 6), 9)["dos"] == 1
    assert resolver_mano(6, (3, 6, 9), 2)["dos"] == 0
    assert resolver_mano(6, (2, 3, 4), 9)["operar_parar"] == 0
    assert resolver_mano(6, (3, 4, 9), 2)["operar_parar"] == 1
    rangos()


if __name__ == "__main__":
    comprobar()
