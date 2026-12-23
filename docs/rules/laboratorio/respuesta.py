"""Valor local de un 2 cuando el enemigo conserva su acción principal.

Árbol de un golpe, con la tirada de arma visible antes de decidir si defender.
Se pesan todas las tiradas contrafactuales de defensa, incluso si no se gastó.
El posible excedente no inflige heridas al defensor. No cambia si éste cae.
"""

from collections import Counter
from fractions import Fraction
from itertools import product

from maestro import porcentaje as pct
from maestro import tirar


def completar(presion, cd):
    if presion <= 0:
        return 0
    resto = presion % cd
    return int(0 < resto and resto + 2 >= cd)


def resultado(accion, ayuda, vida=2, temprana=False):
    if accion not in ("agotada", "siempre", "peligro", "tarde"):
        raise ValueError(accion)
    cd = 7
    cuentas = Counter()
    for a in tirar(8, 6, 4, 8):
        p = sum(sorted(a[:3])[-2:]) + a[-1]
        normal = p // cd
        con_dos = normal + int(ayuda) * completar(p, cd)
        antes = bool(temprana and ayuda and normal < vida <= con_dos)
        # Una oferta justa completa el bloque y pierde el sobrante.
        if antes:
            p = con_dos * cd
        defender = (
            accion == "siempre"
            or (accion == "peligro" and con_dos >= vida)
            or (accion == "tarde" and normal >= vida)
        )
        for d in tirar(8, 8):
            final = max(0, p - (sum(d) if defender else 0))
            heridas = final // cd
            remate = not temprana and ayuda and heridas == vida - 1 and completar(final, cd)
            cae = heridas + int(remate) >= vida
            cuentas["total"] += 1
            cuentas["cae"] += cae
            cuentas["paga"] += bool(remate or antes)
            cuentas["defiende"] += defender
            cuentas["actua"] += not cae and not defender and accion != "agotada"
            cuentas["vive_sin_accion"] += not cae and (defender or accion == "agotada")
    assert (
        cuentas["cae"] + cuentas["actua"] + cuentas["vive_sin_accion"] == cuentas["total"] == 98304
    )
    return {
        k: Fraction(cuentas[k], cuentas["total"])
        for k in ("cae", "defiende", "paga", "actua", "vive_sin_accion")
    }


def tabla():
    assert resultado("agotada", False)["cae"] == Fraction(708, 1536)
    assert resultado("agotada", True)["cae"] == Fraction(1038, 1536)
    print(
        "Ogro, maza y dos dados de Acción. Cae / se defiende / se presta el 2 / vivo con acción / vivo sin ella"
    )
    for p, h in product(("agotada", "siempre", "tarde", "peligro"), (False, True)):
        r = resultado(p, h)
        print(p, "con ayuda" if h else "sin ayuda", *(pct(v) for v in r.values()))
    r = resultado("peligro", True, temprana=True)
    print("Pago antes de defensa, ogro previsor", *(pct(v) for v in r.values()))
    assert r["cae"] == resultado("peligro", False)["cae"]
    assert r["paga"] == Fraction(330, 1536)
    assert r["actua"] == resultado("peligro", True)["actua"]
    assert resultado("peligro", True)["cae"] == resultado("siempre", True)["cae"]
    assert resultado("peligro", False) == resultado("tarde", False)
    assert resultado("peligro", False)["actua"] - resultado("peligro", True)["actua"] == Fraction(
        330, 1536
    )


if __name__ == "__main__":
    tabla()
