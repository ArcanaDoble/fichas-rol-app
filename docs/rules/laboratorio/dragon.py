"""Cuatro rutas de arco contra el dragón. Prueba exacta de existencia, no de conducta.

Python 3.10+ sin dependencias. Se certifica cada acción sobre el mapa impreso
antes de calcular el daño. Los héroes tienen igual Vida al empezar, actúan
por orden de puesto, todos con arco, sin habilidades, equipo adicional ni
ayudas. El d12 siempre se tira después de elegir los dados. Véase evidencia.md.
"""

from collections import Counter
from fractions import Fraction
from functools import lru_cache
from itertools import combinations

from comparar import agrupar, bruto
from maestro import tirar
from planos import MUELLE as mapa
from planos import SALIDA, distancia

# Cada palabra es una activación. Inicio del disparo y fin de la retirada.
# Si son iguales, no hay retirada. No se teletransporta ninguna figura.
RUTAS = {
    1: ("B5B5", "F6H4", "F6F6", "H5H5"),
    2: ("B5B5 B4C5", "F6H6 A6A6", "D4B5 B4B4", "F6H6 A3A3"),
    3: ("B5B5 B4C5 E1E1", "F6H6 A6A6 F2F2", "D4B5 B4B4 F2F2", "F6H6 A3A3 G3G3"),
    4: ("B3B1 B4C6 C3A1 B5B6", "F2H4 C5C5 A2A2 A5A5", "H6H6 C4C4 B4B4 B5C6", "D4B3 D3D3 C3C3 E6F5"),
}
RAPIDO = ("B3A2 B5B5", "E4G6 E4E4", "G6E5 C4A5", "G6H6 B6B6")


def avanzar(dragon, figuras, i, velocidad):
    posibles = {
        p: ruta
        for p, ruta in mapa.caminos(dragon, set(figuras)).items()
        if len(ruta) - 1 <= velocidad
    }
    presa = figuras[i]
    llega = [p for p in posibles if p in mapa.juntas[presa]]
    if llega:
        return min(llega, key=lambda p: (len(posibles[p]), p)), True
    z = min(posibles, key=lambda p: (distancia(p, presa), p))
    # Por si se usara antes el coste de llegar para desempatar.
    assert z == min(posibles, key=lambda p: (distancia(p, presa), len(posibles[p]), p))
    return z, False


def recorrer(ruta, velocidad=2, detalle=False):
    """La ruta funciona incluso si el máster escoge la peor fila empatada."""
    n = len(ruta[0].split())
    h = list(SALIDA[:n])
    dragon = "F3"
    pagos = []
    assert len(ruta) == 4
    for ronda, turnos in enumerate(ruta, 1):
        assert len(turnos.split()) == n
        i = min(range(n), key=lambda j: (distancia(dragon, h[j]), j))
        filas = Counter(p[1] for p in h)
        arden = {f for f, k in filas.items() if k == max(filas.values())}
        columna = h[i][0] if ronda % 2 == 0 else None
        linea = []
        for j, texto in enumerate(turnos.split()):
            a, b = texto[:2], texto[2:]
            bloqueos = ({dragon} | set(h)) - {h[j]}
            anda = mapa.caminos(h[j], bloqueos)[a]
            vuelve = mapa.caminos(a, bloqueos)[b]
            assert len(anda) - 1 <= 4 and len(vuelve) - 1 <= 2
            assert 2 <= distancia(a, dragon) <= 4 and mapa.ve(a, dragon)
            paga = 3 - int(len(anda) - 1 > 2) - int(a != b)
            pagos.append(paga)
            linea.append(f"{'-'.join(anda)} ({paga}) {'-'.join(vuelve)}")
            h[j] = b
            assert len({dragon, *h}) == n + 1
        assert all(p[1] not in arden and p[0] != columna for p in h)
        fin, muerde = avanzar(dragon, h, i, velocidad)
        assert not muerde
        if detalle:
            print(
                ronda,
                "presa",
                i + 1,
                "fila",
                sorted(arden),
                "columna",
                columna or "—",
                " / ".join(linea),
                dragon,
                "→",
                fin,
            )
        dragon = fin
    return tuple(pagos)


@lru_cache(None)
def golpe(k):
    """Gasta las k caras mayores. No hay bonificación por pareja exacta."""
    assert k in (1, 2, 3)
    hist = Counter()
    for a, b, c, w in tirar(6, 8, 10, 12):
        grupo = tuple(sorted((a, b, c))[-k:]) + (w,)
        d = agrupar(6, grupo)
        assert d == bruto(6, grupo)
        hist[d] += 1
    assert sum(hist.values()) == 5760
    return hist


