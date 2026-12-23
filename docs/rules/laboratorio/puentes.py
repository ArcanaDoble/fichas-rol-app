"""Control del valor de ayudar frente al modo de traducir caras en heridas.

En el primer experimento se aplican los dados de clase y arma. En el segundo
solo se cambia el cálculo de las heridas dentro de la sala propuesta. Ese
segundo experimento no representa todo el combate del documento maestro.
"""

import csv
from argparse import ArgumentParser
from pathlib import Path

from comparar import agrupar, falta
from ensayo import comprobar, fila, parametros
from maestro import media, prob, tirar
from maestro import porcentaje as pct
from muelle import pelea


def local():
    print(
        "Escenario / nº de dados de Acción / fórmula / combinaciones / remate / remate con 2 / media / aportación útil de 2"
    )
    for nombre, u, cara, mano in [
        ("Maza, ogro", 7, 8, (8, 6, 4)),
        ("Maza, goblin", 4, 8, (8, 6, 4)),
        ("Hacha d6, ogro", 7, 6, (8, 6, 4)),
        ("Control común", 6, 12, (6, 8, 10)),
    ]:
        for k in (1, 2):
            grupos = [
                tuple(sorted(a[:-1], reverse=True)[:k]) + (a[-1],) for a in tirar(*mano, cara)
            ]
            for regla in ("multiplo", "parejas"):
                r = []
                for g in grupos:
                    if regla == "multiplo":
                        d, resto = divmod(sum(g), u)
                        ok = resto >= u - 2
                    else:
                        d = agrupar(u, g)
                        ok = (falta(u, g) or 99) <= 2
                    r.append((d, ok))
                gana = sum(d >= 2 for d, _ in r)
                termina = sum(d >= 2 or (d == 1 and ok) for d, ok in r)
                assert termina >= gana
                if nombre == "Maza, ogro" and regla == "multiplo" and k == 2:
                    assert (gana, termina, len(r)) == (708, 1038, 1536)
                print(
                    nombre,
                    k,
                    regla,
                    len(r),
                    pct(prob(d >= 2 for d, _ in r)),
                    pct(prob(d >= 2 or (d == 1 and ok) for d, ok in r)),
                    round(float(media(d for d, _ in r)), 4),
                    pct(prob(d < 2 and ok for d, ok in r)),
                )


def simular(reps, destino):
    comprobar()
    if not 2 <= reps <= 100000:
        raise ValueError(reps)
    w = None
    with Path(destino).open("w", encoding="utf-8", newline="") as fd:
        for n in (2, 3, 4):
            for orden in ("normal", "inverso"):
                for calc in ("parejas", "multiplo"):
                    for v in ("sin", "aliado", "propio", "libre"):
                        params = parametros(n, "base")
                        params.update(
                            orden=orden,
                            calculo=calc,
                            tipo="sin" if v == "sin" else "salvar",
                            apoyo="aliado" if v == "sin" else v,
                        )
                        datos = [pelea(n, 63527137 + 100000 * n + i, **params) for i in range(reps)]
                        if v == "sin":
                            control = datos
                        f = fila(n, v, datos, control)
                        f.update(orden=orden, calculo=calc)
                        if not w:
                            w = csv.DictWriter(fd, fieldnames=list(f), lineterminator="\n")
                            w.writeheader()
                        w.writerow(f)
                        fd.flush()
            print(n, "héroes", 16 * reps, "escenarios", flush=True)


if __name__ == "__main__":
    p = ArgumentParser()
    p.add_argument("-n", type=int, default=2000)
    p.add_argument("--salida", type=Path, default=Path(__file__).with_name("puentes.csv"))
    p.add_argument("--local", action="store_true")
    a = p.parse_args()
    local()
    if not a.local:
        simular(a.n, a.salida)
