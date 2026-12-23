"""Prueba de concentración de daño en la segunda mitad de la ruta.

Es un ensayo exacto de golpes sin desplazamiento ni respuestas. No calcula
la dificultad de una sala, ni incorpora los demás miembros del encuentro.
La decisión sobre qué dos caras gastar se toma antes de tirar arma y Furia.
"""

from collections import Counter
from fractions import Fraction as F
from functools import lru_cache
from itertools import combinations

from comercio import resolver
from maestro import porcentaje as pct
from maestro import tirar


@lru_cache(None)
def dados(par, grande, crisol, furia):
    armas = tirar(12, 4) if furia else tirar(12)
    return tuple(resolver(6, par + w[1:], w[0], grande, crisol) for w in armas)


def elegir(mano, plan, grande, crisol, furia):
    # A igual daño, preferir una parada con 6 y después el mayor dado libre.
    def clave(idx):
        par = tuple(mano[i] for i in idx)
        sin_usar = mano[3 - sum(idx)]
        v = dados(par, grande, crisol, furia)
        return sum(d for d, _, _ in v), sin_usar >= 6, sin_usar

    if plan == "altos":
        return (1, 2)
    if plan == "tres":
        return (0, 1, 2)
    assert plan == "elegir"
    return max(combinations(range(3), 2), key=clave)


def potencia(plan, grande=True, crisol=True, furia=True):
    dano = Counter()
    parejas = parar = cambia = 0
    for mano in tirar(6, 8, 10):
        mano = tuple(sorted(mano))
        idx = elegir(mano, plan, grande, crisol, furia)
        par = tuple(mano[i] for i in idx)
        parar += any(i not in idx and x >= 6 for i, x in enumerate(mano))
        cambia += len(par) == 2 and par != mano[1:]
        for d, p, _ in dados(par, grande, crisol, furia):
            dano[d] += 1
            parejas += p
    assert dano.total() == 480 * 12 * (4 if furia else 1)
    return (
        {k: F(c, dano.total()) for k, c in dano.items()},
        F(parejas, dano.total()),
        F(parar, 480),
        F(cambia, 480),
    )


def ronda(uno, n, escudo):
    r = {0: F(1)}
    for _ in range(n):
        tmp = Counter()
        for a, p in r.items():
            for b, q in uno.items():
                tmp[a + b] += p * q
        r = tmp
    assert sum(r.values()) == 1
    rec = Counter()
    for a, p in r.items():
        rec[max(0, a - int(escudo))] += p
    return rec


def doble(r, vida):
    # Probabilidad de alcanzar la Vida en dos rondas independientes.
    return sum((p * q for a, p in r.items() for b, q in r.items() if a + b >= vida), F(0))


def tabla():
    print("Ataques a cifra 6, sin aliados que intervengan ni otras reglas")
    print(
        "Estrategia | daño medio | pareja propia | queda un 6 o más | se renuncia a los dos mayores"
    )
    casos = [
        ("Sin bonificación", "altos", False, False, False),
        ("Mandoble", "altos", True, False, False),
        ("Mandoble elegido", "elegir", True, False, False),
        ("Con Crisol", "elegir", True, True, False),
        ("Bárbaro con mandoble", "elegir", True, False, True),
        ("Bárbaro con Crisol y mandoble, altos", "altos", True, True, True),
        ("Bárbaro con Crisol y mandoble", "elegir", True, True, True),
        ("Bárbaro con Crisol y mandoble, tres", "tres", True, True, True),
    ]
    lote = []
    for nombre, *params in casos:
        dist, p, d, c = potencia(*params)
        lote.append(dist)
        avg = sum(k * v for k, v in dist.items())
        print(nombre, round(float(avg), 4), pct(p), pct(d), pct(c))
    print("Héroes | plan | cubrir Vida en dos rondas sin cadenas | con cadenas tensas")
    for n in (1, 2, 3, 4):
        vida = 5 * n + 1
        for i in (0, 2, 4, 6, 7):
            solo = [doble(ronda(lote[i], n, x), vida) for x in (False, True)]
            assert 0 <= solo[1] <= solo[0] <= 1
            print(n, casos[i][0], *(pct(x) for x in solo))
    print(
        "Experimento por cadenas. Ataques directos de todo el grupo y grupo mixto. En TRES uso de las tres acciones."
    )
    for n in (1, 2, 3, 4):
        vida = 5 * n + 1
        for plan in ((7,) * n, (6,) * n, (2,) * n, (6, 0, 2, 0)[:n]):
            turno = Counter({0: F(1)})
            for k in plan:
                nuevo = Counter()
                for a, p in turno.items():
                    for b, q in lote[k].items():
                        nuevo[a + b] += p * q
                turno = nuevo
            assert sum(turno.values()) == 1
            r = []
            for escudo in (0, 1, 2):
                neto = Counter()
                for a, p in turno.items():
                    neto[max(a - escudo, 0)] += p
                r.append(doble(neto, vida))
            assert r[0] >= r[1] >= r[2]
            if len(set(plan)) == 1:
                assert r[1] == doble(ronda(lote[plan[0]], n, 1), vida)
            print(n, plan, *(pct(x) for x in r))
    assert elegir((2, 4, 6), "elegir", True, False, False) == (0, 1)


if __name__ == "__main__":
    tabla()
