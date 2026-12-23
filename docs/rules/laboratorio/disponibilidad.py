"""¿Con qué frecuencia se ofrece el dos si el ogro debe haber actuado?

Árbol local. El ogro de iniciativa 6 no ha reaccionado a otro héroe.
Si actúa antes de Bran, gasta la acción sin que Bran altere su mano.
Todos están a alcance y Mara dispone de los dados indicados. Da igual
cuándo haya actuado Mara porque conserva su mano en esta comparación.
"""

from collections import Counter
from fractions import Fraction

from maestro import FICHAS, porcentaje, tirar


def casos(orden, caras=(6, 6, 6)):
    """Escoger los dos dados más altos de Bran contra CD 7 y dos bloques.

    orden = 0 si el ogro no dispone de acción por construcción. En otro
    caso, su iniciativa debe superar a la de Bran. No hay otras causas
    de agotamiento ni otro gasto de los dados de Bran.
    """
    base, reserva = FICHAS["Bárbaro"]
    presiones = Counter()
    n = 0
    for *mano, arma in tirar(*reserva, 8):
        n += 1
        if not orden or orden > base + max(mano):
            presiones[sum(sorted(mano)[-2:]) + arma] += 1
    ofertas = Counter((2 in v, max(v)) for v in tirar(*caras))
    total = n * ofertas.total()
    disponibles = sum(presiones[p] for p in (12, 13))
    con_dos = disponibles * sum(v for (hay, _), v in ofertas.items() if hay)
    con_cualquiera = sum(
        nv * veces
        for (_, mayor), nv in ofertas.items()
        for p, veces in presiones.items()
        if 7 < p < 14 and p + mayor >= 14
    )
    return {
        "antes": Fraction(presiones.total(), n),
        "dos_dado": Fraction(disponibles, n),
        "dos_real": Fraction(con_dos, total),
        "cualquiera": Fraction(con_cualquiera, total),
    }


def prueba():
    libre = casos(0)
    primero = casos(6)
    assert libre["dos_dado"] == Fraction(330, 1536)
    assert primero["antes"] == Fraction(27, 192)
    assert primero["dos_dado"] == Fraction(39, 1536)
    assert primero["dos_real"] == Fraction(39 * 91, 1536 * 216)
    # Contraprueba independiente sin agrupar las manos de Mara ni las de Bran.
    sirve = 0
    for *bran, maza in tirar(8, 6, 4, 8):
        p = sum(sorted(bran)[-2:]) + maza
        if max(bran) < 4 and 7 < p < 14:
            sirve += sum(any(d + p >= 14 for d in mara) for mara in tirar(6, 6, 6))
    assert primero["cualquiera"] == Fraction(sirve, 1536 * 216)
    print("Ogro sin acción / con 2 garantizado / 2 en su mano / alguna cara suficiente")
    print("Agotado por otra causa", *map(porcentaje, libre.values()))
    print("Agotado por orden", *map(porcentaje, primero.values()))
    print("Orden independiente", *(porcentaje(v * primero["antes"]) for v in libre.values()))
    for clase, (_, caras) in FICHAS.items():
        r = casos(6, caras)
        print("Ayuda de", clase, porcentaje(r["dos_real"]), porcentaje(r["cualquiera"]))


if __name__ == "__main__":
    prueba()
