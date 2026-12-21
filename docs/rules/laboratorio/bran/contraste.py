"""Mismo vigía, estrategia adaptativa, tiradas libres en vez de guion.

El primer arquero recibe siempre el 6 de defensa. Se permite aceptar o no
Exponerse antes de ver su tirada. En la variante sin apertura el 6 ya se
gastó en otra cosa. La meta termina al resolver el segundo disparo.
"""

from collections import defaultdict
from fractions import Fraction as F
from functools import cache

from ensayo import aguanta, planes, porcentaje, sumas, vida_perdida


@cache
def hacha(dados, critico, umbral):
    """Distribución exacta hasta el umbral que ya derriba al vigía.

    Cada 8 natural que explota deja pendiente tirar un dado del mismo tipo.
    No se trunca la cadena a una profundidad arbitraria. Al alcanzar la
    Presión letal no hay otro ataque, así que el máximo posterior es irrelevante.
    """
    if dados == 0 or umbral <= 0:
        return ((0, False, F(1)),)
    salida = defaultdict(F)
    for v in range(1, 9):
        extra = int(v == 8 and critico)
        for suma, maximo, p in hacha(dados - 1 + extra, critico, umbral - v):
            salida[min(umbral, v + suma), maximo or v == 8] += p / 8
    return tuple((d, m, p) for (d, m), p in salida.items())


@cache
def decision(modo, mano, vigia, hp, cd, furia, ganada):
    """B guarda una cara. M gasta puntos y respeta el máximo de dos ganados."""
    if hp <= 0:
        return F(0)
    if vigia <= 0:
        return aguanta(hp, cd, sum(mano), 0)
    mejor = F(0)
    for mascara in range(1, 2 ** len(mano)):
        libres = tuple(v for i, v in enumerate(mano) if not mascara & 1 << i)
        accion = sum(mano) - sum(libres)
        for gasto in range(furia + 1) if modo == "M" else {0, furia}:
            fijo = accion + (gasto if modo == "B" else 0)
            dados = 1 + (gasto if modo == "M" else 0)
            p = F(0)
            for tirada, maximo, prob in hacha(dados, dados > 1, vigia * 4 - fijo):
                gana = int(modo == "M" and maximo and ganada < 2)
                resta = vigia - vida_perdida(fijo + tirada, 4)
                p += prob * decision(
                    modo, libres, resta, hp, cd, furia - gasto + gana, ganada + gana
                )
            mejor = max(mejor, p)
    return mejor


def escena_libre(modo, hp=2, cd=7, vigia=3, apertura="libre", reto=False, rojos=2):
    """A y B son experimentos. M es la referencia. S es el control sin Furia.

    Aperturas: 'libre' = primer disparo 3+d8, 'guion' = 8 y rojo 2,
    'primero' = no hay primer disparo. Los demás dados se tiran en todos los casos.
    """
    if modo not in ("A", "B", "M", "S") or (reto and modo not in ("B", "M")):
        raise ValueError("Opción no disponible")
    if apertura == "primero" and not reto:
        primeras = [(0, F(1))]
    elif apertura == "guion":
        primeras = [(8, F(1))]
    elif apertura == "libre":
        primeras = [(3 + t, p) for t, p in sumas(8)]
    else:
        raise ValueError("Apertura no disponible")
    dado = ([(2, F(1))] if apertura == "guion" else sumas(6)) if reto else [(0, F(1))]
    prob = F(0)
    for flecha, pa in primeras:
        for rojo, pr in dado:
            perdido = vida_perdida(flecha + rojo - 6, cd)
            vida = hp - perdido
            if vida <= 0:
                continue
            if modo == "A":
                exito = max(planes((4, 2), vigia, rojos, hp=vida, cd=cd).values())
            else:
                ganada = int(reto) + int(perdido > 0) if modo == "M" else 0
                exito = decision(
                    modo,
                    (4, 2),
                    vigia,
                    vida,
                    cd,
                    rojo if modo == "B" else ganada,
                    ganada,
                )
            prob += exito * pa * pr
    return prob


def tabla():
    print("Escena con dos ataques posibles. Cumplir los dos objetivos.")
    print(
        "Inicio, Vida de Bran y del vigía | sin Furia | A | B | M sin exponer | M expuesto"
    )
    for inicio in ("guion", "primero", "libre"):
        for hp in (1, 2, 3, 8):
            for vg in (3, 5):
                linea = []
                for modo, reto in [
                    ("S", False),
                    ("A", False),
                    ("B", True),
                    ("M", False),
                    ("M", True),
                ]:
                    if reto and inicio == "primero" and modo == "M":
                        linea.append("-")
                        continue
                    p = escena_libre(
                        modo, hp, 7, vg, inicio, reto and inicio != "primero"
                    )
                    linea.append(porcentaje(p))
                print(inicio, hp, vg, " | ".join(linea))


if __name__ == "__main__":
    tabla()