def secuencia(n, pagos):
    vida = 5 * n - 1
    acumulado = {0: 1}
    tasas = []
    for i, k in enumerate(pagos, 1):
        siguiente = Counter()
        for d, veces in acumulado.items():
            for e, m in golpe(k).items():
                siguiente[min(vida, d + e)] += veces * m
        acumulado = siguiente
        if i % n == 0:
            assert sum(acumulado.values()) == 5760**i
            tasas.append(Fraction(acumulado[vida], 5760**i))
    return tasas


def ancla():
    """Primera ronda en pareja. Puesto 1 engancha. Sin escudo ni consumibles.

    Prueba de existencia. El puesto 2 puede ser un Guerrero que se coloca
    junto al portador sin quedar en la línea de fuego. No inventa caras.
    """
    for arde, final in (("3", ["D4", "C4"]), ("4", ["D3", "C3"])):
        casillas = list(SALIDA[:2])
        for i, p in enumerate(final):
            assert p[1] != arde
            bloqueo = ({"F3"} | set(casillas)) - {casillas[i]}
            assert len(mapa.caminos(casillas[i], bloqueo)[p]) - 1 <= 2
            assert mapa.ve(p, "F3") and 2 <= distancia(p, "F3") <= 4
            casillas[i] = p
        assert casillas[1] in mapa.juntas[casillas[0]]
        _, muerde = avanzar("F3", casillas, 0, 2)
        assert muerde
        # Aun gastando toda la mano con arco, sin otros efectos,
        # no hay 9 heridas antes de la primera mordida.
        assert max(golpe(2)) + max(golpe(3)) < 9

    def precio(mano):
        for k in (1, 2):
            if any(sum(par) >= 6 for par in combinations(mano, k)):
                return k
        return 0

    sin_juego = Counter(precio(v) for v in tirar(8, 10))
    con_juego = Counter(precio(v) for v in tirar(6, 8, 10))
    assert sin_juego == {0: 10, 1: 55, 2: 15}
    assert con_juego == {0: 23, 1: 355, 2: 102}
    print("Parada sin d6", dict(sin_juego), "con d6", dict(con_juego))
    fallo = sum(1 for v in tirar(8, 10) for g in tirar(6, 8, 10) if not precio(v) and not precio(g))
    assert fallo == 10 * 23
    print("Ninguno podría parar", fallo, "de", 80 * 480)


def escena():
    """Una decisión del cuaderno. Solo las tiradas de arma están ocultas."""
    manos = ((2, 4), (1, 2, 5))
    # Posición final, dados destinados a parar, activación del premio, daño.
    for final, reserva, espera, hp in (
        (("D4", "C4"), ((2, 4), ()), True, 7),
        (("D4", "C4"), ((), (1, 5)), True, 6),
        (("D4", "C4"), ((), (2, 5)), True, 7),
        (("B5", "B4"), ((), ()), False, 5),
    ):
        pos = list(SALIDA[:2])
        dano = 0
        for i, p in enumerate(final):
            assert p[1] != "3"
            assert len(mapa.caminos(pos[i], {"F3", pos[1 - i]})[p]) <= 3
            assert mapa.ve(p, "F3") and 2 <= distancia(p, "F3") <= 4
            pos[i] = p
            atacan = list(manos[i])
            for v in reserva[i]:
                atacan.remove(v)
            if atacan:
                dano += agrupar(6, tuple(atacan) + ((8, 4)[i],))
        fin, muerde = avanzar("F3", pos, 0, 2)
        assert espera == muerde and hp == 9 - dano
        assert fin == ("E3" if espera else "D3")
        if muerde:
            assert sum(reserva[0]) >= 6 or (sum(reserva[1]) >= 6 and pos[1] in mapa.juntas[pos[0]])
        print(
            "Ancla",
            final,
            reserva,
            "cobra dos al vencer" if espera else "cobra uno al vencer",
            "Vida",
            hp,
        )
    # Valor marginal de invertir el dos de Ivo en lugar del uno.
    mejora = [v for v in range(1, 13) if agrupar(6, (2, v)) > agrupar(6, (1, v))]
    assert mejora == [4]


def informe():
    for velocidad, n, ruta in [(2, i, r) for i, r in RUTAS.items()] + [(3, 2, RAPIDO)]:
        print(n, "héroe, velocidad" if n == 1 else "héroes, velocidad", velocidad)
        pagos = recorrer(ruta, velocidad, True)
        tasas = secuencia(n, pagos)
        print("Acumulada por ronda", *(f"{float(t) * 100:.6f} %" for t in tasas))
    ancla()
    escena()


if __name__ == "__main__":
    informe()
