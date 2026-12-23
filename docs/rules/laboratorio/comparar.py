"""Pruebas reproducibles de decisiones locales. Python 3.10+ sin dependencias.

Las enumeraciones usan enteros y fracciones. Un resultado es una oportunidad
legal bajo las premisas impresas, no la probabilidad observada en partidas.
Ejecutar «python comparar.py» junto a «maestro.py».
"""

from collections import Counter
from fractions import Fraction as F
from functools import lru_cache

from maestro import dano, media, p_filas, parar, prob, tirar
from maestro import porcentaje as pct


@lru_cache(None)
def agrupar(umbral, dados):
    """Máximo de grupos disjuntos de tamaño 1 ó 2 que alcanzan el umbral.

    Primero salen los que bastan solos. Entre los restantes, si ni siquiera
    el mayor completa al menor, el menor sobra. Si lo completa, emparejarlos
    preserva el óptimo por intercambio de las respectivas parejas.
    """
    s = sorted(dados)
    n = 0
    while s and s[-1] >= umbral:
        s.pop()
        n += 1
    i, j = 0, len(s) - 1
    while i < j:
        if s[i] + s[j] >= umbral:
            n += 1
            j -= 1
        i += 1
    return n


@lru_cache(None)
def bruto(u, dados):
    """Verificador independiente por búsqueda exhaustiva."""
    if not dados:
        return 0
    a, cola = dados[0], dados[1:]
    m = int(a >= u) + bruto(u, cola)
    for i, b in enumerate(cola):
        if a + b >= u:
            m = max(m, 1 + bruto(u, cola[:i] + cola[i + 1 :]))
    return m


@lru_cache(None)
def falta(u, dados):
    """Menor cara ajena que gana una herida emparejándose con un dado corto.

    Nunca cuenta por sí sola. Se pueden recolocar los grupos al recibir ayuda.
    Si todos los dados ya rinden solos y en parejas, no cabe ayuda útil.
    """
    m = agrupar(u, dados)
    return min(
        (
            u - x
            for i, x in enumerate(dados)
            if x < u and agrupar(u, dados[:i] + dados[i + 1 :]) == m
        ),
        default=None,
    )


def comprobar():
    from itertools import combinations_with_replacement

    n = 0
    for u in (4, 5, 6, 7):
        for k in range(1, 6):
            for d in combinations_with_replacement(range(1, u + 1), k):
                n += 1
                assert agrupar(u, d) == bruto(u, d)
                f = falta(u, d)
                for a in range(1, u + 1):
                    existe = any(
                        x < u <= x + a and bruto(u, d[:i] + d[i + 1 :]) + 1 > bruto(u, d)
                        for i, x in enumerate(d)
                    )
                    assert existe == (f is not None and f <= a)
    assert falta(6, (6, 4)) == 2 and falta(6, (6, 6)) is None
    assert agrupar(6, (5, 5, 1, 1)) == 2 and agrupar(6, (3, 1, 2)) == 0
    assert not any(agrupar(6, (x,)) > 1 for x in range(1, 21))
    print("Configuraciones verificadas por dos métodos", n)


def pasada(caras, u, vida=99, orden="todos", furia=False):
    """Arma d12, una sola tirada y, como mucho, un último dado prestado.
    Para 'máximo' se manda solo el mayor, para 'dos' los dos mayores.
    """
    resumen = Counter()
    for v in tirar(*caras, 12, *((4,) if furia else ())):
        mano, extra = sorted(v[: len(caras)], reverse=True), v[len(caras) :]
        if orden == "máximo":
            mano = mano[:1]
        if orden == "dos":
            mano = mano[:2]
        grupo = tuple(mano) + extra
        heridas = agrupar(u, grupo)
        minimo = falta(u, grupo)
        prestable = heridas < vida and minimo is not None
        resumen["n"] += 1
        resumen["bruto"] += heridas
        resumen["efectivo"] += min(vida, heridas)
        resumen["nulo"] += heridas == 0
        resumen["letal"] += heridas >= vida
        resumen["letalCon2"] += int(
            heridas >= vida or (prestable and heridas == vida - 1 and minimo <= 2)
        )
        if prestable:
            resumen["util"] += 1
            resumen["con2"] += minimo <= 2
            resumen["con1"] += minimo == 1
            resumen["d6"] += 7 - min(minimo, 7)
            resumen["d6letal"] += (7 - min(minimo, 7)) * (heridas == vida - 1)
            resumen["d6salva"] += (7 - min(minimo, 7)) * (heridas == 0)
            resumen["d6bajo"] += max(0, 3 - minimo)
    n = resumen.pop("n")
    return {
        k: F(resumen[k], n * (6 if k.startswith("d6") else 1))
        for k in [
            "bruto",
            "efectivo",
            "nulo",
            "letal",
            "letalCon2",
            "util",
            "con1",
            "con2",
            "d6",
            "d6letal",
            "d6salva",
            "d6bajo",
        ]
    }


