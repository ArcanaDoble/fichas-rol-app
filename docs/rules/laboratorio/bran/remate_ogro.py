"""Dos decisiones de la primera victoria de Bran en la cantera.

Ejecutar con Python 3.9 o posterior. Son probabilidades previas a la tirada
con dados independientes equiprobables. No requieren abrir la partida.
"""

from fractions import Fraction
from functools import cache
from itertools import product


@cache
def alcanza(faltan, dados, sin_critico=0):
    """Los primeros sin_critico dados no repiten. La Furia siempre repite."""
    if faltan <= 0:
        return Fraction(1)
    if not dados:
        return Fraction(0)
    caras = dados[0]
    return sum(
        alcanza(faltan - valor, dados if valor == caras and not sin_critico else dados[1:],
                max(0, sin_critico - 1))
        for valor in range(1, caras + 1)
    ) / caras


def turno_final(accion, furia, duelo=False):
    """Ogro con 3 Vidas y CD 7. El mandoble pierde Crítico en Duelo.

    El ogro solo gasta su acción si el golpe inicial ya alcanza 21.
    Entonces monta una defensa de 1d4 contra el total, sin críticos.
    """
    faltan = 7 * 3 - accion
    dados = (8, 8) + furia
    ordinarios = 2 if duelo else 0
    ataque_disponible = 1 - alcanza(faltan, dados, ordinarios)
    remate = sum(alcanza(faltan + d, dados, ordinarios) for d in range(1, 5)) / 4
    sobrevive_defendiendo = 1 - remate - ataque_disponible
    return remate, sobrevive_defendiendo, ataque_disponible


def riesgo_garrote(expuesto, defensa=0):
    """Probabilidad de perder al menos tres Vidas con CD 6."""
    caras = range(1, 9)
    extra = range(1, 5) if expuesto else (0,)
    letales = sum(
        4 + a + b + d - defensa >= 3 * 6
        for a, b, d in product(caras, caras, extra)
    )
    return Fraction(letales, 64 * len(extra))


def tabla():
    for duelo in (False, True):
        print("Duelo con Grande" if duelo else "Primera prueba, fuera de Duelo")
        print("Acción   Furia   Remate   Se cubre y vive   Puede atacar")
        for accion, furia in ((9, (8, 4)), (9, (8, 4, 4)), (10, (8, 4, 4))):
            suma = "+".join(str(n) for n in furia)
            p, q, r = turno_final(accion, furia, duelo=duelo)
            print(f"{accion:6}  {suma:>6}   {float(p):6.2%}   {float(q):14.2%}   {float(r):12.2%}")
    print("Riesgo de perder al menos tres Vidas por el garrote")
    for expuesto, defensa in ((False, 0), (True, 0), (False, 3)):
        p = riesgo_garrote(expuesto, defensa)
        print(f"{'Con' if expuesto else 'Sin'} Exponerse y con defensa {defensa}   {float(p):.2%}")


if __name__ == "__main__":
    tabla()
