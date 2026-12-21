"""Cálculos exactos de las secciones 4, 5, 6, 7 y 11. Python 3.10+ sin dependencias.

Las caras son equiprobables. Las respuestas defensivas y la distancia se
condicionan por separado. Sin Furia, maniobras, equipo especial ni efectos de
estado. Las comparaciones miden decisiones acotadas, no partidas ni diversión.
"""

from collections import Counter
from fractions import Fraction as F
from itertools import combinations, product

FICHAS = {
    "Bárbaro": (2, (8, 6, 4)),
    "Pícaro": (4, (6, 6, 6)),
    "Mago": (3, (6, 6, 4)),
    "Guerrero": (3, (8, 6, 6)),
}


def tirar(*dados):
    return product(*(range(1, cara + 1) for cara in dados))


def porcentaje(p):
    return f"{100 * float(p):.2f} %".replace(".", ",")


def p_filas(filas):
    return [porcentaje(p) for p in filas]


def reparto(serie):
    c = Counter(serie)
    return {i: F(n, c.total()) for i, n in sorted(c.items())}


def prob(serie):
    return reparto(serie).get(True, F(0))


def media(valores):
    c = reparto(valores)
    return sum(k * v for k, v in c.items())


def parar(v, presion, cd):
    """Mínimo de dados gastados para perder cero Vida. 4 significa imposible."""
    falta = presion - cd + 1
    for n in range(4):
        if any(sum(r) >= falta for r in combinations(v, n)):
            return n
    return 4


def iniciativa():
    print("Actúa antes o empata ante Iniciativa 6, 7, 8, 9. Porcentaje.")
    for ficha, (base, caras) in FICHAS.items():
        resultados = [base + max(v) for v in tirar(*caras)]
        print(
            ficha, len(resultados), p_filas(prob(r >= i for r in resultados) for i in range(6, 10))
        )
    v = list(tirar(8, 6, 4))
    pierde = [d for d in v if 2 + max(d) < 8]
    print("Bran pierde ante un goblin en", len(pierde), "de", len(v), "tiradas")
    for p in (8, 10, 11, 12, 14):
        for nombre, filas in (("todas", v), ("pierde", pierde)):
            gastos = Counter(parar(d, p, 7) for d in filas)
            print(
                "Presión", p, nombre, "mínimo 1, 2, 3 o imposible", [gastos[i] for i in range(1, 5)]
            )
    # El arquero usa Arco d8 + Base 3 (§7.3 y §11.4.1).
    # Comparamos reutilizar la tirada inicial con tirar otra vez al abrir la ronda.
    for nombre, filas in (("independiente", v), ("misma, pierde", pierde)):
        gastos = Counter(parar(d, 3 + arco, 7) for d in filas for arco in range(1, 9))
        print(
            "Arco CD 7",
            nombre,
            "sin gasto / 1 / 2 / 3 / imposible",
            [gastos[i] for i in range(5)],
            gastos.total(),
            "2 o más si hace falta defender",
            porcentaje(F(gastos[2] + gastos[3] + gastos[4], gastos.total() - gastos[0])),
        )
    # Distancia en carretera despejada y sin obstáculos. Usa 0, 1, 2 o 3 Sprint.
    for dist in (4, 6, 8, 10, 12):
        print(
            "Recorrer",
            dist,
            "con 1, 2 o 3 Sprint",
            p_filas(
                prob(sum(sorted(d, reverse=True)[:k]) + 2 >= dist for d in v) for k in (1, 2, 3)
            ),
        )


def dano(p, cd, vida=100):
    return min(vida, max(0, p) // cd)


def repartir():
    # Una maza, dos dados y un objetivo ya al alcance. Se aísla el daño de la Conmoción.
    print("Maza sin Conmoción. Gastar x e y por separado frente a juntos. Daño con tope de Vida.")
    for cd, vida in ((4, 5), (5, 5), (6, 10), (7, 8), (8, 8)):
        for a, b in ((6, 4), (2, 2), (4, 2), (1, 1)):
            sep = [min(vida, dano(a + x, cd) + dano(b + y, cd)) for x, y in tirar(8, 8)]
            jun = [dano(a + b + x, cd, vida) for x in range(1, 9)]
            print(
                cd,
                a,
                b,
                "por separado",
                media(sep),
                "juntos",
                media(jun),
                "al menos 1",
                p_filas([prob(x >= 1 for x in sep), prob(x >= 1 for x in jun)]),
            )

        # Elección concreta de una ronda de Bran. Misma mano y mismo coste con decisión fija.
        def uno(a, b, cd=cd):
            return sum(dano(a + x, cd) + dano(b + x, cd) - dano(a + b + x, cd) for x in range(1, 9))

        # prom. lineal sin tope por Vida (cada término marginal usa un d8)
        c = Counter((r > 0) - (r < 0) for a, b in tirar(8, 6) for r in [uno(a, b)])
        print("Manos d8 y d6. Por separado / empate / juntos, sin tope", [c[i] for i in (1, 0, -1)])
    print("Coste de que un goblin de arco se defienda frente a un golpe ya tirado")
    for pr in (4, 6, 7, 8, 9, 10, 12, 14):
        print(
            pr,
            "previene",
            media(dano(pr, 4) - dano(pr - x, 4) for x in range(1, 9)),
            "ataque sin oposición",
            media(dano(3 + x, 7) for x in range(1, 9)),
        )


if __name__ == "__main__":
    iniciativa()
    repartir()
