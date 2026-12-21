"""Pruebas exactas de inventario y economía. No hay probabilidades de compra.

Cada fila fija una política o una geometría. Ejecutar python -B comercio.py
desde este directorio. Requiere Python 3.10+ y la biblioteca estándar.
"""

from functools import lru_cache
from itertools import combinations, product
from math import comb

from comparar import agrupar, falta
from maestro import media, prob, tirar
from maestro import porcentaje as pct


@lru_cache(None)
def resoluciones(cifra, dados):
    """Enumera (heridas, hay par propio, hay par exacto) sin ayuda.

    Una cara que alcanza la cifra debe contar sola. No se pueden encoger dos
    éxitos en una pareja para obtener beneficios. El crisol se aplica antes.
    """
    if not dados:
        return frozenset({(0, False, False)})
    x, *cola = dados
    r = {(p + (x >= cifra), par, ex) for p, par, ex in resoluciones(cifra, tuple(cola))}
    if x < cifra:
        for i, y in enumerate(cola):
            if y < cifra <= x + y:
                for p, par, ex in resoluciones(cifra, tuple(cola[:i] + cola[i + 1 :])):
                    r.add((p + 1, True, ex or x + y == cifra))
    assert max(a for a, _, _ in r) == agrupar(cifra, dados)
    return frozenset(r)


@lru_cache(None)
def resolver(u, dados, arma, grande, crisol):
    """Prioridad al daño al objetivo, después a la pareja y al par exacto.

    La recompensa del conjunto pesado se aplica a lo sumo una vez. No se
    incluye ayuda, Vida objetivo, curas potencialmente perdidas ni otras joyas.
    """
    candidatos = (arma, u - 1) if crisol and arma >= u else (arma,)
    return max(
        (d + int(grande and ex), par, ex)
        for w in candidatos
        for d, par, ex in resoluciones(u, tuple(sorted(dados + (w,))))
    )


def golpes(u, grande, crisol, furia=False):
    for v in tirar(6, 8, 10, 12, *((4,) if furia else ())):
        mano = tuple(sorted(v[:3])[-2:]) + v[4:]
        yield resolver(u, mano, v[3], grande, crisol)


def equipo():
    print("Cifra, mandoble, crisol, furia, daño bruto, par propio, par exacto, 3 o más")
    for u in (4, 5, 6):
        for pesado, crisol, furia in product((False, True), repeat=3):
            s = list(golpes(u, pesado, crisol, furia))
            print(
                u,
                int(pesado),
                int(crisol),
                int(furia),
                round(float(media(d for d, _, _ in s)), 4),
                pct(prob(a for _, a, _ in s)),
                pct(prob(b for _, _, b in s)),
                pct(prob(d >= 3 for d, _, _ in s)),
            )
    # El d12 sale 8. Bran ha tirado 6, 4 y 2. El 4 y el 2 dan una pareja exacta.
    assert resolver(6, (4, 2), 8, True, False) == (3, True, True)
    assert resolver(6, (6, 4), 8, True, False) == (2, False, False)
    assert resolver(6, (6, 1), 8, True, True) == (3, True, True)
    assert resolver(6, (6, 6), 8, True, True) == (3, False, False)
    assert resolver(6, (6, 1), 8, True, False) == (2, False, False)
    print("Con 6, 4, 2 ante 6. Dos dados al mandoble. Sin crisol ni furia")
    for par in combinations((6, 4, 2), 2):
        s = [resolver(6, par, w, True, False) for w in range(1, 13)]
        print(
            par,
            "media",
            media(d for d, _, _ in s),
            "par",
            pct(prob(a for _, a, _ in s)),
            "remate de 2",
            pct(prob(d >= 2 for d, _, _ in s)),
        )


def coraza():
    # Para una defensa. Peto permite bajar una cara en un punto sin llegar a cero.
    # Espinas requiere exactitud, posición adyacente y amenaza parada.
    for u in (4, 5, 6):
        for pool in ((6,), (8,), (10,), (6, 8), (6, 8, 10)):
            s = [{sum(c) for k in (1, 2) for c in combinations(m, k)} for m in tirar(*pool)]
            print(
                u,
                pool,
                "bloqueo, exacto, exacto con peto",
                pct(prob(max(v) >= u for v in s)),
                pct(prob(u in v for v in s)),
                pct(prob(u in v or u + 1 in v for v in s)),
            )


