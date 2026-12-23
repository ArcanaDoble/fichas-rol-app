"""Prueba geométrica, sin decisiones humanas ni combates. Véase evidencia.md.

Mide caminos sobre terreno inmóvil y visibilidad entre centros por aritmética
racional. No predice qué ruta escogerán los jugadores. Usa coordenadas legibles
para revisar también a mano los mapas impresos con el cuaderno.
"""

from collections import deque
from fractions import Fraction
from itertools import product

from muelle import BASE, SALIDA, pasos, visible, xy

CUADRICULA = frozenset(a + f for a in "ABCDEFGH" for f in "123456")
PILARES = frozenset(("D2", "D5"))
ENEMIGOS = frozenset(x[1] for x in BASE)


def distancia(p, q):
    return max(abs(ord(u) - ord(v)) for u, v in zip(p, q))


class Plano:
    def __init__(self, nombre, piedra=(), agua=()):
        self.nombre = nombre
        self.opacos = PILARES | set(piedra)
        self.suelo = CUADRICULA - self.opacos - set(agua)
        self.juntas = {
            u: sorted(v for v in self.suelo if distancia(u, v) == 1 and self.ve(u, v))
            for u in self.suelo
        }

    def ve(self, p, q):
        # Coordenadas enteras duplicadas. Los bordes de la casilla interrumpen la visión.
        for r in self.opacos:
            tmin, tmax = Fraction(0), Fraction(1)
            for u, v, x in zip(p, q, r):
                avance = 2 * (ord(v) - ord(u))
                borde = 2 * (ord(x) - ord(u))
                if not avance:
                    if borde:
                        tmin = Fraction(2)
                else:
                    a, b = sorted((Fraction(borde - 1, avance), Fraction(borde + 1, avance)))
                    tmin = max(tmin, a)
                    tmax = min(tmax, b)
            if tmin <= tmax:
                return False
        return True

    def caminos(self, origen, bloqueo=frozenset()):
        assert origen in self.suelo and origen not in bloqueo
        visitados = {origen: (origen,)}
        cola = deque([origen])
        while cola:
            p = cola.popleft()
            for q in self.juntas[p]:
                if q not in visitados and q not in bloqueo:
                    visitados[q] = visitados[p] + (q,)
                    cola.append(q)
        return visitados

    def hasta(self, salida, marca, bloqueo=frozenset(), desde_al_lado=True):
        casillas = {marca}
        if desde_al_lado:
            casillas.update(self.juntas[marca])
        rutas = self.caminos(salida, bloqueo)
        return min(
            (rutas[x] for x in casillas if x in rutas),
            key=lambda path: (len(path), path),
            default=(),
        )

    def tiro(self, salida, destino, limite=2):
        posibles = self.caminos(salida, ENEMIGOS | frozenset(SALIDA) - {salida})
        return sorted(
            [
                p
                for p, v in posibles.items()
                if len(v) <= limite + 1 and 2 <= distancia(p, destino) <= 4 and self.ve(p, destino)
            ]
        )


MUELLE = Plano("Muelle")
SALMUERA = Plano("Salmuera", ("C4", "F2"))
REMACHE = Plano("Remache", agua=("D1", "D6", "E2", "E5"))


def prueba_esclusa():
    seco = Plano("Remache con llave", agua=("D6", "E2", "E5"))
    for n in (2, 3, 4):
        enemigos = frozenset(f[1] for f in BASE[: n + 1])
        for salida in SALIDA[:n]:
            espera = (frozenset(SALIDA[:n]) | enemigos) - {salida}
            for p in ("G1", "G6"):
                assert not REMACHE.hasta(salida, p, espera)
                assert seco.hasta(salida, p, espera)
                for x in ("E3", "E4"):
                    assert REMACHE.hasta(salida, p, espera - {x})
        salida = "B3" if n == 2 else "B2"
        espera = (frozenset(SALIDA[:n]) | enemigos) - {salida}
        print("Llave", n, "héroes, G1", "-".join(seco.hasta(salida, "G1", espera)))
        print(
            "Al salir L de E4",
            n,
            "héroes, G1",
            "-".join(REMACHE.hasta(salida, "G1", espera - {"E4"})),
        )


def verificar():
    for plano in (MUELLE, SALMUERA, REMACHE):
        assert ENEMIGOS | set(SALIDA) | {"E1", "E6", "F3"} <= plano.suelo
        for p, q in product(sorted(plano.suelo), repeat=2):
            assert plano.ve(p, q) == plano.ve(q, p)
            assert q in plano.caminos(p)
            if plano is MUELLE:
                assert plano.ve(p, q) == visible(xy(p), xy(q)), (p, q)
                assert len(plano.caminos(p)[q]) - 1 == pasos(xy(p), frozenset(), 48)[xy(q)]
        print(plano.nombre, len(plano.suelo), "casillas conectadas, posiciones legales")
        print(
            "Desde B4 en dos pasos con los demás quietos, 4 héroes, tiros contra E3",
            " ".join(plano.tiro("B4", "E3")) or "ninguno",
        )
        print("A pie sin figuras, 1..4 héroes por salida, hasta poder operar")
        for p in ("E1", "E6", "G1", "G6", "F2") if plano is REMACHE else ("E1", "E6", "F3"):
            rutas = [plano.hasta(s, p) for s in SALIDA]
            assert all(1 <= len(r) <= 9 for r in rutas)
            print(p, *(len(r) - 1 for r in rutas), "primero", "-".join(rutas[0]))
        if plano is SALMUERA:
            for salida in SALIDA:
                r = plano.hasta(salida, "F3")
                vuelta = plano.hasta(r[-1], "B3", desde_al_lado=False)
                assert vuelta and len(r) + len(vuelta) - 2 <= 8
                print("Urna desde", salida, "-".join(r), "+", "-".join(vuelta))
        if plano is REMACHE:
            for salida in SALIDA:
                espera = (frozenset(SALIDA) - {salida}) | ENEMIGOS
                print(
                    "Con las figuras iniciales fijas",
                    salida,
                    *[
                        "-".join(plano.hasta(salida, p, espera)) or "bloqueado"
                        for p in ("G1", "G6")
                    ],
                )
    prueba_esclusa()
    assert not SALMUERA.ve("B4", "E4")
    assert REMACHE.ve("E1", "E3") and "E2" not in REMACHE.suelo


if __name__ == "__main__":
    verificar()