def comparar():
    print("Cada fila supone alcance legal y objetivo todavía vivo. Sin equipo ni clase.")
    print("Guardia / jugada / media / cero / letal (2 Vida) / letal o remate con 2 /")
    print(
        "puede ayudar alguien con 1, con 2, con un d6 libre, remate EXTRA con d6, rescate de fallo con d6"
    )
    for u in (4, 5, 6, 7):
        for orden in ("máximo", "dos", "todos"):
            r = pasada((6, 8, 10), u, vida=2, orden=orden)
            print(
                u,
                orden,
                round(float(r["bruto"]), 3),
                *p_filas(
                    r[k]
                    for k in (
                        "nulo",
                        "letal",
                        "letalCon2",
                        "con1",
                        "con2",
                        "d6",
                        "d6letal",
                        "d6salva",
                    )
                ),
            )
    print("Comprometer un segundo dado o retenerlo. Dado de arma d12 aún sin ver.")
    for u in (5, 6):
        for a, b in ((6, 2), (4, 2), (1, 1), (3, 3), (5, 5)):
            for x in ((a,), (a, b)):
                hs = [agrupar(u, x + (w,)) for w in range(1, 13)]
                print(u, x, media(hs), p_filas(prob(v >= k for v in hs) for k in (1, 2, 3)))
    print(
        "Manos con al menos un 1 o 2 / con un dado que defiende solo / que defienden con una pareja"
    )
    for hand in ((8, 6, 4), (10, 8, 6)):
        for u in (4, 5, 6):
            print(
                hand,
                u,
                p_filas(
                    [
                        prob(min(m) <= 2 for m in tirar(*hand)),
                        prob(max(m) >= u for m in tirar(*hand)),
                        prob(agrupar(u, m) > 0 for m in tirar(*hand)),
                    ]
                ),
            )
    print("Daño bruto, daño útil, probabilidad de remate. Con o sin d4 de Furia")
    for u in (4, 5, 6):
        for vida in (1, 2, 6):
            for furia in (False, True):
                r = pasada((6, 8, 10), u, vida=vida, orden="dos", furia=furia)
                print(
                    u,
                    vida,
                    furia,
                    round(float(r["bruto"]), 3),
                    round(float(r["efectivo"]), 3),
                    pct(r["letal"]),
                )


def defensa_ogro():
    print("Ogro, garrote en un solo blanco, sin Barrido. Vida en riesgo antes de estados.")
    for cd in (5, 6, 7, 8):
        for nombre, filtro in [("todas", lambda m: True), ("lento", lambda m: max(m) + 2 < 6)]:
            c = Counter()
            for a, b, d, x, y in tirar(8, 6, 4, 8, 8):
                if not filtro((a, b, d)):
                    continue
                p = 4 + x + y
                c[parar((a, b, d), p, cd)] += 1
            print(
                cd,
                nombre,
                [c[i] for i in range(5)],
                "N",
                c.total(),
                "necesita dos o más o es imposible",
                pct(F(c[2] + c[3] + c[4], c.total())),
            )
    print(
        "Contra CD7, daño bruto esperado sin parar",
        media(dano(4 + x + y, 7) for x, y in tirar(8, 8)),
    )


def herir(umbral, dados, regla):
    if regla == "suma":
        return sum(dados) // umbral
    if regla == "caras":
        return sum(x >= umbral for x in dados)
    if regla == "parejas":
        return agrupar(umbral, dados)
    if regla == "lineal":
        return sum(dados)
    raise ValueError(regla)


def contraste():
    print("Misma mano y d12. Una tirada. En lineal el ejemplo de 2 de Vida pasa a 12.")
    for r in ("suma", "lineal", "caras", "parejas"):
        for u in (6,):
            for n in (1, 2, 3):
                hp = 2 * u if r == "lineal" else 2
                d = [
                    herir(u, tuple(sorted(v[:-1], reverse=True)[:n]) + (v[-1],), r)
                    for v in tirar(6, 8, 10, 12)
                ]
                print(
                    r,
                    n,
                    "impactos o puntos",
                    round(float(media(d)), 3),
                    "nulo",
                    pct(prob(x == 0 for x in d)),
                    "2 Vida",
                    pct(prob(x >= hp for x in d)),
                )
    print("En qué manos el reparto de la maza cambia la probabilidad de remate. Vida 1 a 5")
    for cd in range(4, 9):
        r = Counter()
        for a, b in tirar(8, 6):
            sep = [dano(a + x, cd) + dano(b + y, cd) for x, y in tirar(8, 8)]
            jun = [dano(a + b + x, cd) for x in range(1, 9)]
            for vida in range(1, 6):
                d = prob(x >= vida for x in sep) - prob(x >= vida for x in jun)
                r[(d > 0) - (d < 0)] += 1
        print(cd, [r[i] for i in (1, 0, -1)], "casos", r.total())


if __name__ == "__main__":
    comprobar()
    defensa_ogro()
    comparar()
    contraste()
