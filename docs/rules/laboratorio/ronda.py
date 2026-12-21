"""Prueba de legalidad y resultados del recorrido de Mara, para dos personas.

El mapa, las apuestas y las caras están prefijados. Solo se eligen la ayuda,
la apuesta de Mara y el segundo préstamo. No estima porcentajes de victoria.
"""

from dataclasses import dataclass

from comparar import agrupar, falta
from muelle import BASE, SALIDA, Actor, dist, escudo, pasos, rival, xy

# Página del final, Mara ayuda a Bran, pago de Mara, Bran ayuda a Mara.
PLANES = {
    7: (False, (7, 2), False),
    8: (False, (7, 2, 5), False),
    9: (True, (7,), True),
    10: (True, (7,), False),
    11: (True, (7, 5), True),
    12: (True, (7, 5), False),
}


@dataclass(frozen=True)
class Resultado:
    bran: int
    mara: int
    ogro: int
    lanza: int
    arco: int


def ronda(presta_m, apuesta, presta_b, d12=3):
    """Una secuencia prefijada de pasos y tiradas sobre el mapa del cuaderno."""
    assert 1 <= d12 <= 12
    bran = Actor("Bran", xy(SALIDA[0]), 2, 1, 1, 6, mano=[2, 4, 6])
    mara = Actor("Mara", xy(SALIDA[1]), 2, 2, 4, 6, mano=[2, 5, 7])
    ogro, arco, lanza = rivales = [rival(x) for x in BASE[:3]]
    heroes = (bran, mara)
    avisos = [0, 0]
    for e in rivales:
        j = min(range(2), key=lambda k: (avisos[k], dist(e.pos, heroes[k].pos), heroes[k].vida, k))
        avisos[j] += 1
        e.blanco = heroes[j]
    assert [r.blanco.nombre for r in rivales] == ["Bran", "Mara", "Bran"]

    def mover(h, fin):
        obstaculos = frozenset(a.pos for a in (*heroes, *rivales) if a is not h and a.vida > 0)
        assert xy(fin) in pasos(h.pos, obstaculos, h.mov)
        h.pos = xy(fin)

    def pegar(h, pagos, dado, e, otro, ayuda):
        assert pagos and h.alcanza(h.pos, e.pos)
        for pago in pagos:
            h.mano.remove(pago)
        todo = (*pagos, dado)
        golpes = agrupar(e.cifra, todo)
        if ayuda:
            assert otro.alcanza(otro.pos, e.pos)
            corto = falta(e.cifra, todo)
            assert corto is not None and 2 >= corto
            otro.mano.remove(2)
            golpes += 1
        e.vida = max(0, e.vida - golpes)

    mover(bran, "D3")
    pegar(bran, (6,), 4, ogro, mara, presta_m)
    mover(mara, "C4")
    pegar(mara, apuesta, d12, lanza, bran, presta_b)
    for e in rivales:
        if e.vida <= 0:
            continue
        h = e.blanco
        assert h.vida > 0 and e.alcanza(e.pos, h.pos)
        pago = escudo(h.mano, e.cifra)
        if pago:
            for d in pago:
                h.mano.remove(d)
        else:
            h.vida -= e.dano
    return Resultado(bran.vida, mara.vida, ogro.vida, lanza.vida, arco.vida)


def verificar():
    esperado = {
        7: (4, 6, 5, 1, 3),
        8: (6, 4, 5, 0, 3),
        9: (1, 6, 4, 1, 3),
        10: (4, 6, 4, 2, 3),
        11: (3, 4, 4, 0, 3),
        12: (4, 4, 4, 1, 3),
    }
    for pagina, plan in PLANES.items():
        assert ronda(*plan) == Resultado(*esperado[pagina])
    # ¿Cuándo cambia el resultado invertir el dos en vez de prestarlo?
    distintos = []
    for d12 in range(1, 13):
        con_dos = ronda(False, (7, 2, 5), False, d12)
        sin_dos = ronda(True, (7, 5), False, d12)
        if con_dos.lanza < sin_dos.lanza:
            distintos.append(d12)
    assert distintos == [3, 4]
    return {p: ronda(*acciones) for p, acciones in PLANES.items()}


if __name__ == "__main__":
    for p, final in verificar().items():
        print(f"Página {p}", final)