def tornera():
    print("Objetivo de 2 vidas, cifra 6, arma aún oculta, aliados a alcance.")
    for dados in [(6,), (6, 2), (4,), (4, 2), (4, 4), (1,)]:
        for apoyo in (None, 2):
            s = []
            for w in range(1, 13):
                k = dados + (w,)
                p = agrupar(6, k)
                f = falta(6, k)
                if apoyo and p == 1 and f and f <= apoyo:
                    p += 1
                s.append(p)
            print(dados, "apoyo", apoyo, "remate", pct(prob(v >= 2 for v in s)))


def alcance(tipos, distancia, pasos_libres, solido):
    """Coste mínimo en dados hasta un primer ataque, en un pasillo sin cobertura.

    Pasos gratis antes de atacar y un acelerón de dos. Puede cambiar de
    conjunto una vez. Sin pasos tras el ataque, peligros, talentos ni aliados.
    """
    costes = []
    for i, arma in enumerate(tipos):
        for carrera in (0, 1):
            if solido and carrera:
                continue
            maxpasos = 0 if solido else pasos_libres + 2 * carrera
            d = 1 if arma == "frente" else 2
            D = 1 if arma == "frente" else 4
            if distancia - maxpasos <= D and distancia + maxpasos >= d:
                costes.append(1 + carrera + i)
    return min(costes, default=0)


def prenda():
    print("Coste hasta golpear. 0 indica imposibilidad. Posturas iniciales fijas.")
    for inicio in (("frente", "arco"), ("frente",), ("arco", "frente"), ("arco",)):
        print(
            inicio,
            [alcance(inicio, d, 2, False) for d in range(1, 8)],
            "junto a una reja sin hueco",
            alcance(inicio, 1, 2, True),
        )
    # Déficit de dados en casillas específicas. Sin costes adicionales ni curas.
    assert alcance(("frente", "arco"), 6, 2, False) == 2
    assert alcance(("frente",), 6, 2, False) == 0
    assert alcance(("arco", "frente"), 1, 2, True) == 2
    assert alcance(("arco",), 1, 2, True) == 0
    assert all(
        alcance(("frente", "arco"), d, 2, False) == alcance(("frente",), d, 2, False)
        for d in range(1, 6)
    )


def cajas():
    # 2 de oro por persona en 1,2,4,5,7,8. +2 si se vence al dragón.
    # Las compras en tiendas 3, 6 y 9 se hacen tras cada pareja. Una alhaja
    # de 4, otra distinta de 4 y una armadura de 3. Prenda de una sola alhaja.
    print("Presupuestos completos por jugador, con ruta ordinaria o dragón")
    for dragon in (0, 1):
        for descanso in range(4):
            presupuesto = 12 + 2 * dragon - 3 * descanso
            print(
                dragon,
                descanso,
                "oro para equipo",
                presupuesto,
                "sobra con dos alhajas y armadura",
                presupuesto - 11,
            )
    assert comb(12, 2) * 4 == 264
    for dragon in (0, 1):
        for prenda in (0, 1):
            plata = 0
            datos = []
            for visita in (3, 6, 9):
                plata += 4 + 2 * dragon * int(visita == 6)
                if visita == 3:
                    plata -= 4 if not prenda else 3 + 1  # pie de joya y descanso
                if visita == 6:
                    if prenda:
                        plata -= 3  # retirar la funda al conservar la alhaja
                    if plata >= 4:
                        plata -= 4  # segunda joya
                if visita == 9:
                    if prenda:
                        plata -= 4
                    if plata >= 3:
                        plata -= 3  # armadura
                datos.append(plata)
                assert plata >= 0
            print("élite", dragon, "descanso y prenda", prenda, "saldos", datos)
            assert datos[-1] == (1 + 2 * dragon if not prenda else 1 if not dragon else 0)


if __name__ == "__main__":
    equipo()
    coraza()
    tornera()
    prenda()
    cajas()
