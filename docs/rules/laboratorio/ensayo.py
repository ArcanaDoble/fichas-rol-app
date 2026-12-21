"""Comparaciones emparejadas del muelle. Python 3.10+.

Ejemplo desde esta carpeta: python -B ensayo.py --salida resultados.csv
No requiere periféricos, red ni bibliotecas externas. Ningún dato de personas.
"""

import csv
from argparse import ArgumentParser
from collections import Counter
from math import sqrt
from pathlib import Path
from statistics import mean

from muelle import LIBRES, escudo, pasos, pelea, unidos, visible, xy

# Distintas de las semillas de exploración (761045 + 10000*n + i).
ORIGEN = 91300801
ESCENARIOS = {
    "base": {},
    "antes": {"momento": "pronto"},
    "sin": {"tipo": "sin"},
    "siempre": {"tipo": "todos"},
    "ataque": {"politica": "agresiva"},
    "cautela": {"politica": "cauta"},
    "cuerpo": {"estilo": "cuerpo"},
    "arcos": {"estilo": "arco"},
    "libre": {"danza": "libre"},
    "inverso": {"orden": "inverso"},
    "inverso_sin": {"orden": "inverso", "tipo": "sin"},
    "inverso_siempre": {"orden": "inverso", "tipo": "todos"},
    "rotar": {"orden": "rotar"},
    "avanzados": {"zona": "muelle"},
    "avanzados_sin": {"zona": "muelle", "tipo": "sin"},
    "lejos": {"zona": "este"},
    "lejos_sin": {"zona": "este", "tipo": "sin"},
    "cinco": {"rondas": 5},
    "tres": {"rondas": 3},
    "alcance": {"ritmo": "repartir"},
    "concentrar": {"ritmo": "simple"},
    "menos": {"extra": 0},
    "cuchillo": {"adaptar": True},
    "cuchillo_alcance": {"adaptar": True, "ritmo": "repartir"},
    "cuchillo_concentrar": {"adaptar": True, "ritmo": "simple"},
}
METRICAS = [
    "termina",
    "limite",
    "derrota",
    "liquida",
    "limpia",
    "intacto",
    "cayo_alguien",
    "posible",
    "hubo",
    "remato",
    "una_baja",
    "sin_turno",
    "hubo_sin",
    "perdida",
    "rondas",
    "turnos",
    "ataques",
    "huecos",
    "ayudas",
    "paradas",
    "amenazas",
    "retiradas",
]


def comprobar():
    assert escudo([1, 4, 4, 9], 6) == (9,)
    assert escudo([2, 4, 3], 5) == (2, 3)
    assert escudo([1, 3, 5, 7], 8) == (1, 7)
    assert escudo([1, 1, 1], 3) == ()
    assert visible(xy("B3"), xy("E3"))
    assert not visible(xy("C2"), xy("E2"))
    assert not visible(xy("C2"), xy("D3"))
    for a in LIBRES:
        for b in LIBRES:
            assert visible(a, b) == visible(b, a)
            if unidos(a, b):
                assert visible(a, b)
    assert xy("D2") not in pasos(xy("B3"), frozenset(), 5)
    assert xy("D3") not in pasos(xy("B3"), frozenset((xy("C3"), xy("C4"))), 2)
    assert pasos(xy("B3"), frozenset(), 2)[xy("D3")] == 2


def parametros(n, caso):
    return {
        "vida": 2 * n + 2,
        "extra": int(n > 1),
        "ritmo": "visual",
        "momento": "tarde",
        **ESCENARIOS[caso],
    }


def casos(n):
    for k in ESCENARIOS:
        if n != 2 and k.startswith("cuchillo"):
            continue
        if n == 1 and k not in (
            "base",
            "antes",
            "ataque",
            "cautela",
            "arcos",
            "cinco",
            "tres",
            "lejos",
            "avanzados",
        ):
            continue
        yield k


def lote(n, caso, reps):
    params = parametros(n, caso)
    return [pelea(n, ORIGEN + 100000 * n + i, **params) for i in range(reps)]


def fila(n, k, registros, otros):
    cuenta = len(registros)
    total = sum((x for x in registros), Counter())
    f = {"n": n, "politica": k, "repeticiones": cuenta}
    for metrica in METRICAS:
        f[metrica] = round(total[metrica] / cuenta, 6)
    # Discrepancias en los mismos lanzamientos. Error estándar Monte Carlo
    # de la diferencia media. No cuantifica error de modelo ni de diseño.
    for metrica in ("termina", "cayo_alguien", "perdida"):
        deltas = [r[metrica] - s[metrica] for r, s in zip(registros, otros)]
        d = mean(deltas)
        se = sqrt(sum((v - d) ** 2 for v in deltas) / (cuenta * (cuenta - 1)))
        f["mas_" + metrica] = sum(x > 0 for x in deltas)
        f["menos_" + metrica] = sum(x < 0 for x in deltas)
        f["delta_" + metrica] = round(d, 6)
        f["se_" + metrica] = round(se, 6)
    return f


def ejecutar(reps, des):
    if not 2 <= reps <= 100000:
        raise ValueError("Se requieren entre 2 y 100 000 casos por fila")
    comprobar()
    with Path(des).open("w", encoding="utf-8", newline="") as out:
        wr = None
        for n in range(1, 5):
            grupos = {}
            for k in casos(n):
                resultados = lote(n, k, reps)
                grupos[k] = resultados
                base = (
                    k.split("_")[0]
                    if k
                    in (
                        "inverso_sin",
                        "inverso_siempre",
                        "avanzados_sin",
                        "lejos_sin",
                        "cuchillo_alcance",
                        "cuchillo_concentrar",
                    )
                    else "base"
                )
                d = fila(n, k, resultados, grupos[base])
                d["referencia"] = base
                if not wr:
                    wr = csv.DictWriter(out, fieldnames=list(d), lineterminator="\n")
                    wr.writeheader()
                wr.writerow(d)
                out.flush()
            print(n, "héroes por mesa", len(grupos) * reps, "escenarios", flush=True)


if __name__ == "__main__":
    p = ArgumentParser()
    p.add_argument("-n", type=int, default=2000)
    p.add_argument("--salida", type=Path, default=Path(__file__).with_name("resultados.csv"))
    p.add_argument("--traza", type=int, default=None, help="Índice desde 0 de una pelea del CSV")
    p.add_argument("--grupo", type=int, default=2, choices=range(1, 5))
    p.add_argument("--caso", default="base", choices=list(ESCENARIOS))
    a = p.parse_args()
    if a.traza is None:
        ejecutar(a.n, a.salida)
    else:
        comprobar()
        seed = ORIGEN + 100000 * a.grupo + a.traza
        print("Semilla", seed)
        print(pelea(a.grupo, seed, detalle=True, **parametros(a.grupo, a.caso)))
